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

import { createServiceRef } from '@backstage/backend-plugin-api';
import { LEVEL, MESSAGE, stringifyLogValue } from './formats';
import { writeToSinksSync } from '../../lib/writeToSinks';
import { LoggerFormat, LoggerInfo } from './types';

// Only ISO 8601 strings become the time of an entry: other date formats are
// ambiguous — 05-12-2026 reads as 12 May, and a local time in whole seconds
// loses the order of records within a second.
const iso8601 = /^\d{4}-\d{2}-\d{2}(?:T|$)/;

/**
 * A normalized log entry delivered to a {@link LogSink}.
 *
 * Entries are delivered after the root logger's level filter, format and
 * redaction of secrets. An entry describing an error carries the standard
 * `exception.type`, `exception.message` and `exception.stacktrace`
 * attributes, all redacted.
 *
 * @public
 */
export interface LogSinkEntry {
  /** The log level name, for example `info`. */
  level: string;
  /** The message of the entry, redacted. */
  message: unknown;
  /**
   * The time of the entry in epoch milliseconds, from a finite number or an
   * ISO 8601 string on the formatted entry. Other timestamp values are kept
   * in `attributes`.
   */
  timestamp?: number;
  /** The structured fields of the entry, serialized and redacted as a whole. */
  attributes: { [key: string]: unknown };
}

/**
 * An additional destination for the root logger's entries.
 *
 * Sinks are registered as backend modules through the
 * {@link logSinksServiceRef} service reference and must not depend on the
 * root logger, which would be circular.
 *
 * @public
 */
export interface LogSink {
  /** Called once for every entry that passes the level filter. */
  write(entry: LogSinkEntry): void;
}

/**
 * A non-singleton reference to log sink services. Every registered sink
 * receives every log entry that the root logger writes to standard output,
 * and a failing sink never blocks the other sinks or the output itself.
 *
 * @example
 * Adding a log sink from a backend module.
 * ```ts
 * export const myLogSinkModule = createBackendModule({
 *   pluginId: 'app',
 *   register(reg) {
 *     reg.registerService(
 *       createServiceFactory({
 *         service: logSinksServiceRef,
 *         deps: {},
 *         async factory() {
 *           return {
 *             write: entry => {
 *               // send the entry wherever you like
 *             },
 *           };
 *         },
 *       }),
 *     );
 *   },
 * });
 * ```
 *
 * @public
 */
export const logSinksServiceRef = createServiceRef<LogSink>({
  id: 'core.log.sinks',
  scope: 'root',
  multiton: true,
});

/**
 * Creates the function that delivers each formatted entry to every sink. The
 * entries are normalized and redacted once, and a sink that throws is
 * reported without breaking the log output.
 *
 * @internal
 */
export function createLogSinkWriter(
  redacter: LoggerFormat,
  sinks: LogSink[],
): (info: LoggerInfo, error?: Error) => void {
  if (!sinks.length) {
    return () => {};
  }
  return (info, error) => {
    const entry = normalizeLogSinkEntry(info, error, redacter);
    // Report through console, not the logger, to avoid feeding failures back into sinks
    writeToSinksSync(sinks, entry, 'log entry');
  };
}

function normalizeLogSinkEntry(
  info: LoggerInfo,
  error: Error | undefined,
  redacter: LoggerFormat,
): LogSinkEntry {
  const level = String(info[LEVEL] ?? info.level);
  const { level: _level, ...fields } = info;
  if (error && typeof info.stack === 'string') {
    // The standard attributes that log aggregation tools recognize errors by
    fields['exception.type'] = error.name;
    fields['exception.stacktrace'] = info.stack;
    // A custom format may have removed the message from the entry
    if (String(info.message).includes(error.message)) {
      fields['exception.message'] = error.message;
    }
    delete fields.stack;
  }

  // Serialized and redacted as a whole, so a secret is matched in the form it
  // takes when serialized, wherever it appears in the entry.
  const line: LoggerInfo = {
    level: '',
    message: '',
    [MESSAGE]: stringifyLogValue(fields),
  };
  redacter.transform(line);
  const { message, timestamp, ...attributes } = parseEntry(
    String(line[MESSAGE]),
  );

  let time: number | undefined = undefined;
  if (typeof timestamp === 'string') {
    if (iso8601.test(timestamp)) {
      const parsedTime = Date.parse(timestamp);
      if (!Number.isNaN(parsedTime)) {
        time = parsedTime;
      }
    }
  } else if (typeof timestamp === 'number' && Number.isFinite(timestamp)) {
    time = timestamp;
  }
  if (time === undefined && timestamp !== undefined) {
    attributes.timestamp = timestamp;
  }

  return {
    level,
    message,
    ...(time === undefined ? {} : { timestamp: time }),
    attributes,
  };
}

function parseEntry(line: string): Record<string, unknown> {
  let entry: unknown;
  try {
    entry = JSON.parse(line);
  } catch {
    // A secret that spans the JSON syntax was replaced, so only the text is left
    entry = line;
  }
  return entry && typeof entry === 'object' && !Array.isArray(entry)
    ? (entry as Record<string, unknown>)
    : { message: entry };
}
