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

import { logs } from '@opentelemetry/api';
import { LEVEL, MESSAGE, stringifyLogValue } from './formats';
import { LoggerFormat, LoggerInfo } from './types';

// The values of SeverityNumber in @opentelemetry/api, which older versions don't export.
// The mapping is the same as in @opentelemetry/instrumentation-winston.
const severityNumbers: Record<string, number> = {
  error: 17,
  warn: 13,
  info: 9,
  http: 7,
  verbose: 6,
  debug: 5,
  silly: 1,
};

const isoDatePattern =
  /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}.*(?:Z|[+-]\d{2}:?\d{2})$/;

/**
 * Gives a logger from `DefaultRootLoggerService.create` its own OpenTelemetry
 * logger name, without adding it to the public options.
 */
export const openTelemetryLoggerName = Symbol('openTelemetryLoggerName');

/**
 * Sends log entries to the OpenTelemetry Logs API if `OTEL_LOGS_EXPORTER` is
 * set and isn't `none`, the setting that the Node SDK exports logs by.
 */
export function createOpenTelemetryOutput(
  redacter: LoggerFormat,
  name: string = 'backstage-service-root-logger',
): ((info: LoggerInfo, error?: Error) => void) | undefined {
  const exporters =
    process.env.OTEL_LOGS_EXPORTER?.split(',')
      .map(exporter => exporter.trim())
      .filter(Boolean) ?? [];
  // The Logs API was added in version 1.10, but apps that use version 2 of the
  // OpenTelemetry SDK have to stay on 1.9.
  if (!exporters.length || exporters.includes('none') || !logs) {
    return undefined;
  }
  const logger = logs.getLogger(name);

  return (info, error) => {
    const severityText = String(info[LEVEL] ?? info.level);
    const severityNumber = severityNumbers[severityText];
    if (!logger.enabled({ severityNumber })) {
      return;
    }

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

    // Serialized and redacted as a whole, like the JSON line on stdout
    const line: LoggerInfo = {
      level: '',
      message: '',
      [MESSAGE]: stringifyLogValue(fields),
    };
    redacter.transform(line);
    const { message, timestamp, ...attributes } = parseEntry(
      String(line[MESSAGE]),
    );

    // Sent as a date, since the SDK takes low numbers as relative to when the
    // process started. Strings other than ISO dates with a UTC offset are
    // ambiguous.
    const time = new Date(
      typeof timestamp === 'number' || isoDatePattern.test(String(timestamp))
        ? timestamp
        : NaN,
    );
    const isValidTime = !Number.isNaN(time.getTime());
    if (!isValidTime && timestamp !== undefined) {
      attributes.timestamp = timestamp;
    }
    logger.emit({
      severityNumber,
      severityText,
      ...(isValidTime ? { timestamp: time } : {}),
      body: message,
      attributes,
    });
  };
}

function parseEntry(line: string): Record<string, any> {
  let entry: unknown;
  try {
    entry = JSON.parse(line);
  } catch {
    // A secret that spans JSON syntax was replaced, so only the text is left
    entry = line;
  }
  return entry && typeof entry === 'object' && !Array.isArray(entry)
    ? entry
    : { message: entry };
}
