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

/**
 * Node.js library for Backstage CLIs
 *
 * @packageDocumentation
 */

export * from './auth';
export * from './cache';
export * from './cli-module';
export * from './concurrency';
export * from './git';
export * from './input';
export * from './monorepo';
// Only the old name is public, so that new code reads lockfiles through the
// package manager API rather than through the class for one package manager
export {
  YarnLockfile as Lockfile,
  type LockfileQueryEntry,
  type LockfileDiff,
  type LockfileDiffEntry,
} from './pacman';
export * from './roles';
export * from './scripts';
export * from './yarn';
