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

import { LoggerService } from '@backstage/backend-plugin-api';
import { ConnectSessionKnexStore } from 'connect-session-knex';
import { SessionData } from 'express-session';
import { Knex } from 'knex';

/**
 * A session store for express-session, backed by the auth database.
 *
 * @remarks
 *
 * The underlying store reports errors through the callback that
 * express-session passes in, but it also rejects the promise that it returns.
 * express-session ignores those promises, so every database error would also
 * become an unhandled rejection. This store consumes the rejections after the
 * callback has received the error. It also reports `touch` errors through the
 * callback, which the underlying store does not do, so that express-session
 * can finish the response.
 */
export class KnexSessionStore extends ConnectSessionKnexStore {
  constructor(options: { knex: Knex; logger: LoggerService }) {
    super({ knex: options.knex, createTable: false });
    // Each operation waits for this and reports the error through its
    // callback, so log it once here instead of leaving it unhandled.
    this.ready.catch(error => {
      options.logger.error('Failed to initialize the session store', error);
    });
  }

  override get(
    sid: string,
    callback: (err: any, session?: SessionData | null) => void,
  ) {
    return super.get(sid, callback).catch(() => null);
  }

  override set(
    sid: string,
    session: SessionData,
    callback?: (err?: any) => void,
  ) {
    return super.set(sid, session, callback).catch(() => undefined);
  }

  override touch(
    sid: string,
    session: SessionData,
    callback?: (err?: any) => void,
  ) {
    return super.touch(sid, session).then(
      () => callback?.(),
      error => callback?.(error),
    );
  }

  override destroy(sid: string, callback?: (err?: any) => void) {
    return super.destroy(sid, callback).catch(() => 0);
  }

  override length(callback: (err: any, length?: number) => void) {
    return super.length(callback).catch(() => undefined);
  }

  override clear(callback?: (err?: any) => void) {
    return super.clear(callback).catch(() => 0);
  }

  override all(
    callback: (
      err: any,
      obj?: SessionData[] | { [sid: string]: SessionData } | null,
    ) => void,
  ) {
    return super.all(callback).catch(() => []);
  }
}
