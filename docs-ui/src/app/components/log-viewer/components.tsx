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

'use client';

import { LogViewer } from '../../../../../packages/ui-log-viewer/src/components/LogViewer/LogViewer';

const log = [
  'Beginning step Fetch template',
  '\x1b[32minfo\x1b[39m: Fetching https://github.com/backstage/software-templates',
  '\x1b[32minfo\x1b[39m: Writing file catalog-info.yaml',
  '\x1b[33mwarn\x1b[39m: No owner given, using the default',
  'Beginning step Publish',
  '\x1b[31merror\x1b[39m: Not Found',
].join('\n');

export const Default = () => (
  <div style={{ height: 240, width: '100%' }}>
    <LogViewer text={log} />
  </div>
);
