/*
 * Copyright 2026 The Backstage Authors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { createMockDirectory } from '@backstage/backend-test-utils';
import fs from 'fs-extra';
import { PassThrough, Writable } from 'node:stream';
import { KubernetesJobRunner } from './KubernetesJobRunner';
import { KubernetesOptions } from './types';

jest.mock('node:timers/promises', () => ({
  setTimeout: jest.fn(async () => {}),
}));

const mockBatch = {
  createNamespacedJob: jest.fn(),
  readNamespacedJob: jest.fn(),
  deleteNamespacedJob: jest.fn(),
};
const mockCore = { listNamespacedPod: jest.fn() };
const mockAuthorization = { createSelfSubjectAccessReview: jest.fn() };
const mockVersion = { getCode: jest.fn() };
const mockLog = jest.fn();

const mockKubernetesClient = {
  KubeConfig: class {
    loadFromDefault() {}
    getCurrentContext() {
      return 'test';
    }
    getContextObject() {
      return { namespace: 'from-context' };
    }
    getCurrentCluster() {
      return { server: 'https://k8s.test' };
    }
    makeApiClient(api: () => unknown) {
      return api();
    }
  },
  BatchV1Api: () => mockBatch,
  CoreV1Api: () => mockCore,
  AuthorizationV1Api: () => mockAuthorization,
  VersionApi: () => mockVersion,
  Log: class {
    log = mockLog;
  },
};

const workDir = createMockDirectory();

function createRunner(options: Partial<KubernetesOptions> = {}) {
  const runner = new KubernetesJobRunner({
    volumeClaimName: 'techdocs-work',
    workRoot: workDir.path,
    workingDirectory: workDir.resolve('instance-a'),
    ...options,
  });
  (runner as any).injectedKubernetesClient = mockKubernetesClient;
  return runner;
}

function runOptions() {
  return {
    imageName: 'spotify/techdocs',
    args: ['build', '-d', '/output'],
    mountDirs: {
      [workDir.resolve('instance-a/tree/repo')]: '/input',
      [workDir.resolve('instance-a/techdocs-tmp-1')]: '/output',
    },
    workingDir: '/input',
    envVars: { HOME: '/tmp' },
  };
}

function createdJob() {
  return mockBatch.createNamespacedJob.mock.calls.at(-1)[0];
}

const { getuid, getgid } = process;

function runBackstageAs(uid: number) {
  process.getuid = () => uid;
  process.getgid = () => uid;
}

describe('KubernetesJobRunner', () => {
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    Object.assign(process, { getuid, getgid });
  });

  beforeEach(() => {
    jest.resetAllMocks();
    runBackstageAs(1000);
    workDir.setContent({
      'instance-a': { 'tree/repo': {}, 'techdocs-tmp-1': {} },
    });
    mockVersion.getCode.mockResolvedValue({});
    mockAuthorization.createSelfSubjectAccessReview.mockResolvedValue({
      status: { allowed: true },
    });
    mockBatch.createNamespacedJob.mockResolvedValue({
      metadata: { name: 'techdocs-abc' },
    });
    mockBatch.readNamespacedJob.mockResolvedValue({
      status: { conditions: [{ type: 'Complete', status: 'True' }] },
    });
    mockBatch.deleteNamespacedJob.mockResolvedValue({});
    mockCore.listNamespacedPod.mockResolvedValue({
      items: [
        {
          metadata: { name: 'techdocs-abc-pod' },
          status: { phase: 'Running' },
        },
      ],
    });
    mockLog.mockImplementation(
      async (_ns: string, _pod: string, _container: string, out: Writable) => {
        out.end('mkdocs output\n');
        return new AbortController();
      },
    );
  });

  it('runs the build as a locked down Job on the shared volume and streams its logs', async () => {
    const runner = createRunner({ nodeName: 'node-1' });
    const logStream = new PassThrough();
    const logs: string[] = [];
    logStream.on('data', chunk => logs.push(chunk.toString()));

    await runner.runContainer({ ...runOptions(), logStream });

    const { namespace, body } = createdJob();
    const podSpec = body.spec.template.spec;
    expect(namespace).toBe('from-context');
    expect(body.spec).toMatchObject({
      backoffLimit: 0,
      activeDeadlineSeconds: 600,
      ttlSecondsAfterFinished: 300,
    });
    expect(podSpec.containers[0]).toMatchObject({
      image: 'spotify/techdocs',
      imagePullPolicy: 'Always',
      args: ['build', '-d', '/output'],
      workingDir: '/input',
      env: [{ name: 'HOME', value: '/tmp' }],
      securityContext: {
        allowPrivilegeEscalation: false,
        capabilities: { drop: ['ALL'] },
      },
      volumeMounts: [
        {
          name: 'work',
          mountPath: '/input',
          subPath: 'instance-a/tree/repo',
        },
        {
          name: 'work',
          mountPath: '/output',
          subPath: 'instance-a/techdocs-tmp-1',
        },
      ],
    });
    expect(podSpec.containers[0].resources).toBeUndefined();
    expect(podSpec.volumes).toEqual([
      { name: 'work', persistentVolumeClaim: { claimName: 'techdocs-work' } },
    ]);
    expect(podSpec.automountServiceAccountToken).toBe(false);
    expect(podSpec.imagePullSecrets).toBeUndefined();
    expect(podSpec.securityContext).toEqual({
      runAsUser: 1000,
      runAsGroup: 1000,
      runAsNonRoot: true,
      seccompProfile: { type: 'RuntimeDefault' },
    });
    expect(podSpec.affinity).toEqual({
      nodeAffinity: {
        preferredDuringSchedulingIgnoredDuringExecution: [
          {
            weight: 100,
            preference: {
              matchFields: [
                { key: 'metadata.name', operator: 'In', values: ['node-1'] },
              ],
            },
          },
        ],
      },
    });

    expect(mockCore.listNamespacedPod).toHaveBeenCalledWith({
      namespace: 'from-context',
      labelSelector: 'job-name=techdocs-abc',
    });
    expect(mockLog).toHaveBeenCalledWith(
      'from-context',
      'techdocs-abc-pod',
      'techdocs',
      expect.anything(),
      { follow: true },
    );
    expect(logs.join('')).toBe('mkdocs output\n');
    expect(logStream.writableEnded).toBe(false);
    expect(mockBatch.deleteNamespacedJob).not.toHaveBeenCalled();
    expect(
      mockAuthorization.createSelfSubjectAccessReview,
    ).toHaveBeenCalledTimes(5);

    await runner.runContainer(runOptions());
    expect(mockVersion.getCode).toHaveBeenCalledTimes(1);
  });

  it('applies the configured scheduling, pull and resource options', async () => {
    await createRunner({
      namespace: 'builds',
      nodeName: 'node-1',
      nodeAffinity: 'required',
      imagePullSecrets: ['registry-creds'],
      activeDeadlineSeconds: 1200,
      ttlSecondsAfterFinished: 60,
      resources: { requests: { cpu: '250m' }, limits: { memory: '1Gi' } },
    }).runContainer({ ...runOptions(), pullImage: false, defaultUser: true });
    const { namespace, body } = createdJob();
    const podSpec = body.spec.template.spec;
    expect(namespace).toBe('builds');
    expect(body.spec).toMatchObject({
      activeDeadlineSeconds: 1200,
      ttlSecondsAfterFinished: 60,
    });
    expect(podSpec.affinity).toEqual({
      nodeAffinity: {
        requiredDuringSchedulingIgnoredDuringExecution: {
          nodeSelectorTerms: [
            {
              matchFields: [
                { key: 'metadata.name', operator: 'In', values: ['node-1'] },
              ],
            },
          ],
        },
      },
    });
    expect(podSpec.imagePullSecrets).toEqual([{ name: 'registry-creds' }]);
    expect(podSpec.securityContext).toEqual({
      runAsNonRoot: true,
      seccompProfile: { type: 'RuntimeDefault' },
    });
    expect(podSpec.containers[0]).toMatchObject({
      imagePullPolicy: 'IfNotPresent',
      resources: { requests: { cpu: '250m' }, limits: { memory: '1Gi' } },
    });

    await createRunner({
      nodeName: 'node-1',
      nodeAffinity: 'none',
    }).runContainer(runOptions());
    expect(createdJob().body.spec.template.spec.affinity).toBeUndefined();

    await createRunner().runContainer(runOptions());
    expect(createdJob().body.spec.template.spec.affinity).toBeUndefined();
  });

  it('only runs builds as root when explicitly allowed', async () => {
    runBackstageAs(0);
    await expect(createRunner().runContainer(runOptions())).rejects.toThrow(
      'Backstage runs as root, so the TechDocs build Job would too. Run Backstage as a non-root user, or set "techdocs.generator.kubernetes.allowRunAsRoot" to allow it',
    );
    expect(mockBatch.createNamespacedJob).not.toHaveBeenCalled();

    await createRunner().runContainer({ ...runOptions(), defaultUser: true });
    expect(createdJob().body.spec.template.spec.securityContext).toEqual({
      runAsNonRoot: true,
      seccompProfile: { type: 'RuntimeDefault' },
    });

    await createRunner({ allowRunAsRoot: true }).runContainer(runOptions());
    expect(createdJob().body.spec.template.spec.securityContext).toEqual({
      runAsUser: 0,
      runAsGroup: 0,
      seccompProfile: { type: 'RuntimeDefault' },
    });
  });

  it('refuses directories outside its own directory on the shared volume', async () => {
    expect(() => createRunner({ workingDirectory: workDir.path })).toThrow(
      `backend.workingDirectory ${workDir.path} must be a directory directly under ${workDir.path}`,
    );
    expect(() =>
      createRunner({ workingDirectory: workDir.resolve('instance-a/tree') }),
    ).toThrow('must be a directory directly under');
    expect(() =>
      createRunner({ workingDirectory: workDir.resolve('instance-b') }),
    ).toThrow(
      `backend.workingDirectory ${workDir.resolve(
        'instance-b',
      )} must exist before Backstage starts`,
    );

    const outside = createMockDirectory();
    outside.setContent({ docs: {} });

    await expect(
      createRunner().runContainer({
        ...runOptions(),
        mountDirs: { [outside.resolve('docs')]: '/input' },
      }),
    ).rejects.toThrow(
      `${outside.resolve('docs')} is not on the shared volume mounted at ${
        workDir.path
      }`,
    );
    expect(mockBatch.createNamespacedJob).not.toHaveBeenCalled();
  });

  it('reports why the build failed and deletes only Jobs that are still running', async () => {
    const runner = createRunner();
    const logStream = new PassThrough();
    const logs: string[] = [];
    logStream.on('data', chunk => logs.push(chunk.toString()));

    mockCore.listNamespacedPod.mockResolvedValue({
      items: [
        { metadata: { name: 'techdocs-abc-pod' }, status: { phase: 'Failed' } },
      ],
    });
    mockBatch.readNamespacedJob.mockResolvedValue({
      status: {
        conditions: [
          {
            type: 'Failed',
            status: 'True',
            reason: 'BackoffLimitExceeded',
            message: 'Job has reached the specified backoff limit',
          },
        ],
      },
    });
    await expect(
      runner.runContainer({ ...runOptions(), logStream }),
    ).rejects.toThrow(
      'Kubernetes job techdocs-abc failed: BackoffLimitExceeded (Job has reached the specified backoff limit)',
    );
    expect(logs.join('')).toBe('mkdocs output\n');
    expect(mockBatch.deleteNamespacedJob).not.toHaveBeenCalled();

    mockBatch.readNamespacedJob.mockResolvedValue({ status: {} });
    mockCore.listNamespacedPod.mockResolvedValue({
      items: [
        {
          metadata: { name: 'techdocs-abc-pod' },
          status: {
            phase: 'Pending',
            containerStatuses: [
              { state: { waiting: { reason: 'ImagePullBackOff' } } },
            ],
          },
        },
      ],
    });
    await expect(runner.runContainer(runOptions())).rejects.toThrow(
      'Kubernetes job techdocs-abc could not start: ImagePullBackOff',
    );
    expect(mockBatch.deleteNamespacedJob).toHaveBeenCalledTimes(1);
    expect(mockBatch.deleteNamespacedJob).toHaveBeenCalledWith({
      name: 'techdocs-abc',
      namespace: 'from-context',
      propagationPolicy: 'Background',
    });
  });

  it('explains why a pod never started when the deadline passes', async () => {
    const deadlineExceeded = {
      status: {
        conditions: [
          {
            type: 'Failed',
            status: 'True',
            reason: 'DeadlineExceeded',
            message: 'Job was active longer than specified deadline',
          },
        ],
      },
    };
    mockCore.listNamespacedPod.mockResolvedValue({
      items: [
        {
          metadata: { name: 'techdocs-abc-pod' },
          status: {
            phase: 'Pending',
            conditions: [
              {
                type: 'PodScheduled',
                status: 'False',
                reason: 'Unschedulable',
                message: '0/3 nodes are available: 3 Insufficient memory.',
              },
            ],
          },
        },
      ],
    });
    mockBatch.readNamespacedJob
      .mockResolvedValueOnce({ status: {} })
      .mockResolvedValue(deadlineExceeded);
    await expect(createRunner().runContainer(runOptions())).rejects.toThrow(
      'Kubernetes job techdocs-abc failed: DeadlineExceeded (Job was active longer than specified deadline). The pod never started: Unschedulable: 0/3 nodes are available: 3 Insufficient memory.',
    );

    mockCore.listNamespacedPod.mockResolvedValue({ items: [] });
    await expect(createRunner().runContainer(runOptions())).rejects.toThrow(
      'The pod never started: no pod was created, check the Job events for admission or quota errors',
    );
  });

  it('treats build logs as best effort', async () => {
    jest.useFakeTimers();
    const run = async (logStream = new PassThrough()) => {
      let settled = false;
      const result = createRunner()
        .runContainer({ ...runOptions(), logStream })
        .finally(() => {
          settled = true;
        });
      while (!settled) {
        await jest.advanceTimersByTimeAsync(1_000);
      }
      return result;
    };

    mockLog.mockRejectedValueOnce(new Error('logs unavailable'));
    await expect(run()).resolves.toBeUndefined();
    expect(mockBatch.deleteNamespacedJob).not.toHaveBeenCalled();

    const abort = jest.fn();
    mockLog.mockImplementationOnce(async () => ({ abort }));
    const logStream = new PassThrough();
    await run(logStream);
    expect(abort).toHaveBeenCalled();
    expect(logStream.writableEnded).toBe(false);

    let connect: (controller: { abort: jest.Mock }) => void = () => {};
    mockLog.mockImplementationOnce(
      () =>
        new Promise(resolve => {
          connect = resolve;
        }),
    );
    await expect(run()).resolves.toBeUndefined();
    const lateAbort = jest.fn();
    connect({ abort: lateAbort });
    await jest.advanceTimersByTimeAsync(0);
    expect(lateAbort).toHaveBeenCalled();
  });

  it('removes directories left behind by stopped Backstage instances', async () => {
    const longAgo = new Date(Date.now() - 2 * 3600 * 1000);
    workDir.addContent({
      'instance-a/techdocs-tmp-old': { 'index.html': '' },
      'instance-a/other-plugin': { 'state.json': '' },
      'instance-a/backstage-src': {},
      'instance-stopped': { '.techdocs-lease': '', 'backstage-src': {} },
      'instance-running': { '.techdocs-lease': '', 'techdocs-tmp-2': {} },
      unrelated: {},
    });
    for (const old of [
      'instance-a/techdocs-tmp-old',
      'instance-a/other-plugin',
      'instance-a/backstage-src',
      'instance-stopped/.techdocs-lease',
      'unrelated',
    ]) {
      await fs.utimes(workDir.resolve(old), longAgo, longAgo);
    }

    const runner = createRunner({ cleanupIntervalSeconds: 1200 });
    await runner.runContainer(runOptions());

    expect(fs.existsSync(workDir.resolve('instance-a/.techdocs-lease'))).toBe(
      true,
    );
    expect(fs.existsSync(workDir.resolve('instance-a/techdocs-tmp-old'))).toBe(
      false,
    );
    expect(fs.existsSync(workDir.resolve('instance-a/techdocs-tmp-1'))).toBe(
      true,
    );
    expect(
      fs.existsSync(workDir.resolve('instance-a/other-plugin/state.json')),
    ).toBe(true);
    expect(fs.existsSync(workDir.resolve('instance-a/backstage-src'))).toBe(
      true,
    );
    expect(fs.existsSync(workDir.resolve('instance-stopped'))).toBe(false);
    expect(fs.existsSync(workDir.resolve('instance-running'))).toBe(true);
    expect(fs.existsSync(workDir.resolve('unrelated'))).toBe(true);

    workDir.addContent({ 'instance-gone': { '.techdocs-lease': '' } });
    await fs.utimes(
      workDir.resolve('instance-gone/.techdocs-lease'),
      longAgo,
      longAgo,
    );
    await runner.runContainer(runOptions());
    expect(fs.existsSync(workDir.resolve('instance-gone'))).toBe(true);

    jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 21 * 60 * 1000);
    await runner.runContainer(runOptions());
    expect(fs.existsSync(workDir.resolve('instance-gone'))).toBe(false);
  });

  it('keeps the directory of a restarted instance that has not built anything yet', async () => {
    const longAgo = new Date(Date.now() - 2 * 3600 * 1000);
    workDir.addContent({
      'instance-a/.techdocs-lease': '',
      'instance-b': { 'tree/repo': {}, 'techdocs-tmp-1': {} },
    });
    await fs.utimes(
      workDir.resolve('instance-a/.techdocs-lease'),
      longAgo,
      longAgo,
    );

    const restarted = createRunner();
    await createRunner({
      workingDirectory: workDir.resolve('instance-b'),
    }).runContainer({
      ...runOptions(),
      mountDirs: {
        [workDir.resolve('instance-b/tree/repo')]: '/input',
        [workDir.resolve('instance-b/techdocs-tmp-1')]: '/output',
      },
    });
    expect(fs.existsSync(workDir.resolve('instance-a'))).toBe(true);

    await restarted.runContainer(runOptions());
    expect(createdJob().body.spec.template.spec.containers[0]).toMatchObject({
      volumeMounts: [
        { subPath: 'instance-a/tree/repo' },
        { subPath: 'instance-a/techdocs-tmp-1' },
      ],
    });
  });

  it('checks cluster access and permissions before creating a Job', async () => {
    const runner = createRunner();

    mockVersion.getCode.mockRejectedValueOnce(new Error('ECONNREFUSED'));
    await expect(runner.runContainer(runOptions())).rejects.toThrow(
      /API server at https:\/\/k8s.test does not appear to be reachable.*ECONNREFUSED/,
    );

    mockAuthorization.createSelfSubjectAccessReview.mockImplementation(
      async ({ body }) => ({
        status: { allowed: body.spec.resourceAttributes.resource !== 'pods' },
      }),
    );
    await expect(runner.runContainer(runOptions())).rejects.toThrow(
      "Missing Kubernetes permissions in namespace 'from-context': list pods, get pods/log",
    );
    expect(mockBatch.createNamespacedJob).not.toHaveBeenCalled();
  });
});
