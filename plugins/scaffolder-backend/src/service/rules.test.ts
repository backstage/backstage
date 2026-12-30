/*
 * Copyright 2023 The Backstage Authors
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

import { JsonObject } from '@backstage/types';
import {
  hasActionId,
  hasBooleanProperty,
  hasNumberProperty,
  hasStringProperty,
  hasTag,
  isTaskOwner,
  suspensionHasPrincipal,
  suspensionHasReason,
} from './rules';
import { SerializedTask } from '@backstage/plugin-scaffolder-node';
import { TaskSpec } from '@backstage/plugin-scaffolder-common';
import fs from 'fs-extra';
import path from 'node:path';

describe('hasTag', () => {
  describe('apply', () => {
    it('returns false when the tag is not present', () => {
      expect(
        hasTag.apply(
          {
            'backstage:permissions': {
              tags: ['foo', 'bar'],
            },
          },
          {
            tag: 'baz',
          },
        ),
      ).toEqual(false);
    });

    it('returns false when backstage:permissions is missing', () => {
      expect(
        hasTag.apply(
          {},
          {
            tag: 'baz',
          },
        ),
      ).toEqual(false);
    });

    it('returns false when tags is an empty array', () => {
      expect(
        hasTag.apply(
          {
            apiVersion: 'backstage.io/v1alpha1',
            kind: 'Component',
            metadata: {
              'backstage:permissions': {
                tags: [],
              },
            },
          },
          {
            tag: 'baz',
          },
        ),
      ).toEqual(false);
    });

    it('returns true when the tag is present', () => {
      expect(
        hasTag.apply(
          {
            'backstage:permissions': {
              tags: ['foo', 'bar'],
            },
          },
          {
            tag: 'bar',
          },
        ),
      ).toEqual(true);
    });
  });
});

describe('hasActionId', () => {
  describe('apply', () => {
    it('returns false when actionId is not matched', () => {
      expect(
        hasActionId.apply(
          {
            action: 'action',
            input: {},
          },
          {
            actionId: 'not-matched',
          },
        ),
      ).toEqual(false);
    });

    it('returns true when actionId is matched', () => {
      expect(
        hasActionId.apply(
          {
            action: 'action',
            input: {},
          },
          {
            actionId: 'action',
          },
        ),
      ).toEqual(true);
    });
  });
});

const input: JsonObject = {
  propwithstring: '1',
  propwithnumber: 2,
  propwithobject: {},
  propwithnull: null,
  propwithfalse: false,
  propwithtrue: true,
  propwitharray: ['item', 0, true, false],
  nested: { propwithstring: '1', nested: { propwithnumber: 1 } },
};

describe('hasBooleanProperty', () => {
  describe('apply', () => {
    it.each(['foo', 'bar', 'prop.prop', 'nested.nonexisting', ''])(
      `returns false when a property doesn't exist in the input`,
      key => {
        expect(
          hasBooleanProperty.apply({ action: 'action', input }, { key }),
        ).toEqual(false);
      },
    );

    it.each([
      'propwithstring',
      'propwithnumber',
      'propwithobject',
      'propwithnull',
      'propwitharray',
      'propwitharray.0',
      'nested.propwithstring',
      'nested.nested',
      'nested.nested.propwithnumber',
    ])(
      `returns false when a property exists and is not a boolean, property=%s`,
      key => {
        expect(
          hasBooleanProperty.apply({ action: 'action', input }, { key }),
        ).toEqual(false);
      },
    );

    it.each([
      'propwithfalse',
      'propwithtrue',
      'propwitharray.2',
      'propwitharray.3',
    ])(`returns true when a property exists, property=%s`, key => {
      expect(
        hasBooleanProperty.apply({ action: 'action', input }, { key }),
      ).toEqual(true);
    });

    it.each([
      ['propwithstring', true],
      ['propwithnumber', true],
      ['propwithnumber', true],
      ['propwithobject', true],
      ['propwithnull', true],
      ['propwithfalse', true],
      ['propwithtrue', false],
      ['propwitharray', true],
      ['propwitharray.2', false],
      ['propwitharray.3', true],
      ['nested.propwithstring', true],
      ['nested.nested', true],
      ['nested.nested.propwithnumber', true],
    ])(
      `returns false when a property exists but the value doesn't match, key=%s value=%o`,
      (key, value) => {
        expect(
          hasBooleanProperty.apply({ action: 'action', input }, { key, value }),
        ).toEqual(false);
      },
    );

    it.each([
      ['propwithfalse', false],
      ['propwithtrue', true],
      ['propwitharray.2', true],
      ['propwitharray.3', false],
    ])(
      `returns true when a property exists and the value matches, key=%s value=%o`,
      (key, value) => {
        expect(
          hasBooleanProperty.apply({ action: 'action', input }, { key, value }),
        ).toEqual(true);
      },
    );
  });
});

describe('hasNumberProperty', () => {
  describe('apply', () => {
    it.each(['foo', 'bar', 'prop.prop', 'nested.nonexisting', ''])(
      `returns false when a property doesn't exist in the input`,
      key => {
        expect(
          hasNumberProperty.apply({ action: 'action', input }, { key }),
        ).toEqual(false);
      },
    );

    it.each([
      'propwithstring',
      'propwithobject',
      'propwithnull',
      'propwithfalse',
      'propwithtrue',
      'propwitharray',
      'propwitharray.0',
      'nested.propwithstring',
      'nested.nested',
    ])(
      `returns false when a property exists and is not a number, property=%s`,
      key => {
        expect(
          hasNumberProperty.apply({ action: 'action', input }, { key }),
        ).toEqual(false);
      },
    );

    it.each([
      'propwithnumber',
      'nested.nested.propwithnumber',
      'propwitharray.1',
    ])(`returns true when a property exists, property=%s`, key => {
      expect(
        hasNumberProperty.apply({ action: 'action', input }, { key }),
      ).toEqual(true);
    });

    it.each([
      ['propwithstring', 1],
      ['propwithnumber', 1000],
      ['propwithnumber', 101],
      ['propwithobject', 1],
      ['propwithnull', 1],
      ['propwithfalse', 1],
      ['propwithtrue', 1],
      ['propwitharray', 1],
      ['propwitharray.2', 1],
      ['propwitharray.3', 1],
      ['nested.propwithstring', 1],
      ['nested.nested', 1],
      ['nested.nested.propwithnumber', 100],
    ])(
      `returns false when a property exists but the value doesn't match, key=%s value=%o`,
      (key, value) => {
        expect(
          hasNumberProperty.apply({ action: 'action', input }, { key, value }),
        ).toEqual(false);
      },
    );

    it.each([
      ['propwithnumber', 2],
      ['nested.nested.propwithnumber', 1],
      ['propwitharray.1', 0],
    ])(
      `returns true when a property exists and the value matches, key=%s value=%o`,
      (key, value) => {
        expect(
          hasNumberProperty.apply({ action: 'action', input }, { key, value }),
        ).toEqual(true);
      },
    );

    it.each([
      ['gitlab:projectAccessToken:create', 'projectId'],
      ['gitlab:projectDeployToken:create', 'projectId'],
      ['gitlab:projectVariable:create', 'projectId'],
      ['gitlab:issues:create', 'projectId'],
      ['gitlab:group:access', 'path'],
      ['bitbucketServer:group:access', 'path'],
    ])(
      'matches numeric string input values for integration identifiers, action=%s key=%s',
      (action, key) => {
        expect(
          hasNumberProperty.apply(
            { action, input: { [key]: '42' } },
            { key, value: 42 },
          ),
        ).toEqual(true);
      },
    );

    it.each([
      ['custom:action', 'projectId', '42'],
      ['gitlab:issues:create', 'title', '42'],
      ['gitlab:group:access', 'path', 'example/team'],
    ])(
      'does not match unmatched input values, action=%s key=%s value=%s',
      (action, key, value) => {
        expect(
          hasNumberProperty.apply(
            { action, input: { [key]: value } },
            { key, value: 42 },
          ),
        ).toEqual(false);
      },
    );

    it.each([
      [[42], 42, true],
      [['42'], 42, true],
      [['042'], 42, true],
      [[{ name: 'Example Team', slug: '42' }], 42, true],
      [['42', 'sub'], 42, true],
      [['example/other'], 42, false],
      [['12345', 'sub'], 42, false],
      [[], 42, false],
    ])(
      'matches array input values for integration identifiers, path=%o value=%o',
      (paths, value, expected) => {
        expect(
          hasNumberProperty.apply(
            { action: 'gitlab:group:ensureExists', input: { path: paths } },
            { key: 'path', value },
          ),
        ).toEqual(expected);
      },
    );
  });
});

describe('hasStringProperty', () => {
  describe('apply', () => {
    it.each(['foo', 'bar', 'prop.prop', 'nested.nonexisting', ''])(
      `returns false when a property doesn't exist in the input`,
      key => {
        expect(
          hasStringProperty.apply({ action: 'action', input }, { key }),
        ).toEqual(false);
      },
    );

    it.each([
      'propwithnumber',
      'propwithobject',
      'propwithnull',
      'propwithfalse',
      'propwithtrue',
      'propwitharray',
      'propwitharray.1',
      'nested.nested.propwithnumber',
      'nested.nested',
    ])(
      `returns false when a property exists and is not a string, property=%s`,
      key => {
        expect(
          hasStringProperty.apply({ action: 'action', input }, { key }),
        ).toEqual(false);
      },
    );

    it.each(['propwithstring', 'nested.propwithstring', 'propwitharray.0'])(
      `returns true when a property exists, property=%s`,
      key => {
        expect(
          hasStringProperty.apply({ action: 'action', input }, { key }),
        ).toEqual(true);
      },
    );

    it.each([
      ['propwithstring', 'nonmatchingstring'],
      ['propwithnumber', 's'],
      ['propwithnumber', 's'],
      ['propwithobject', 's'],
      ['propwithnull', 's'],
      ['propwithfalse', 's'],
      ['propwithtrue', 's'],
      ['propwitharray', 's'],
      ['propwitharray.2', 's'],
      ['propwitharray.3', 's'],
      ['nested.nested', 's'],
      ['nested.nested.propwithnumber', 's'],
    ])(
      `returns false when a property exists but the value doesn't match, key=%s value=%o`,
      (key, value) => {
        expect(
          hasStringProperty.apply({ action: 'action', input }, { key, value }),
        ).toEqual(false);
      },
    );

    it.each([
      ['propwithstring', '1'],
      ['nested.propwithstring', '1'],
      ['propwitharray.0', 'item'],
    ])(
      `returns true when a property exists and the value matches, key=%s value=%o`,
      (key, value) => {
        expect(
          hasStringProperty.apply({ action: 'action', input }, { key, value }),
        ).toEqual(true);
      },
    );

    it.each(['path', '[path]', '["path"]', "['path']"])(
      'matches group paths regardless of casing for %s',
      key => {
        expect(
          hasStringProperty.apply(
            {
              action: 'gitlab:group:access',
              input: { path: 'ExAmPlE/TeAm' },
            },
            { key, value: 'example/team' },
          ),
        ).toEqual(true);
      },
    );

    it.each([
      ['gitlab:issues:create', 'projectId', 'Example/Project'],
      ['github:repo:create', 'owner', 'Example'],
      ['publish:github', 'repoName', 'Example'],
      ['publish:bitbucketCloud', 'repoUrl', 'BitBucket.org?repo=Example'],
      ['publish:bitbucketServer', 'repoUrl', 'BitBucket.example?repo=Team'],
      ['github:group:access', 'path', 'Example/Team'],
      ['bitbucketCloud:group:access', 'path', 'Example/Team'],
      ['custom:gitlab:group:access', 'path', 'Example/Team'],
    ])('matches %s identifiers for %s', (action, key, value) => {
      expect(
        hasStringProperty.apply(
          { action, input: { [key]: value } },
          { key, value: value.toLowerCase() },
        ),
      ).toEqual(true);
    });

    it.each([
      ['publish:github:pull-request', 'path', 'MAIN'],
      ['gitlab:issues:create', 'path', 'MAIN'],
      ['gitlab:group:access', 'branchName', 'MAIN'],
      ['publish:github:pull-request', 'branchName', 'MAIN'],
      ['custom:action', 'owner', 'Example'],
    ])('preserves case-sensitive %s values for %s', (action, key, value) => {
      expect(
        hasStringProperty.apply(
          { action, input: { [key]: value } },
          { key, value: value.toLowerCase() },
        ),
      ).toEqual(false);
    });

    it.each([
      ['gitlab:projectAccessToken:create', 'projectId'],
      ['gitlab:projectDeployToken:create', 'projectId'],
      ['gitlab:projectVariable:create', 'projectId'],
      ['gitlab:issues:create', 'projectId'],
      ['gitlab:group:access', 'path'],
      ['bitbucketCloud:group:access', 'path'],
    ])(
      'matches numeric input values for integration identifiers, action=%s key=%s',
      (action, key) => {
        expect(
          hasStringProperty.apply(
            { action, input: { [key]: 42 } },
            { key, value: '42' },
          ),
        ).toEqual(true);
      },
    );

    it.each([
      ['gitlab:issues:create', 'projectId', '042', '42'],
      ['gitlab:issues:create', 'projectId', '42', '042'],
      ['gitlab:group:access', 'path', '007', '7'],
    ])(
      'matches zero-padded digit identifiers, action=%s key=%s input=%s value=%s',
      (action, key, inputValue, ruleValue) => {
        expect(
          hasStringProperty.apply(
            { action, input: { [key]: inputValue } },
            { key, value: ruleValue },
          ),
        ).toEqual(true);
      },
    );

    it('does not match different digit identifiers', () => {
      expect(
        hasStringProperty.apply(
          { action: 'gitlab:issues:create', input: { projectId: '042' } },
          { key: 'projectId', value: '43' },
        ),
      ).toEqual(false);
      expect(
        hasNumberProperty.apply(
          { action: 'gitlab:issues:create', input: { projectId: '042' } },
          { key: 'projectId', value: 42 },
        ),
      ).toEqual(true);
    });

    it.each([
      ['custom:action', 'projectId', 42, '42'],
      ['gitlab:issues:create', 'title', 42, '42'],
      ['gitlab:projectAccessToken:create', 'projectId', 42, 'example/project'],
    ])(
      'does not match unmatched input values, action=%s key=%s',
      (action, key, value, match) => {
        expect(
          hasStringProperty.apply(
            { action, input: { [key]: value } },
            { key, value: match },
          ),
        ).toEqual(false);
      },
    );

    it.each([
      [['example/team'], 'example/team', true],
      [['ExAmPlE/TeAm'], 'example/team', true],
      [[{ name: 'Example Team', slug: 'example/team' }], 'example/team', true],
      [[{ name: 'Example Team', slug: 'ExAmPlE/TeAm' }], 'example/team', true],
      [[42], '42', true],
      [['042'], '42', true],
      [[{ name: 'Example Team', slug: '042' }], '42', true],
      // The elements of the array are joined into one nested path, so inputs
      // that spell the path across multiple elements denote the same
      // identifiers as the single-element spelling of the full path.
      [['protected', 'production'], 'protected/production', true],
      [['protected/production'], 'protected/production', true],
      [
        ['protected', { name: 'Production', slug: 'production' }],
        'protected/production',
        true,
      ],
      [
        [{ name: 'Protected Group', slug: 'protected/production' }],
        'protected/production',
        true,
      ],
      // Each parent group of the nested path is ensured by the action, so a
      // rule on a parent group matches as well.
      [['protected', 'production'], 'protected', true],
      [['protected/production'], 'protected', true],
      [
        [{ name: 'Protected Group', slug: 'protected/production' }],
        'protected',
        true,
      ],
      [['other', 'production'], 'protected/production', false],
      [['protected'], 'protected/production', false],
      // Leading and trailing empty segments do not denote identifiers of
      // their own; the action drops them when it joins the path.
      [['', 'protected'], 'protected', true],
      [['/protected'], 'protected', true],
      [['protected', ''], 'protected', true],
      [['', 'other'], 'protected', false],
      // An input that spells a different nested path does not denote the
      // identifiers of the forbidden path.
      [['example/other', 'example/team'], 'example/team', false],
      [['example/other'], 'example/team', false],
      [['example/other', 'example/third'], 'example/team', false],
      [
        ['example/other', { name: 'Other', slug: 'example/other' }],
        'example/team',
        false,
      ],
      [[], 'example/team', false],
    ])(
      'matches array input values for integration identifiers, path=%o value=%s',
      (paths, value, expected) => {
        expect(
          hasStringProperty.apply(
            { action: 'gitlab:group:ensureExists', input: { path: paths } },
            { key: 'path', value },
          ),
        ).toEqual(expected);
      },
    );

    it('does not match array input values for properties without an identifier re-check', () => {
      for (const [action, key] of [
        ['custom:action', 'projectId'],
        ['gitlab:issues:create', 'title'],
        ['gitlab:group:access', 'branchName'],
        ['github:repo:create', 'owner'],
        ['publish:github', 'repoName'],
        ['publish:bitbucketCloud', 'repoUrl'],
        ['gitlab:group:access', 'projectId'],
      ]) {
        expect(
          hasStringProperty.apply(
            { action, input: { [key]: ['example/team'] } },
            { key, value: 'example/team' },
          ),
        ).toEqual(false);
      }
    });

    it('matches the presence of identifiers in array input values', () => {
      expect(
        hasStringProperty.apply(
          { action: 'gitlab:group:ensureExists', input: { path: ['team'] } },
          { key: 'path' },
        ),
      ).toEqual(true);
      expect(
        hasStringProperty.apply(
          {
            action: 'gitlab:group:ensureExists',
            input: { path: [{ name: 'Team', slug: 'team' }] },
          },
          { key: 'path' },
        ),
      ).toEqual(true);
      expect(
        hasStringProperty.apply(
          { action: 'gitlab:group:ensureExists', input: { path: [42] } },
          { key: 'path' },
        ),
      ).toEqual(true);
      expect(
        hasStringProperty.apply(
          { action: 'gitlab:group:ensureExists', input: { path: [] } },
          { key: 'path' },
        ),
      ).toEqual(false);
    });
  });
});

describe('isTaskOwner', () => {
  describe('apply', () => {
    const task: SerializedTask = {
      id: 'a-random-id',
      spec: {} as TaskSpec,
      status: 'completed',
      createdAt: '',
      createdBy: 'user:default/user-1',
    };
    it('returns false when createdBy is an empty array', () => {
      expect(
        isTaskOwner.apply(task, {
          createdBy: [],
        }),
      ).toEqual(false);
    });
    it('returns false when createdBy is not matched (single user in createdBy)', () => {
      expect(
        isTaskOwner.apply(task, {
          createdBy: ['not-matched'],
        }),
      ).toEqual(false);
    });
    it('returns true when createdBy matches (single user in createdBy)', () => {
      expect(
        isTaskOwner.apply(task, {
          createdBy: ['user:default/user-1'],
        }),
      ).toEqual(true);
    });
    it('returns false when createdBy is not matched (multiple users in createdBy)', () => {
      expect(
        isTaskOwner.apply(task, {
          createdBy: [
            'user:default/user-2',
            'user:default/user-3',
            'user:default/user-4',
          ],
        }),
      ).toEqual(false);
    });
    it('returns true when createdBy matches (multiple users in createdBy)', () => {
      expect(
        isTaskOwner.apply(task, {
          createdBy: [
            'user:default/user-1',
            'user:default/user-2',
            'user:default/user-3',
          ],
        }),
      ).toEqual(true);
    });
  });
  describe('toQuery', () => {
    it('returns the correct query filter with values (single user in createdBy)', () => {
      expect(
        isTaskOwner.toQuery({
          createdBy: ['user:default/user-1'],
        }),
      ).toEqual({ key: 'created_by', values: ['user:default/user-1'] });
    });
  });
  it('returns the correct query filter with values (multiple users in createdBy)', () => {
    expect(
      isTaskOwner.toQuery({
        createdBy: ['user:default/user-1', 'user:default/user-2'],
      }),
    ).toEqual({
      key: 'created_by',
      values: ['user:default/user-1', 'user:default/user-2'],
    });
  });
});

describe('suspension rules', () => {
  const task: SerializedTask = {
    id: 'a-random-id',
    spec: {} as TaskSpec,
    status: 'waiting',
    createdAt: '',
    createdBy: 'user:default/user-1',
  };
  const suspended = {
    ...task,
    suspension: {
      taskId: 'a-random-id',
      attempt: 1,
      key: 'approval',
      stepId: 'review',
      reason: 'approval-required',
      resumeOn: [
        {
          id: 'decision',
          type: 'manual' as const,
          principals: ['group:default/platform'],
        },
      ],
      expiresAt: Date.now() + 60_000,
      outcome: null,
      triggerId: null,
      resumedBy: null,
    },
  };

  it('matches principals and reasons on the live suspension only', () => {
    expect(
      suspensionHasPrincipal.apply(suspended, {
        principals: ['Group:default/Platform'],
      }),
    ).toEqual(true);
    expect(
      suspensionHasPrincipal.apply(suspended, {
        principals: ['user:default/other'],
      }),
    ).toEqual(false);
    expect(
      suspensionHasPrincipal.apply(task, {
        principals: ['group:default/platform'],
      }),
    ).toEqual(false);
    expect(
      suspensionHasReason.apply(suspended, {
        reasons: ['approval-required'],
      }),
    ).toEqual(true);
    expect(
      suspensionHasReason.apply(suspended, { reasons: ['other'] }),
    ).toEqual(false);
    expect(
      suspensionHasReason.apply(task, { reasons: ['approval-required'] }),
    ).toEqual(false);
  });

  it('converts to suspension query filters', () => {
    expect(
      suspensionHasPrincipal.toQuery({
        principals: ['group:default/platform'],
      }),
    ).toEqual({
      key: 'suspension_principal',
      values: ['group:default/platform'],
    });
    expect(
      suspensionHasReason.toQuery({ reasons: ['approval-required'] }),
    ).toEqual({
      key: 'suspension_reason',
      values: ['approval-required'],
    });
  });
});

describe('integration identifier classification', () => {
  it.each(['publish:gitea', 'publish:gerrit:review'])(
    'does not normalize identifier aliases for %s',
    action => {
      expect(
        hasNumberProperty.apply(
          { action, input: { projectId: '42' } },
          { key: 'projectId', value: 42 },
        ),
      ).toEqual(false);
    },
  );

  it('classifies every in-repo scaffolder backend module', () => {
    const pluginsDir = path.resolve(__dirname, '../../..');
    if (!fs.existsSync(pluginsDir)) {
      return;
    }

    // Modules whose integrations accept identifiers as either numbers or
    // equivalent numeric strings, and are therefore covered by
    // INTEGRATION_ACTION_SEGMENT_PATTERN in rules.ts. Their registered action
    // namespaces are gitlab, github, bitbucket, bitbucketCloud and
    // bitbucketServer.
    const modulesWithIdentifierAliases = [
      'scaffolder-backend-module-bitbucket-cloud',
      'scaffolder-backend-module-bitbucket-server',
      'scaffolder-backend-module-gitlab',
      'scaffolder-backend-module-github',
    ];
    // Modules without number/numeric-string identifier aliases: gitea and
    // gerrit identify repositories through parsed repoUrl strings, and the
    // remaining modules do not register source code hosting actions.
    const modulesWithoutIdentifierAliases = [
      'scaffolder-backend-module-azure',
      'scaffolder-backend-module-confluence-to-markdown',
      'scaffolder-backend-module-cookiecutter',
      'scaffolder-backend-module-gcp',
      'scaffolder-backend-module-gerrit',
      'scaffolder-backend-module-gitea',
      'scaffolder-backend-module-notifications',
      'scaffolder-backend-module-rails',
      'scaffolder-backend-module-sentry',
      'scaffolder-backend-module-workspace-database',
      'scaffolder-backend-module-yeoman',
    ];

    const modules = fs
      .readdirSync(pluginsDir)
      .filter(name => name.startsWith('scaffolder-backend-module-'));

    // A new scaffolder backend module must be classified here: if its
    // integration accepts identifiers as both numbers and the equivalent
    // numeric strings, extend INTEGRATION_ACTION_SEGMENT_PATTERN and
    // INTEGRATION_IDENTIFIER_PROPERTIES in rules.ts and add it to
    // modulesWithIdentifierAliases above; otherwise add it to
    // modulesWithoutIdentifierAliases with a reason.
    const unclassified = modules.filter(
      name =>
        !modulesWithIdentifierAliases.includes(name) &&
        !modulesWithoutIdentifierAliases.includes(name),
    );
    expect(unclassified).toEqual([]);

    const missing = [
      ...modulesWithIdentifierAliases,
      ...modulesWithoutIdentifierAliases,
    ].filter(name => !modules.includes(name));
    expect(missing).toEqual([]);
  });
});
