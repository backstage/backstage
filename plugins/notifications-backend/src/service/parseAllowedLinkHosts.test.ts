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

import { mockServices } from '@backstage/backend-test-utils';
import { parseAllowedLinkHosts } from './parseAllowedLinkHosts';

describe('parseAllowedLinkHosts', () => {
  const logger = mockServices.logger.mock();

  it('should return undefined when the config value is unset', () => {
    expect(parseAllowedLinkHosts(undefined, logger)).toEqual(undefined);
    expect(logger.warn).not.toHaveBeenCalled();
  });

  it('should return an empty list when the config value is an empty array', () => {
    expect(parseAllowedLinkHosts([], logger)).toEqual([]);
    expect(logger.warn).not.toHaveBeenCalled();
  });

  it('should normalize bare hostnames and skips blank entries', () => {
    expect(
      parseAllowedLinkHosts(
        ['Example.COM', '  docs.example.com  ', '', '   ', 'localhost'],
        logger,
      ),
    ).toEqual(['example.com', 'docs.example.com', 'localhost']);
    expect(logger.warn).not.toHaveBeenCalled();
  });

  it('should ignore URL-like entries with a bare-hostname warning', () => {
    expect(
      parseAllowedLinkHosts(
        [
          'https://Example.COM/path',
          'docs.example.com:443',
          'http://localhost:7007/',
          'example.com',
        ],
        logger,
      ),
    ).toEqual(['example.com']);

    expect(logger.warn).toHaveBeenCalledTimes(3);
    expect(logger.warn).toHaveBeenCalledWith(
      "Ignoring notifications.allowedLinkHosts entry 'https://Example.COM/path': use bare hostnames only",
    );
    expect(logger.warn).toHaveBeenCalledWith(
      "Ignoring notifications.allowedLinkHosts entry 'docs.example.com:443': use bare hostnames only",
    );
    expect(logger.warn).toHaveBeenCalledWith(
      "Ignoring notifications.allowedLinkHosts entry 'http://localhost:7007/': use bare hostnames only",
    );
  });

  it('should accept punycode IDN hostnames and ignore non-ASCII, empty-hostname, and invalid entries with warnings', () => {
    expect(
      parseAllowedLinkHosts(
        [
          'xn--e1aybc.example',
          'exämple.com',
          'http://',
          '://bad',
          'example.com',
        ],
        logger,
      ),
    ).toEqual(['xn--e1aybc.example', 'example.com']);

    expect(logger.warn).toHaveBeenCalledWith(
      "Ignoring notifications.allowedLinkHosts entry 'exämple.com': use ASCII/punycode hostnames only",
    );
    expect(logger.warn).toHaveBeenCalledWith(
      "Ignoring invalid notifications.allowedLinkHosts entry 'http://'",
    );
    expect(logger.warn).toHaveBeenCalledWith(
      "Ignoring invalid notifications.allowedLinkHosts entry '://bad'",
    );
  });

  it('should ignore wildcard and invalid LDH hostname entries with a warning', () => {
    expect(
      parseAllowedLinkHosts(
        [
          '*.example.com',
          'example.com',
          '*.localhost',
          '_underscore.example.com',
          '-bad.example.com',
          'bad-.example.com',
        ],
        logger,
      ),
    ).toEqual(['example.com']);

    expect(logger.warn).toHaveBeenCalledWith(
      "Ignoring invalid notifications.allowedLinkHosts entry '*.example.com'",
    );
    expect(logger.warn).toHaveBeenCalledWith(
      "Ignoring invalid notifications.allowedLinkHosts entry '*.localhost'",
    );
    expect(logger.warn).toHaveBeenCalledWith(
      "Ignoring invalid notifications.allowedLinkHosts entry '_underscore.example.com'",
    );
    expect(logger.warn).toHaveBeenCalledWith(
      "Ignoring invalid notifications.allowedLinkHosts entry '-bad.example.com'",
    );
    expect(logger.warn).toHaveBeenCalledWith(
      "Ignoring invalid notifications.allowedLinkHosts entry 'bad-.example.com'",
    );
  });
});
