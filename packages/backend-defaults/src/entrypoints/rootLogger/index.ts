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

export { rootLoggerServiceFactory } from './rootLoggerServiceFactory';
export { WinstonLogger, type WinstonLoggerOptions } from './WinstonLogger';
export {
  type WinstonLoggerLevelOverride,
  type WinstonLoggerLevelOverrideMatchers,
} from './types';
export {
  DefaultRootLoggerService,
  type DefaultRootLoggerServiceOptions,
} from './DefaultRootLoggerService';
export type {
  LoggerInfo,
  LoggerFormat,
  LoggerTransport,
  LoggerLevelOverride,
  LoggerLevelOverrideMatchers,
} from './types';
export {
  logSinksServiceRef,
  type LogSink,
  type LogSinkEntry,
} from './logSinks';
