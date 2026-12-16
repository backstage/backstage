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

/**
 * Sends log entries to the OpenTelemetry Logs API, which discards them unless
 * the application has registered a logger provider.
 */
export function createOpenTelemetryOutput(
  redacter: LoggerFormat,
): ((info: LoggerInfo, error?: Error) => void) | undefined {
  // The Logs API was added in version 1.10, but apps that use version 2 of the
  // OpenTelemetry SDK have to stay on 1.9.
  if (!logs) {
    return undefined;
  }
  const logger = logs.getLogger('backstage-service-root-logger');

  const redactLine = (line: string) => {
    const info: LoggerInfo = { level: '', message: '', [MESSAGE]: line };
    redacter.transform(info);
    return String(info[MESSAGE]);
  };

  // The standard output is redacted as JSON, so secrets that are configured in
  // that form, such as private keys with `\n` for line breaks, match there too.
  const redact = (text: string) => {
    const redacted = redactLine(text);
    const json = JSON.stringify(redacted);
    const redactedJson = redactLine(json);
    if (redactedJson === json) {
      return redacted;
    }
    try {
      return String(JSON.parse(redactedJson));
    } catch {
      return '***';
    }
  };

  const redactKeys = (fields: object) =>
    Object.fromEntries(
      Object.entries(fields).map(([key, value]) => [redact(key), value]),
    );

  // The same JSON representation of the value as in the other output
  const toSafeValue = (value: unknown) => {
    const json = stringifyLogValue(value);
    if (json === undefined) {
      return undefined;
    }
    return JSON.parse(json, (_key, item) => {
      if (typeof item === 'string') {
        return redact(item);
      }
      if (typeof item === 'number') {
        const redacted = redact(String(item));
        return redacted === String(item) ? item : redacted;
      }
      if (item && typeof item === 'object' && !Array.isArray(item)) {
        return redactKeys(item);
      }
      return item;
    });
  };

  return (info, error) => {
    const severityText = String(info[LEVEL] ?? info.level);
    const severityNumber = severityNumbers[severityText];
    if (!logger.enabled({ severityNumber })) {
      return;
    }

    const { level: _level, message, ...fields } = info;
    if (error && typeof info.stack === 'string') {
      // The standard attributes that OpenTelemetry tools recognize errors by
      fields['exception.type'] = error.name;
      fields['exception.stacktrace'] = info.stack;
      // A custom format may have removed the message from the entry
      if (String(message).includes(error.message)) {
        fields['exception.message'] = error.message;
      }
      delete fields.stack;
    }
    logger.emit({
      severityNumber,
      severityText,
      body: toSafeValue(message),
      attributes: redactKeys(
        Object.fromEntries(
          Object.entries(fields)
            .map(([key, value]) => [key, toSafeValue(value)])
            .filter(([, value]) => value !== undefined),
        ),
      ),
    });
  };
}
