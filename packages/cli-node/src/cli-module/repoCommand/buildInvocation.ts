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

import type { SelectedPackage } from './selectPackages';

/**
 * Assembles the command line used to run a package command in a subprocess.
 *
 * @internal
 */
export function buildInvocation(options: {
  execPath: string;
  cliPath: string;
  packageCommand: string[];
  selected: SelectedPackage;
  packageArgs?: string[];
  /** Values of the flags the target declared, from the command line */
  forwardArgs?: string[];
}): string[] {
  return [
    options.execPath,
    options.cliPath,
    ...options.packageCommand,
    ...options.selected.scriptArgs,
    ...(options.packageArgs ?? []),
    ...(options.forwardArgs ?? []),
  ];
}
