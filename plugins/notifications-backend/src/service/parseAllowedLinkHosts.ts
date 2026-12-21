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

/**
 * LDH hostname per RFC 952 / RFC 1123:
 * - one or more labels separated by `.`
 * - each label: letters/digits only at the ends; hyphens allowed in the middle
 * - each label 1–63 chars; whole name 1–253 chars
 * - case-insensitive; no underscores or other punctuation
 */
const LDH_HOSTNAME =
  /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(?:\.(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?))*$/i;

export function parseAllowedLinkHosts(
  allowedLinkHosts: string[] | undefined,
  logger: LoggerService,
): string[] | undefined {
  if (allowedLinkHosts === undefined) {
    return undefined;
  }

  return allowedLinkHosts.flatMap(entry => {
    const trimmedEntry = entry.trim();

    if (!trimmedEntry) {
      return [];
    }

    if (Array.from(trimmedEntry).some(char => char.charCodeAt(0) > 0x7f)) {
      logger.warn(
        `Ignoring notifications.allowedLinkHosts entry '${entry}': use ASCII/punycode hostnames only`,
      );
      return [];
    }

    const hostname = getHostname(trimmedEntry);

    if (hostname === undefined) {
      logger.warn(
        `Ignoring invalid notifications.allowedLinkHosts entry '${entry}'`,
      );
      return [];
    }

    if (trimmedEntry.toLowerCase() !== hostname) {
      logger.warn(
        `Ignoring notifications.allowedLinkHosts entry '${entry}': use bare hostnames only`,
      );
      return [];
    }

    if (!LDH_HOSTNAME.test(hostname)) {
      logger.warn(
        `Ignoring invalid notifications.allowedLinkHosts entry '${entry}'`,
      );
      return [];
    }

    return [hostname];
  });
}

function getHostname(entry: string): string | undefined {
  try {
    const hostname = new URL(
      entry.includes('://') ? entry : `http://${entry}`,
    ).hostname.toLowerCase();

    return hostname || undefined;
  } catch {
    return undefined;
  }
}
