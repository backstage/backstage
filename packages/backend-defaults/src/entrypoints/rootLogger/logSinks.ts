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
import { LoggerFormat, LoggerInfo } from './types';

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
   * The time of the entry in epoch milliseconds, when the formatted entry
   * carries a timestamp. Otherwise the timestamp is kept in `attributes`.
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
  /** Receives one entry per log line that passes the level filter. */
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
 * Creates the function that hands each formatted entry to every sink. The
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
    for (const sink of sinks) {
      try {
        sink.write(entry);
      } catch (sinkError) {
        // A failing sink must not break the log output, and reporting through
        // the logger would feed the failure back into the sinks.
        console.error(`Failed to write a log entry to a sink: ${sinkError}`);
      }
    }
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
    // The standard attributes that OpenTelemetry tools recognize errors by
    fields['exception.type'] = error.name;
    fields['exception.stacktrace'] = info.stack;
    // A custom format may have removed the message from the entry
    if (String(info.message).includes(error.message)) {
      fields['exception.message'] = error.message;
    }
    delete fields.stack;
  }

  // Serialized and redacted as a whole, so a secret is matched in the form it
  // takes in the serialization, wherever it appears in the entry.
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
    const parsedTime = Date.parse(timestamp);
    if (!Number.isNaN(parsedTime)) {
      time = parsedTime;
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
