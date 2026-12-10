/*
 * Copyright 2025 The Backstage Authors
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

/**
 * The lint module owns the shared definition of the `lint` target of
 * `backstage-cli repo run`, so that the modules providing the `package lint`
 * implementations do not need to keep their own copies of it in sync.
 */
export default createCliModule({
  packageJson,
  init: async reg => {
    reg.addRunTarget({
      name: 'lint',
      description: 'Lint all packages that lint with backstage-cli',
      packageCommand: ['package', 'lint'],
      flags: {
        fix: {
          type: Boolean,
          description: 'Attempt to automatically fix violations',
        },
        maxWarnings: {
          type: Number,
          description:
            'Fail if more than this number of warnings are reported. -1 allows warnings.',
        },
      },
    });
  },
});
