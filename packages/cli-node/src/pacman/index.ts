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
export {
  detectPackageManager,
  type DetectPackageManagerOptions,
  type PackageManager,
  type PackageManagerInstallOptions,
  type PackageInfo,
  type ParseLockfileOptions,
} from './PackageManager';
export type {
  PackageManagerLockfile,
  LockfileEntry,
  ResolvedLockfilePackage,
} from './PackageManagerLockfile';
export { Pnpm, type PnpmCreateOptions } from './pnpm';
export {
  Yarn,
  type YarnCreateOptions,
  YarnLockfile,
  Lockfile,
  type LockfileQueryEntry,
  type LockfileDiff,
  type LockfileDiffEntry,
} from './yarn';
