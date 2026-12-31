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
import { SessionData, Store } from 'express-session';
import { Knex } from 'knex';

const TABLE = 'sessions';

// Used when the session cookie has no max age
const DEFAULT_EXPIRY_MS = 24 * 60 * 60 * 1000;

const DEFAULT_CLEANUP_INTERVAL_MS = 60_000;

type Callback<T> = (err: any, value?: T) => void;

/**
 * A session store for express-session, backed by the `sessions` table of the
 * auth database.
 *
 * @remarks
 *
 * Rows have the format that the `connect-session-knex` library, which this
 * store replaces, wrote: the session as JSON in `sess`, and the expiry time in
 * `expired`, as an ISO 8601 string, or in MySQL as a `YYYY-MM-DD HH:MM:SS`
 * string in UTC. The comparisons with the current time are the same too, so
 * sessions that were stored before keep working.
 *
 * Errors are reported through the callbacks that express-session passes in.
 * The promises that the methods return never reject, since express-session
 * ignores them. Each callback is called once, and an error that it throws is
 * logged.
 */
export class KnexSessionStore extends Store {
  readonly #knex: Knex;
  readonly #logger: LoggerService;
  readonly #ready: Promise<void>;
  readonly #cleanupIntervalMs: number;
  #cleanupTimer?: NodeJS.Timeout;
  #closed = false;

  constructor(options: {
    knex: Knex;
    logger: LoggerService;
    /** How often expired sessions are removed, 0 to never remove them. */
    cleanupIntervalMs?: number;
  }) {
    super();
    this.#knex = options.knex;
    this.#logger = options.logger;
    this.#cleanupIntervalMs =
      options.cleanupIntervalMs ?? DEFAULT_CLEANUP_INTERVAL_MS;
    const knex = options.knex;
    this.#ready = (async () => {
      if (!(await knex.schema.hasTable(TABLE))) {
        throw new Error(`Missing ${TABLE} table`);
      }
    })();
    // Each operation waits for this and reports the error through its
    // callback, so log it once here instead of leaving it unhandled.
    this.#ready.then(
      () => this.#scheduleCleanup(0),
      error => {
        this.#logger.error('Failed to initialize the session store', error);
      },
    );
  }

  /** Stops the periodic removal of expired sessions. */
  close() {
    this.#closed = true;
    clearTimeout(this.#cleanupTimer);
  }

  override get(sid: string, callback: Callback<SessionData | null>) {
    return this.#run(callback, async () => {
      const rows = await this.#knex(TABLE)
        .select('sess')
        .where('sid', sid)
        .andWhereRaw(...this.#notExpired());
      return rows.length > 0 ? parseSession(rows[0].sess) : null;
    });
  }

  override set(sid: string, session: SessionData, callback?: Callback<void>) {
    return this.#run(callback, async () => {
      const maxAge = session.cookie?.maxAge;
      const expired = Date.now() + (maxAge ? maxAge : DEFAULT_EXPIRY_MS);
      await this.#knex(TABLE)
        .insert({
          sid,
          sess: JSON.stringify(session),
          expired: this.#formatDate(new Date(expired)),
        })
        .onConflict('sid')
        .merge(['sess', 'expired']);
    });
  }

  override touch(sid: string, session: SessionData, callback?: () => void) {
    return this.#run(callback, async () => {
      const expires = session?.cookie?.expires;
      if (!expires) {
        return;
      }
      await this.#knex(TABLE)
        .where('sid', sid)
        .andWhereRaw(...this.#notExpired())
        .update({ expired: this.#formatDate(new Date(expires)) });
    });
  }

  override destroy(sid: string, callback?: Callback<void>) {
    return this.#run(callback, async () => {
      await this.#knex(TABLE).where('sid', sid).delete();
    });
  }

  override length(callback: Callback<number>) {
    return this.#run(callback, async () => {
      const [{ count }] = await this.#knex(TABLE).count('sid as count');
      return Number(count ?? 0);
    });
  }

  override clear(callback?: Callback<void>) {
    return this.#run(callback, async () => {
      await this.#knex(TABLE).delete();
    });
  }

  override all(callback: Callback<SessionData[]>) {
    return this.#run(callback, async () => {
      const rows = await this.#knex(TABLE)
        .select('sess')
        .whereRaw(...this.#notExpired());
      return rows.map(row => parseSession(row.sess));
    });
  }

  /** Removes the sessions that have expired. */
  async removeExpired(): Promise<void> {
    await this.#ready;
    const now = this.#formatDate(new Date());
    const condition = this.#isSqlite()
      ? 'datetime(expired) < datetime(?)'
      : `expired < CAST(? AS ${this.#timestampType()})`;
    await this.#knex(TABLE).whereRaw(condition, [now]).delete();
  }

  // Runs an operation once the store is ready, and reports the result or the
  // error through the callback. The returned promise never rejects, and the
  // callback is called once, also when it throws.
  async #run<T>(
    callback: ((err: any, value?: T) => void) | undefined,
    operation: () => Promise<T>,
  ): Promise<T | undefined> {
    let result: { value: T } | { error: unknown };
    try {
      await this.#ready;
      result = { value: await operation() };
    } catch (error) {
      result = { error };
    }
    try {
      if ('error' in result) {
        callback?.(result.error);
      } else {
        callback?.(null, result.value);
      }
    } catch (error) {
      this.#logger.error('Session store callback failed', error);
    }
    return 'value' in result ? result.value : undefined;
  }

  #scheduleCleanup(delayMs: number) {
    if (this.#closed || this.#cleanupIntervalMs <= 0) {
      return;
    }
    this.#cleanupTimer = setTimeout(async () => {
      try {
        await this.removeExpired();
      } catch (error) {
        this.#logger.warn('Failed to remove expired sessions', error);
      }
      this.#scheduleCleanup(this.#cleanupIntervalMs);
    }, delayMs);
    this.#cleanupTimer.unref();
  }

  // A condition that matches the sessions that have not expired yet
  #notExpired(): [string, string[]] {
    const now = this.#formatDate(new Date());
    if (this.#isSqlite()) {
      return ['datetime(?) <= datetime(expired)', [now]];
    }
    return [`CAST(? AS ${this.#timestampType()}) <= expired`, [now]];
  }

  // The format that connect-session-knex used, so that the stored values and
  // the comparisons stay the same
  #formatDate(date: Date): string {
    const iso = date.toISOString();
    return this.#isMySql() ? iso.slice(0, 19).replace('T', ' ') : iso;
  }

  #timestampType() {
    if (this.#isMySql()) {
      return 'DATETIME';
    }
    return this.#knex.client.dialect === 'postgresql'
      ? 'timestamp with time zone'
      : 'timestamp';
  }

  #isSqlite() {
    return this.#knex.client.dialect === 'sqlite3';
  }

  #isMySql() {
    return this.#knex.client.dialect === 'mysql';
  }
}

function parseSession(sess: unknown): SessionData {
  return (typeof sess === 'string' ? JSON.parse(sess) : sess) as SessionData;
}
