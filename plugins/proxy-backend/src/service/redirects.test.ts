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

import { mockServices, startTestBackend } from '@backstage/backend-test-utils';
import {
  Agent,
  ClientRequest,
  createServer,
  IncomingHttpHeaders,
  IncomingMessage,
  request,
  RequestListener,
  Server,
} from 'node:http';
import { createServer as createTlsServer } from 'node:https';
import { AddressInfo } from 'node:net';
import { Readable } from 'node:stream';
import { text } from 'node:stream/consumers';
import type { ProxyConfig } from '@backstage/plugin-proxy-node/alpha';
import express from 'express';
import { buildMiddleware } from './router';

describe('followRedirects', () => {
  const servers = new Array<Server>();
  const requests = new Array<{ line: string; headers: IncomingHttpHeaders }>();

  const listen = async (listener: RequestListener) => {
    const server = createServer(listener);
    servers.push(server);
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    return `127.0.0.1:${(server.address() as AddressInfo).port}`;
  };

  // Responds with the redirects, and with "done" for other paths
  const listenWithRedirects = (
    name: string,
    redirects: Record<string, [status: number, location: string]>,
  ) =>
    listen(async (req, res) => {
      const body = await text(req);
      requests.push({
        line: `${req.method} ${name}${req.url} ${body}`.trim(),
        headers: req.headers,
      });
      const [status, location] = redirects[req.url!] ?? [200];
      res.writeHead(status, location ? { location } : {}).end('done');
    });

  afterEach(async () => {
    requests.length = 0;
    await Promise.all(
      servers.splice(0).map(server => {
        server.closeAllConnections();
        return new Promise(resolve => server.close(resolve));
      }),
    );
  });

  it('follows redirects without sending credentials to other hosts', async () => {
    const redirects: Record<string, [number, string]> = {};
    const target = await listenWithRedirects('target', redirects);
    const other = await listenWithRedirects('other', {
      '/first': [302, '/second'],
      '/back': [302, `http://${target}/svc/done`],
    });
    Object.assign(redirects, {
      '/svc/a/other': [302, `http://${other}/first`],
      '/svc/a/back': [302, `http://${other}/back`],
      '/svc/a/relative': [302, 'next'],
      '/svc/a/parent': [302, '../next?a=b'],
      '/svc/a/query': [302, '?page=2'],
      '/svc/a/301': [301, '/svc/done'],
      '/svc/a/302': [302, '/svc/done'],
      '/svc/a/303': [303, '/svc/done'],
      '/svc/a/307': [307, '/svc/done'],
      '/svc/a/302-307': [302, '/svc/a/307'],
    });
    for (let i = 0; i < 7; i++) {
      redirects[`/svc/many/${i}`] = [302, `${i + 1}`];
    }

    const credentials = {
      authorization: 'Bearer secret',
      cookie: 'a=b',
      'proxy-authorization': 'Basic secret',
    };
    const backend = await startTestBackend({
      features: [
        import('..'),
        mockServices.rootConfig.factory({
          data: {
            proxy: {
              endpoints: {
                '/test': {
                  target: `http://${target}/svc`,
                  credentials: 'dangerously-allow-unauthenticated',
                  followRedirects: true,
                  headers: {
                    Host: target,
                    Authorization: credentials.authorization,
                    Cookie: credentials.cookie,
                    'Proxy-Authorization': credentials['proxy-authorization'],
                    'X-Custom': 'custom',
                  },
                },
              },
            },
          },
        }),
      ],
    });

    const send = async (method: string, path: string) => {
      requests.length = 0;
      const body = ['GET', 'HEAD'].includes(method) ? '' : 'body';
      const status = await new Promise((resolve, reject) => {
        const req = request(
          {
            // The global agent can be shared with other test files
            agent: false,
            host: 'localhost',
            port: backend.server.port(),
            path: `/api/proxy/test${path}`,
            method,
            headers: {
              'content-type': 'text/plain',
              'content-language': 'en',
              ...(body && { 'content-length': body.length }),
            },
          },
          res => {
            res.resume();
            res.on('end', () => resolve(res.statusCode));
          },
        );
        req.on('error', reject);
        req.end(body);
      });
      expect([method, path, status]).toEqual([method, path, 200]);
      return requests.map(r => r.line);
    };

    try {
      await expect(send('GET', '/a/other')).resolves.toEqual([
        'GET target/svc/a/other',
        'GET other/first',
        'GET other/second',
      ]);
      expect(requests[0].headers).toMatchObject(credentials);
      for (const { headers } of requests.slice(1)) {
        expect(headers).toMatchObject({ host: other, 'x-custom': 'custom' });
        for (const name of Object.keys(credentials)) {
          expect(headers).not.toHaveProperty(name);
        }
      }

      await expect(send('GET', '/a/back')).resolves.toHaveLength(3);
      expect(requests[2].headers).not.toHaveProperty('authorization');

      await expect(send('GET', '/a/relative')).resolves.toEqual([
        'GET target/svc/a/relative',
        'GET target/svc/a/next',
      ]);
      expect(requests[1].headers).toMatchObject(credentials);
      await expect(send('GET', '/a/parent')).resolves.toEqual([
        'GET target/svc/a/parent',
        'GET target/svc/next?a=b',
      ]);
      await expect(send('GET', '/a/query')).resolves.toEqual([
        'GET target/svc/a/query',
        'GET target/svc/a/query?page=2',
      ]);

      for (const [method, path, followed] of [
        ['POST', '/a/301', 'GET target/svc/done'],
        ['POST', '/a/302', 'GET target/svc/done'],
        ['POST', '/a/307', 'POST target/svc/done body'],
        ['PUT', '/a/301', 'PUT target/svc/done body'],
        ['PUT', '/a/302', 'PUT target/svc/done body'],
        ['PUT', '/a/303', 'GET target/svc/done'],
        ['DELETE', '/a/302', 'DELETE target/svc/done body'],
        ['HEAD', '/a/303', 'HEAD target/svc/done'],
        ['POST', '/a/302-307', 'GET target/svc/done'],
      ]) {
        const lines = await send(method, path);
        expect([method, path, lines.at(-1)]).toEqual([method, path, followed]);
        expect(requests.at(-1)!.headers['content-language']).toBe(
          method !== 'GET' && followed.startsWith('GET') ? undefined : 'en',
        );
      }

      await expect(send('GET', '/many/0')).resolves.toHaveLength(8);
    } finally {
      await backend.stop();
    }
  });

  it('supports IPv6 targets, endless redirects and consumed request bodies', async () => {
    const ipv6Server = createServer((req, res) => {
      if (req.url === '/redirect') {
        res.writeHead(302, { location: '/next' });
      }
      res.end('done');
    });
    servers.push(ipv6Server);
    await new Promise<void>(resolve => ipv6Server.listen(0, '::1', resolve));
    const { port } = ipv6Server.address() as AddressInfo;
    const serverNames = new Array<string>();
    const tlsServer = createTlsServer({
      SNICallback: (name, callback) => {
        serverNames.push(name);
        callback(new Error('No certificate'));
      },
    });
    servers.push(tlsServer);
    await new Promise<void>(resolve => tlsServer.listen(0, resolve));
    const { port: tlsPort } = tlsServer.address() as AddressInfo;
    const ftpLocation = 'ftp://127.0.0.1/a';
    const target = await listenWithRedirects('target', {
      '/tls': [302, `https://localhost:${tlsPort}/a`],
      '/loop': [301, '/loop'],
      '/302': [302, '/a'],
      '/307': [307, '/a'],
      '/ftp': [302, ftpLocation],
    });

    const app = express();
    app.use(['/ipv4/302', '/ipv4/307'], express.json());
    app.use((req, _res, next) => {
      if (req.readableEnded) {
        next();
      } else {
        req.on('end', next).resume();
      }
    });
    for (const [route, url] of [
      ['/ipv6', `http://[::1]:${port}`],
      ['/ipv4', `http://${target}`],
    ]) {
      const middleware = buildMiddleware(
        '',
        mockServices.logger.mock(),
        route,
        {
          target: url,
          followRedirects: true,
          headers: { Host: 'configured.example' },
          allowedHeaders: ['location'],
        },
        mockServices.httpAuth(),
        true,
        true,
      );
      app.use(route, middleware);
    }
    const baseUrl = `http://${await listen(app)}`;

    const ipv6 = await fetch(`${baseUrl}/ipv6/a`);
    await expect(ipv6.text()).resolves.toBe('done');

    // IPv6 addresses only work for the target, so the client gets the redirect
    const ipv6Redirect = await fetch(`${baseUrl}/ipv6/redirect`, {
      redirect: 'manual',
    });
    expect(ipv6Redirect.status).toBe(302);
    expect(ipv6Redirect.headers.get('location')).toBe('/next');

    const post = await fetch(`${baseUrl}/ipv4/a`, {
      method: 'POST',
      headers: { 'content-type': 'text/plain' },
    });
    await expect(post.text()).resolves.toBe('done');

    // A parsed body is sent again unless the method changes to GET
    for (const [path, followed] of [
      ['/307', 'POST target/a {"a":1}'],
      ['/302', 'GET target/a'],
    ]) {
      requests.length = 0;
      await fetch(`${baseUrl}/ipv4${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{"a":1}',
      });
      expect(requests.map(({ line }) => line)).toEqual([
        `POST target${path} {"a":1}`,
        followed,
      ]);
    }

    requests.length = 0;
    const loop = await fetch(`${baseUrl}/ipv4/loop`, { redirect: 'manual' });
    expect(loop.status).toBe(301);
    expect(requests).toHaveLength(22);

    requests.length = 0;
    const ftp = await fetch(`${baseUrl}/ipv4/ftp`, { redirect: 'manual' });
    expect(ftp.status).toBe(302);
    expect(ftp.headers.get('location')).toBe(ftpLocation);
    expect(requests).toHaveLength(1);

    // A configured host is not used for the TLS connection to other hosts
    await fetch(`${baseUrl}/ipv4/tls`);
    expect(serverNames).toEqual(['localhost']);
  });

  it('works with agents that use a forward proxy', async () => {
    const forwardProxy = await listenWithRedirects('', {
      'http://target.example:8080/a': [302, '/b'],
      'http://target.example:8080/b': [302, 'http://other.example:8080/c'],
    });
    // Changes requests in the same way as global-agent
    const agent: any = new Agent();
    const addRequest = agent.addRequest;
    agent.addRequest = (req: ClientRequest, options: any) => {
      req.path = `http://${options.host}:${options.port}${req.path}`;
      req.setHeader('proxy-authorization', 'Basic forward-proxy');
      const [host, port] = forwardProxy.split(':');
      addRequest.call(agent, req, { ...options, host, port });
    };
    const middleware = buildMiddleware(
      '',
      mockServices.logger.mock(),
      '/test',
      {
        target: 'http://target.example:8080',
        followRedirects: true,
        agent,
        headers: { Authorization: 'Bearer secret' },
      } as ProxyConfig,
      mockServices.httpAuth(),
      false,
    );
    const proxy = await listen(express().use('/test', middleware));

    const response = await fetch(`http://${proxy}/test/a`);
    await expect(response.text()).resolves.toBe('done');
    expect(
      requests.map(({ line, headers }) => [
        line,
        headers.authorization,
        headers['proxy-authorization'],
      ]),
    ).toEqual([
      [
        'GET http://target.example:8080/a',
        'Bearer secret',
        'Basic forward-proxy',
      ],
      [
        'GET http://target.example:8080/b',
        'Bearer secret',
        'Basic forward-proxy',
      ],
      ['GET http://other.example:8080/c', undefined, 'Basic forward-proxy'],
    ]);
  });

  it('sends the whole body when the target redirects before reading it', async () => {
    const received = new Array<number>();
    let closeConnection = () => {};
    const target = await listen(async (req, res) => {
      if (req.url === '/early') {
        closeConnection = () => req.socket.destroy();
        res.writeHead(307, { location: '/late' }).flushHeaders();
        return;
      }
      if (req.url === '/skipped') {
        closeConnection = () => req.socket.destroy();
        res.writeHead(307, { location: 'ftp://127.0.0.1/a' }).write('a');
        return;
      }
      if (req.url === '/reset') {
        res.writeHead(307, { location: '/slow', 'content-length': '100' });
        res.write('a', () =>
          setTimeout(() => req.socket.resetAndDestroy(), 50),
        );
        return;
      }
      if (req.url === '/slow') {
        setTimeout(() => res.end('done'), 300);
        return;
      }
      // Fails if the proxy stops sending the body
      received.push((await text(req).catch(() => '')).length);
      res.end('done');
    });
    const middleware = buildMiddleware(
      '',
      mockServices.logger.mock(),
      '/test',
      { target: `http://${target}`, followRedirects: true },
      mockServices.httpAuth(),
      false,
    );
    const proxy = await listen(express().use('/test', middleware));

    const send = async (length: number, path: string, headers = {}) => {
      const response = await new Promise<IncomingMessage>((resolve, reject) => {
        const req = request(`http://${proxy}/test${path}`, {
          method: 'POST',
          headers: { 'content-type': 'text/plain', ...headers },
        });
        req.on('response', resolve).on('error', reject);
        Readable.from(
          (async function* chunks() {
            for (let i = 0; i < 20; i++) {
              yield 'a'.repeat(length / 20);
              if (i === 10) {
                // The target closes the connection after the redirect, and
                // before the rest of the body is sent
                await new Promise(resolveWait => setTimeout(resolveWait, 100));
                closeConnection();
                await new Promise(resolveWait => setTimeout(resolveWait, 100));
              }
            }
          })(),
        ).pipe(req);
      });
      return [response.statusCode, await text(response)];
    };

    const size = 2_000_000;
    const contentLength = { 'content-length': String(size) };
    await expect(send(size, '/early', contentLength)).resolves.toEqual([
      200,
      'done',
    ]);
    await expect(send(size, '/early')).resolves.toEqual([200, 'done']);
    expect(received).toEqual([size, size]);

    // The connection can also break after the redirect has been followed
    const reset = await fetch(`http://${proxy}/test/reset`);
    expect(reset.status).toBe(200);
    await expect(reset.text()).resolves.toBe('done');

    // The client must get an answer if the connection breaks during a redirect
    // that isn't followed
    await expect(send(size, '/skipped')).rejects.toThrow();

    // Bodies above 10 MB aren't kept in memory
    const [status] = await send(20_000_000, '/late');
    expect(status).toBe(500);
  });
});

describe('autoRewrite', () => {
  it('only rewrites valid absolute locations', async () => {
    const absolute = 'http://[::1]:PORT/next';
    const cases = [
      ['/auto', 'localhost:1234', absolute, 'http://localhost:1234/next'],
      ['/auto', 'localhost', absolute, 'http://localhost/next'],
      ['/auto', 'localhost', 'http://a.com/next', 'http://a.com/next'],
      ['/auto', 'localhost', '/next', '/next'],
      ['/auto', 'localhost', 'http://', 'http://'],
      ['/host', 'localhost:1234', absolute, 'https://example.com/next'],
    ];
    const target = createServer((req, res) => {
      const { port } = target.address() as AddressInfo;
      const location = cases[Number(req.url!.slice(1))][2];
      res.writeHead(302, { location: location.replace('PORT', String(port)) });
      res.end();
    });
    await new Promise<void>(resolve => target.listen(0, '::1', resolve));
    const { port } = target.address() as AddressInfo;
    const app = express();
    for (const [route, options] of Object.entries({
      '/auto': { autoRewrite: true },
      '/host': { hostRewrite: 'example.com', protocolRewrite: 'https' },
    })) {
      const middleware = buildMiddleware(
        '',
        mockServices.logger.mock(),
        route,
        {
          target: `http://[::1]:${port}`,
          allowedHeaders: ['location'],
          ...options,
        },
        mockServices.httpAuth(),
        false,
      );
      app.use(route, middleware);
    }
    const proxy = createServer(app);
    await new Promise<void>(resolve => proxy.listen(0, '127.0.0.1', resolve));

    try {
      for (const [index, [route, host, , expected]] of cases.entries()) {
        const response = await new Promise<IncomingMessage>(
          (resolve, reject) => {
            request({
              host: '127.0.0.1',
              port: (proxy.address() as AddressInfo).port,
              path: `${route}/${index}`,
              headers: { host },
            })
              .on('response', resolve)
              .on('error', reject)
              .end();
          },
        );
        response.resume();
        expect(response.statusCode).toBe(302);
        expect(response.headers.location).toBe(expected);
      }
    } finally {
      for (const server of [proxy, target]) {
        server.closeAllConnections();
        await new Promise(resolve => server.close(resolve));
      }
    }
  });
});
