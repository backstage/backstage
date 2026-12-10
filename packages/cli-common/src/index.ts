/*
 * Copyright 2020 The Backstage Authors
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

/**
 * Common functionality used by cli, backend, and create-app
 *
 * @packageDocumentation
 */

export { assertMonorepoDetected } from './monorepo';
export type { MonorepoInfo } from './monorepo';
export { getWorkspacePackageNames } from './workspacePackages';
export { findPaths, findOwnPaths, targetPaths, BACKSTAGE_JSON } from './paths';
export { isChildPath } from './isChildPath';
export type { Paths, TargetPaths, OwnPaths, ResolveFunc } from './paths';
export {
  run,
  runOutput,
  runCheck,
  type RunChildProcess,
  type RunOptions,
  type RunOnOutput,
} from './run';
export { ExitCodeError, SignalError } from './errors';
