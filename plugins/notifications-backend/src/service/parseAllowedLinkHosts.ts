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

    if (trimmedEntry.includes('*')) {
      logger.warn(
        `Ignoring notifications.allowedLinkHosts entry '${entry}': wildcards are not supported`,
      );
      return [];
    }

    const hostname = getHostname(trimmedEntry, logger);

    if (hostname === undefined) {
      return [];
    }

    if (!hostname) {
      logger.warn(
        `Ignoring invalid notifications.allowedLinkHosts entry '${entry}'`,
      );
      return [];
    }

    if (
      trimmedEntry.includes('://') ||
      trimmedEntry.includes('/') ||
      /:\d+/.test(trimmedEntry)
    ) {
      logger.warn(
        `notifications.allowedLinkHosts entry '${entry}' normalized to hostname '${hostname}' (use bare hostnames only)`,
      );
    }

    return [hostname];
  });
}

function getHostname(entry: string, logger: LoggerService): string | undefined {
  try {
    return new URL(
      entry.includes('://') ? entry : `http://${entry}`,
    ).hostname.toLowerCase();
  } catch {
    logger.warn(
      `Ignoring invalid notifications.allowedLinkHosts entry '${entry}'`,
    );

    return undefined;
  }
}
