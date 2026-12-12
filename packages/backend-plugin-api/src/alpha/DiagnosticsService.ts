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

// Keep Diagnostic in sync with @backstage/frontend-plugin-api/alpha.
/** A deprecation or capability incompatibility discovered by a plugin or framework.
 * @alpha
 */
export type Diagnostic = {
  /** Stable identifier within the reporting source. */
  code: string;
  /** Distinguishes affected items that can be fixed independently. */
  key?: string;
  /** Current functional effect on the affected capability. */
  impact: 'none' | 'degraded' | 'unavailable';
  message: string;
  remediation?: string;
  links?: Array<{ label: string; href: string }>;
};

/** Reports each observation with attribution from the calling plugin's scope. @alpha */
export interface DiagnosticsService {
  report(report: Diagnostic): void;
}
