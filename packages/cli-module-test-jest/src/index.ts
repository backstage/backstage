/*
 * Copyright 2024 The Backstage Authors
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
import { createCliModule } from '@backstage/cli-node';
import packageJson from '../package.json';

export default createCliModule({
  packageJson,
  init: async reg => {
    reg.addCommand({
      path: ['repo', 'test'],
      description:
        'Run tests, forwarding args to Jest, defaulting to watch mode',
      isolatedHelp: true,
      execute: { loader: () => import('./commands/repo/test') },
    });

    reg.addPackageCommand({
      path: ['test'],
      description:
        'Run tests, forwarding args to Jest, defaulting to watch mode',
      isolatedHelp: true,
      execute: { loader: () => import('./commands/package/test') },
      repoRun: {
        description: 'Run the tests of each package',
        packageArgs: ['--no-watch'],
        workerArgs: workers => [`--maxWorkers=${workers}`],
        // These conflict with --maxWorkers, so Jest would reject both
        workerFlags: ['-i', '--runInBand', '-w'],
        // The Jest setup file referenced from the root Jest options affects
        // every package, so it is part of the cache keys and the watcher
        sharedFiles: ['scripts/jest-setup.js'],
        env: ['BACKSTAGE_OLD_TESTS'],
      },
    });
  },
});
