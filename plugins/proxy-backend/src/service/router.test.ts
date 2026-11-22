/*
 * Copyright 2020 The Backstage Authors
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
import { Request, Response } from 'express';
import * as http from 'node:http';
import {
  createProxyMiddleware,
  fixRequestBody,
  type Options,
} from 'http-proxy-middleware';
import { ProxyConfig } from '@backstage/plugin-proxy-node/alpha';
import { buildMiddleware, createRouter } from './router';

jest.mock('http-proxy-middleware', () => ({
  createProxyMiddleware: jest.fn(() => () => undefined),
  fixRequestBody: jest.fn(),
}));

const mockCreateProxyMiddleware = createProxyMiddleware as jest.MockedFunction<
  typeof createProxyMiddleware
>;

const getPathRewrite = (config: Options, req = {} as Request) => {
  const pathRewrite = config.pathRewrite as (
    path: string,
    req: http.IncomingMessage,
  ) => string;
  return (path: string) => pathRewrite(path, req);
};

// Calls the handler like http-proxy-middleware does for the request to the target
const callProxyReq = (config: Options) => {
  const req = {} as Request;
  getPathRewrite(config, req)('/test');
  const proxyReq = { prependListener: jest.fn() } as any;
  config.on!.proxyReq!(proxyReq, req, {} as Response, {});
};

describe('createRouter', () => {
  const deps = {
    logger: mockServices.logger.mock(),
    discovery: mockServices.discovery(),
    httpAuthService: mockServices.httpAuth(),
    httpRouterService: mockServices.httpRouter.mock(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('where all proxy config are valid', () => {
    const config = mockServices.rootConfig({
      data: {
        backend: {
          baseUrl: 'https://example.com:7007',
          listen: {
            port: 7007,
          },
        },
        proxy: {
          endpoints: {
            '/test': {
              target: 'https://example.com',
              headers: {
                Authorization: 'Bearer supersecret',
              },
            },
          },
        },
      },
    });

    beforeEach(() => {
      mockCreateProxyMiddleware.mockClear();
    });

    it('works', async () => {
      const router = await createRouter({
        ...deps,
        config,
      });
      expect(router).toBeDefined();
    });

    it('supports deprecated proxy configuration', async () => {
      const router = await createRouter({
        ...deps,
        config: mockServices.rootConfig({
          data: {
            proxy: {
              endpoints: {
                '/test': {
                  target: 'https://example.com',
                  headers: {
                    Authorization: 'Bearer supersecret',
                  },
                },
              },
            },
          },
        }),
      });
      expect(router).toBeDefined();
      expect(mockCreateProxyMiddleware).toHaveBeenCalledWith(
        expect.objectContaining({
          target: 'https://example.com/',
          pathFilter: expect.any(Function),
        }),
      );
    });

    it('revives request bodies when set', async () => {
      const router = await createRouter({
        ...deps,
        config: mockServices.rootConfig({
          data: {
            proxy: {
              endpoints: {
                '/test': {
                  target: 'https://example.com',
                  headers: {
                    Authorization: 'Bearer supersecret',
                  },
                },
              },
              reviveConsumedRequestBodies: true,
            },
          },
        }),
      });
      expect(router).toBeDefined();

      callProxyReq(mockCreateProxyMiddleware.mock.calls[0][0]);
      expect(fixRequestBody).toHaveBeenCalledTimes(1);
    });

    it('does not revive request bodies when not set', async () => {
      const router = await createRouter({
        config,
        ...deps,
      });
      expect(router).toBeDefined();

      callProxyReq(mockCreateProxyMiddleware.mock.calls[0][0]);
      expect(fixRequestBody).not.toHaveBeenCalled();
    });
  });

  describe('where buildMiddleware would fail', () => {
    it('throws an error if skip failures is not set', async () => {
      const config = mockServices.rootConfig({
        data: {
          backend: {
            baseUrl: 'https://example.com:7007',
            listen: {
              port: 7007,
            },
          },
          // no target would cause the buildMiddleware to fail
          proxy: {
            endpoints: {
              '/test': {
                headers: {
                  Authorization: 'Bearer supersecret',
                },
              },
            },
          },
        },
      });
      await expect(
        createRouter({
          ...deps,
          config,
        }),
      ).rejects.toThrow(
        new Error(
          'Proxy target for route "/test" must be a string, but is of type undefined',
        ),
      );
    });

    it('works if skip failures is set', async () => {
      const config = mockServices.rootConfig({
        data: {
          backend: {
            baseUrl: 'https://example.com:7007',
            listen: {
              port: 7007,
            },
          },
          // no target would cause the buildMiddleware to fail
          proxy: {
            endpoints: {
              '/test': {
                credentials: 'dangerously-allow-unauthenticated',
                headers: {
                  Authorization: 'Bearer supersecret',
                },
              },
            },
            skipInvalidProxies: true,
          },
        },
      });
      const router = await createRouter({
        ...deps,
        config,
      });
      expect(deps.logger.warn.mock.calls[0][0]).toEqual(
        'skipped configuring /test due to Proxy target for route "/test" must be a string, but is of type undefined',
      );
      expect(deps.httpRouterService.addAuthPolicy).not.toHaveBeenCalled();
      expect(router).toBeDefined();
    });
  });
});

describe('buildMiddleware', () => {
  const logger = mockServices.logger.mock();
  const httpAuthService = mockServices.httpAuth();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('accepts strings prefixed by /', async () => {
    buildMiddleware(
      '/proxy',
      logger,
      '/test',
      'http://mocked',
      httpAuthService,
      false,
    );

    expect(createProxyMiddleware).toHaveBeenCalledTimes(1);

    const [fullConfig] = mockCreateProxyMiddleware.mock.calls[0];
    const filter = fullConfig.pathFilter as (
      pathname: string,
      req: Partial<http.IncomingMessage>,
    ) => boolean;
    expect(filter('', { method: 'GET', headers: {} })).toBe(true);
    expect(filter('', { method: 'POST', headers: {} })).toBe(true);
    expect(filter('', { method: 'PUT', headers: {} })).toBe(true);
    expect(filter('', { method: 'PATCH', headers: {} })).toBe(true);
    expect(filter('', { method: 'DELETE', headers: {} })).toBe(true);

    const pathRewrite = getPathRewrite(fullConfig);
    expect(pathRewrite('/proxy/test')).toBe('/');
    expect(pathRewrite('/proxy/test/some/path?q=1')).toBe('/some/path?q=1');
    expect(fullConfig.changeOrigin).toBe(true);
    expect(fullConfig.agent).toBe(false);

    fullConfig.logger!.info('[HPM] %s %s', 'GET', '/proxy/test');
    expect(logger.info).not.toHaveBeenCalled();
    expect(logger.debug).toHaveBeenCalledWith('[HPM] GET /proxy/test');
  });

  it('accepts routes not prefixed with / when path is not suffixed with /', async () => {
    buildMiddleware(
      '/proxy',
      logger,
      'test',
      'http://mocked',
      httpAuthService,
      false,
    );

    expect(createProxyMiddleware).toHaveBeenCalledTimes(1);

    const [fullConfig] = mockCreateProxyMiddleware.mock.calls[0];
    const filter = fullConfig.pathFilter as (
      pathname: string,
      req: Partial<http.IncomingMessage>,
    ) => boolean;
    expect(filter('', { method: 'GET', headers: {} })).toBe(true);
    expect(filter('', { method: 'POST', headers: {} })).toBe(true);
    expect(filter('', { method: 'PUT', headers: {} })).toBe(true);
    expect(filter('', { method: 'PATCH', headers: {} })).toBe(true);
    expect(filter('', { method: 'DELETE', headers: {} })).toBe(true);

    const pathRewrite = getPathRewrite(fullConfig);
    expect(pathRewrite('/proxy/test/some/path')).toBe('/some/path');
    expect(fullConfig.changeOrigin).toBe(true);
  });

  it('accepts routes prefixed with / when path is suffixed with /', async () => {
    buildMiddleware(
      '/proxy/',
      logger,
      '/test',
      'http://mocked',
      httpAuthService,
      false,
    );

    expect(createProxyMiddleware).toHaveBeenCalledTimes(1);

    const [fullConfig] = mockCreateProxyMiddleware.mock.calls[0];
    const filter = fullConfig.pathFilter as (
      pathname: string,
      req: Partial<http.IncomingMessage>,
    ) => boolean;
    expect(filter('', { method: 'GET', headers: {} })).toBe(true);
    expect(filter('', { method: 'POST', headers: {} })).toBe(true);
    expect(filter('', { method: 'PUT', headers: {} })).toBe(true);
    expect(filter('', { method: 'PATCH', headers: {} })).toBe(true);
    expect(filter('', { method: 'DELETE', headers: {} })).toBe(true);

    const pathRewrite = getPathRewrite(fullConfig);
    expect(pathRewrite('/proxy/test/some/path')).toBe('/some/path');
    expect(fullConfig.changeOrigin).toBe(true);
  });

  it('joins the target path and the request path like earlier versions', async () => {
    buildMiddleware(
      '/proxy',
      logger,
      '/test',
      'http://mocked/svc',
      httpAuthService,
      false,
    );
    buildMiddleware(
      '/proxy',
      logger,
      '/test',
      {
        target: 'http://mocked/svc/',
        pathRewrite: { '^/proxy/test/': '/other/' },
      },
      httpAuthService,
      false,
    );
    buildMiddleware(
      '/proxy',
      logger,
      '/test',
      {
        target: 'http://mocked/file.json',
        ignorePath: true,
      } as ProxyConfig,
      httpAuthService,
      false,
    );
    buildMiddleware(
      '/proxy',
      logger,
      '/test',
      {
        target: 'http://mocked/svc',
        prependPath: false,
      } as ProxyConfig,
      httpAuthService,
      false,
    );

    expect(createProxyMiddleware).toHaveBeenCalledTimes(4);
    const [
      [defaultConfig],
      [rewriteConfig],
      [ignorePathConfig],
      [noPrependPathConfig],
    ] = mockCreateProxyMiddleware.mock.calls;

    const defaultRewrite = getPathRewrite(defaultConfig);
    expect(defaultConfig.target).toBe('http://mocked/');
    expect(defaultRewrite('/proxy/test')).toBe('/svc/');
    expect(defaultRewrite('/proxy/test/')).toBe('/svc/');
    expect(defaultRewrite('/proxy/test//a//b?c=//d')).toBe('/svc/a/b?c=//d');
    expect(defaultRewrite('/proxy/test/http://example.com//a')).toBe(
      '/svc/http://example.com/a',
    );
    expect(defaultRewrite('/proxy/test/https:/example.com')).toBe(
      '/svc/https://example.com',
    );

    const customRewrite = getPathRewrite(rewriteConfig);
    expect(rewriteConfig.target).toBe('http://mocked/');
    expect(customRewrite('/proxy/test/a')).toBe('/svc/other/a');
    expect(customRewrite('/proxy/other/a')).toBe('/svc/proxy/other/a');

    const ignorePathRewrite = getPathRewrite(ignorePathConfig);
    expect(ignorePathConfig.target).toBe('http://mocked/file.json');
    expect(ignorePathRewrite('/proxy/test//a')).toBe('/a');

    const noPrependPathRewrite = getPathRewrite(noPrependPathConfig);
    expect(noPrependPathConfig.target).toBe('http://mocked/');
    expect(noPrependPathRewrite('/proxy/test/a')).toBe('/a');

    buildMiddleware(
      '/proxy',
      logger,
      '/test',
      { target: 'http://mocked/svc?path=' },
      httpAuthService,
      false,
    );
    const queryConfig = mockCreateProxyMiddleware.mock.calls[4][0];
    expect(queryConfig.target).toBe('http://mocked/');
    expect(getPathRewrite(queryConfig)('/proxy/test/a?b=c')).toBe(
      '/svc?path=/a?b=c',
    );
  });

  it('limits allowedMethods', async () => {
    buildMiddleware(
      '/proxy',
      logger,
      '/test',
      {
        target: 'http://mocked',
        allowedMethods: ['GET', 'DELETE'],
      },
      httpAuthService,
      false,
    );

    expect(createProxyMiddleware).toHaveBeenCalledTimes(1);

    const [fullConfig] = mockCreateProxyMiddleware.mock.calls[0];
    const filter = fullConfig.pathFilter as (
      pathname: string,
      req: Partial<http.IncomingMessage>,
    ) => boolean;
    expect(filter('', { method: 'GET', headers: {} })).toBe(true);
    expect(filter('', { method: 'POST', headers: {} })).toBe(false);
    expect(filter('', { method: 'PUT', headers: {} })).toBe(false);
    expect(filter('', { method: 'PATCH', headers: {} })).toBe(false);
    expect(filter('', { method: 'DELETE', headers: {} })).toBe(true);

    const pathRewrite = getPathRewrite(fullConfig);
    expect(pathRewrite('/proxy/test/some/path')).toBe('/some/path');
    expect(fullConfig.changeOrigin).toBe(true);
  });

  it('permits default headers', async () => {
    buildMiddleware(
      '/proxy',
      logger,
      '/test',
      {
        target: 'http://mocked',
      },
      httpAuthService,
      false,
    );

    expect(createProxyMiddleware).toHaveBeenCalledTimes(1);

    const filter = mockCreateProxyMiddleware.mock.calls[0][0].pathFilter as (
      pathname: string,
      req: Partial<http.IncomingMessage>,
    ) => boolean;

    const testHeaders = {
      'cache-control': 'mocked',
      'content-language': 'mocked',
      'content-length': 'mocked',
      'content-type': 'mocked',
      expires: 'mocked',
      'last-modified': 'mocked',
      pragma: 'mocked',
      host: 'mocked',
      accept: 'mocked',
      'accept-language': 'mocked',
      'user-agent': 'mocked',
      cookie: 'mocked',
    } as Partial<http.IncomingHttpHeaders>;
    const expectedHeaders = {
      ...testHeaders,
    } as Partial<http.IncomingHttpHeaders>;
    delete expectedHeaders.cookie;

    expect(testHeaders).toBeDefined();
    expect(expectedHeaders).toBeDefined();
    expect(testHeaders).not.toEqual(expectedHeaders);
    expect(filter).toBeDefined();

    filter!('', { method: 'GET', headers: testHeaders });

    expect(testHeaders).toEqual(expectedHeaders);
  });

  it('permits default and configured headers', async () => {
    buildMiddleware(
      '/proxy',
      logger,
      '/test',
      {
        target: 'http://mocked',
        headers: {
          Authorization: 'my-token',
        },
      },
      httpAuthService,
      false,
    );

    expect(createProxyMiddleware).toHaveBeenCalledTimes(1);

    const filter = mockCreateProxyMiddleware.mock.calls[0][0].pathFilter as (
      pathname: string,
      req: Partial<http.IncomingMessage>,
    ) => boolean;

    const testHeaders = {
      authorization: 'mocked',
      cookie: 'mocked',
    } as Partial<http.IncomingHttpHeaders>;
    const expectedHeaders = {
      ...testHeaders,
    } as Partial<http.IncomingHttpHeaders>;
    delete expectedHeaders.cookie;

    expect(testHeaders).toBeDefined();
    expect(expectedHeaders).toBeDefined();
    expect(testHeaders).not.toEqual(expectedHeaders);
    expect(filter).toBeDefined();

    filter!('', { method: 'GET', headers: testHeaders });

    expect(testHeaders).toEqual(expectedHeaders);
  });

  it('permits configured headers', async () => {
    buildMiddleware(
      '/proxy',
      logger,
      '/test',
      {
        target: 'http://mocked',
        allowedHeaders: ['authorization', 'cookie'],
      },
      httpAuthService,
      false,
    );

    expect(createProxyMiddleware).toHaveBeenCalledTimes(1);

    const filter = mockCreateProxyMiddleware.mock.calls[0][0].pathFilter as (
      pathname: string,
      req: Partial<http.IncomingMessage>,
    ) => boolean;

    const testHeaders = {
      authorization: 'mocked',
      cookie: 'mocked',
      'x-auth-request-user': 'mocked',
    } as Partial<http.IncomingHttpHeaders>;
    const expectedHeaders = {
      ...testHeaders,
    } as Partial<http.IncomingHttpHeaders>;
    delete expectedHeaders['x-auth-request-user'];

    expect(testHeaders).toBeDefined();
    expect(expectedHeaders).toBeDefined();
    expect(testHeaders).not.toEqual(expectedHeaders);
    expect(filter).toBeDefined();

    filter!('', { method: 'GET', headers: testHeaders });

    expect(testHeaders).toEqual(expectedHeaders);
  });

  it('responds default headers', async () => {
    buildMiddleware(
      '/proxy',
      logger,
      '/test',
      {
        target: 'http://mocked',
      },
      httpAuthService,
      false,
    );

    expect(createProxyMiddleware).toHaveBeenCalledTimes(1);

    const config = mockCreateProxyMiddleware.mock.calls[0][0];

    const testClientResponse = {
      headers: {
        'cache-control': 'value',
        'content-language': 'value',
        'content-length': 'value',
        'content-type': 'value',
        expires: 'value',
        'last-modified': 'value',
        pragma: 'value',
        'set-cookie': ['value'],
      },
      on: jest.fn(),
    } as Partial<http.IncomingMessage>;

    expect(config).toBeDefined();
    expect(config.on?.proxyRes).toBeDefined();

    config.on!.proxyRes!(
      testClientResponse as Request,
      {} as Request,
      {} as Response,
    );

    expect(Object.keys(testClientResponse.headers!)).toEqual([
      'cache-control',
      'content-language',
      'content-length',
      'content-type',
      'expires',
      'last-modified',
      'pragma',
    ]);
  });

  it('responds configured headers', async () => {
    buildMiddleware(
      '/proxy',
      logger,
      '/test',
      {
        target: 'http://mocked',
        allowedHeaders: ['set-cookie'],
      },
      httpAuthService,
      false,
    );

    expect(createProxyMiddleware).toHaveBeenCalledTimes(1);

    const config = mockCreateProxyMiddleware.mock.calls[0][0];

    const testClientResponse = {
      headers: {
        'set-cookie': [],
        'x-auth-request-user': 'asd',
      },
      on: jest.fn(),
    } as Partial<http.IncomingMessage>;

    expect(config).toBeDefined();
    expect(config.on?.proxyRes).toBeDefined();

    config.on!.proxyRes!(
      testClientResponse as Request,
      {} as Request,
      {} as Response,
    );

    expect(Object.keys(testClientResponse.headers!)).toEqual(['set-cookie']);
  });

  it('revives request body when configured', async () => {
    buildMiddleware(
      '/proxy',
      logger,
      '/test',
      {
        target: 'http://mocked',
      },
      httpAuthService,
      false,
      true,
    );

    expect(createProxyMiddleware).toHaveBeenCalledTimes(1);

    const config = mockCreateProxyMiddleware.mock.calls[0][0];

    expect(config).toBeDefined();
    callProxyReq(config);
    expect(fixRequestBody).toHaveBeenCalledTimes(1);
  });

  it('does not revive request body when not configured', async () => {
    buildMiddleware(
      '/proxy',
      logger,
      '/test',
      {
        target: 'http://mocked',
      },
      httpAuthService,
      false,
    );

    expect(createProxyMiddleware).toHaveBeenCalledTimes(1);

    const config = mockCreateProxyMiddleware.mock.calls[0][0];

    expect(config).toBeDefined();
    callProxyReq(config);
    expect(fixRequestBody).not.toHaveBeenCalled();
  });

  it('rejects malformed target URLs', async () => {
    expect(() =>
      buildMiddleware(
        '/proxy',
        logger,
        '/test',
        'backstage.io',
        httpAuthService,
        false,
      ),
    ).toThrow(/Proxy target is not a valid URL/);
    expect(() =>
      buildMiddleware(
        '/proxy',
        logger,
        '/test',
        { target: 'backstage.io' },
        httpAuthService,
        false,
      ),
    ).toThrow(/Proxy target is not a valid URL/);
  });

  it('closes SSE connections when backend closes the connection', async () => {
    buildMiddleware(
      '/proxy',
      logger,
      '/test',
      {
        target: 'http://mocked',
      },
      httpAuthService,
      false,
    );

    expect(createProxyMiddleware).toHaveBeenCalledTimes(1);

    const config = mockCreateProxyMiddleware.mock.calls[0][0];

    const testServerResponse = {
      headers: {},
      on: jest.fn((event, callback) => {
        if (event === 'close') {
          callback();
        }
        return testServerResponse;
      }),
    } as Partial<http.IncomingMessage>;

    const testClientResponse = {
      writableEnded: false,
      end: jest.fn(),
    } as Partial<Response>;

    expect(config).toBeDefined();
    expect(config.on?.proxyRes).toBeDefined();

    config.on!.proxyRes!(
      testServerResponse as Request,
      {} as Request,
      testClientResponse as Response,
    );
    expect(testServerResponse.on).toHaveBeenCalledWith(
      'close',
      expect.any(Function),
    );
    expect(testClientResponse.end).toHaveBeenCalled();
  });
});
