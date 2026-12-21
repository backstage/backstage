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

/** Connection settings passed to the isolated runner over IPC. */
export interface EmbeddedPostgresOptions {
  user: string;
  password: string;
  port: number;
  flags?: {
    postgres?: string[];
    initdb?: string[];
  };
}

/** Messages forwarded from the database worker to its owner. */
export interface EmbeddedPostgresResponse {
  ready?: boolean;
  shutdownError?: string;
  error?: string;
  stack?: string;
  collision?: boolean;
  log?: string;
}
