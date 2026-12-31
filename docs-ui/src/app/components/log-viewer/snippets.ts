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

export const usage = `import { LogViewer } from '@backstage/ui-log-viewer';

<div style={{ height: 480 }}>
  <LogViewer text={log} />
</div>`;

export const preview = `<div style={{ height: 240, width: '100%' }}>
  <LogViewer text={log} />
</div>`;

export const labels = `<LogViewer
  text={log}
  labels={{
    search: t('log.search'),
    copyLog: t('log.copy'),
  }}
/>`;

export const customActions = `<LogViewer
  text={log}
  customActions={
    <ButtonIcon
      size="small"
      variant="tertiary"
      aria-label="Download log"
      icon={<RiDownloadLine />}
      onPress={download}
    />
  }
/>`;
