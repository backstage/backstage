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

import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { runInNewContext } from 'node:vm';
import fs from 'fs-extra';
import { rspack, RspackOptions } from '@rspack/core';
import webpack from 'webpack';
import { transforms } from './transforms';

// Where the bundle is served from, as for a module federation remote, whose
// public path is `auto`, loaded into a page of a host app on another origin
const publicPath = 'https://remote.example/plugin/';
const pageUrl = 'https://host.example/catalog/some-page';

async function build(
  root: string,
  files: Record<string, string>,
  isDev: boolean,
  webpackImpl?: typeof webpack,
) {
  await Promise.all(
    Object.entries(files).map(([file, content]) =>
      fs.outputFile(join(root, file), content),
    ),
  );

  const { loaders, plugins } = transforms({ isDev, webpack: webpackImpl });
  const config: RspackOptions = {
    mode: isDev ? 'development' : 'production',
    context: root,
    entry: './entry.js',
    output: {
      path: join(root, 'dist'),
      filename: 'main.js',
      publicPath: 'auto',
    },
    module: { rules: loaders },
    plugins,
    devtool: false,
    performance: { hints: false },
  };
  const compiler = webpackImpl
    ? webpackImpl(config as webpack.Configuration)
    : rspack(config);
  await new Promise<void>((resolve, reject) => {
    compiler.run((error, stats) => {
      compiler.close(closeError => {
        if (error || closeError) {
          reject(error ?? closeError);
        } else if (stats?.hasErrors() || stats?.hasWarnings()) {
          reject(
            new Error(
              stats.toString({ all: false, errors: true, warnings: true }),
            ),
          );
        } else {
          resolve();
        }
      });
    });
  });
}

async function bundleCss(isDev: boolean, webpackImpl?: typeof webpack) {
  const root = await fs.mkdtemp(join(tmpdir(), 'backstage-css-'));
  try {
    await build(
      root,
      {
        'entry.js': `import styles from './styles.module.css';
import './global.css';
globalThis.styles = styles;`,
        // The composed class has to come first, so that this one overrides it
        'styles.module.css': `.foo-bar { composes: base from './base.module.css'; color: red; }
.baz_qux { background: url(./image.png); }
.camelCase { --size: 1px; }`,
        'base.module.css': '.base { color: tan; }',
        'global.css': '.global-class { color: green; }',
        'image.png': 'not really a PNG',
      },
      isDev,
      webpackImpl,
    );

    // Stylesheets, with the URL that relative URLs in them resolve against
    const stylesheets = new Array<{
      css: string;
      baseUrl: string;
      injected: boolean;
    }>();
    const output = await readdir(join(root, 'dist'), { recursive: true });
    for (const file of output.filter(f => f.endsWith('.css'))) {
      stylesheets.push({
        css: await fs.readFile(join(root, 'dist', file), 'utf8'),
        baseUrl: new URL(file, publicPath).href,
        injected: false,
      });
    }

    // Run the bundle with just enough of a document for injected styles,
    // which resolve relative URLs against the page
    const element = () => ({
      textContent: '',
      setAttribute() {},
      appendChild(node: { textContent: string }) {
        this.textContent += node.textContent;
      },
    });
    const injected = new Array<{ textContent: string }>();
    const addStyle = (style: { textContent: string }) => injected.push(style);
    const sandbox: {
      styles?: Record<string, string>;
      URL: typeof URL;
      document: object;
    } = {
      URL,
      document: {
        baseURI: pageUrl,
        currentScript: { tagName: 'SCRIPT', src: `${publicPath}main.js` },
        head: {
          appendChild: addStyle,
          insertBefore: addStyle,
          querySelector: () => null,
        },
        querySelector: () => null,
        getElementsByTagName: () => [],
        createElement: element,
        createTextNode: (textContent: string) => ({ textContent }),
      },
    };
    runInNewContext(
      await fs.readFile(join(root, 'dist/main.js'), 'utf8'),
      sandbox,
    );
    for (const style of injected) {
      stylesheets.push({
        css: style.textContent,
        baseUrl: pageUrl,
        injected: true,
      });
    }
    return { styles: sandbox.styles, stylesheets };
  } finally {
    await fs.remove(root);
  }
}

describe.each([
  ['rspack', undefined],
  ['webpack', webpack],
] as const)('transforms (%s)', (_name, webpackImpl) => {
  it.each([false, true])(
    'bundles CSS like the CSS loaders (isDev=%s)',
    async isDev => {
      const { styles, stylesheets } = await bundleCss(isDev, webpackImpl);
      const css = stylesheets.map(s => s.css).join('\n');

      // A plain object with the class names as written, in source order
      expect(styles).toEqual({
        'foo-bar': expect.any(String),
        baz_qux: expect.any(String),
        camelCase: expect.any(String),
      });
      expect(Object.keys(styles ?? {})).toEqual([
        'foo-bar',
        'baz_qux',
        'camelCase',
      ]);
      // `composes` gives more than one name
      for (const name of Object.values(styles ?? {}).flatMap(n =>
        n.split(' '),
      )) {
        expect(css).toContain(`.${name}`);
      }
      expect(css).toContain('.global-class');
      expect([...css.matchAll(/color:\s*(\w+)/g)].map(m => m[1])).toEqual([
        'tan',
        'red',
        'green',
      ]);
      expect(css).toContain('--size');

      // Injected from JavaScript in development, separate files in production
      expect(stylesheets.length).toBeGreaterThan(0);
      expect(stylesheets.every(s => s.injected === isDev)).toBe(true);

      // Assets load from the public path, also from injected styles
      const images = stylesheets.flatMap(({ css: content, baseUrl }) =>
        [...content.matchAll(/url\(["']?([^"')]+)["']?\)/g)].map(
          ([, url]) => new URL(url, baseUrl).href,
        ),
      );
      expect(images).toEqual([
        expect.stringMatching(
          /^https:\/\/remote\.example\/plugin\/static\/image\.[0-9a-f]+\.png$/,
        ),
      ]);
    },
    30_000,
  );

  it.each([false, true])(
    'keeps external @import rules in lazy-loaded CSS (isDev=%s)',
    async isDev => {
      const root = await fs.mkdtemp(join(tmpdir(), 'backstage-css-'));
      try {
        await build(
          root,
          {
            'entry.js': `import('./lazy.js');`,
            'lazy.js': `import './lazy.css';`,
            'lazy.css': `@import url("https://fonts.example/font.css");
.lazy-class { color: blue; }`,
          },
          isDev,
          webpackImpl,
        );

        // Development builds inject styles from JavaScript and don't load
        // stylesheet files
        const extension = isDev ? '.js' : '.css';
        const dist = join(root, 'dist');
        const output = await readdir(dist, { recursive: true });
        const bundle = await Promise.all(
          output
            .filter(file => file.endsWith(extension))
            .map(file => fs.readFile(join(dist, file), 'utf8')),
        );
        expect(bundle.join('\n')).toContain('https://fonts.example/font.css');
      } finally {
        await fs.remove(root);
      }
    },
    30_000,
  );

  // One broken file would otherwise change the styles of the files after it
  it.each([false, true])(
    'fails the build for CSS with syntax errors (isDev=%s)',
    async isDev => {
      const root = await fs.mkdtemp(join(tmpdir(), 'backstage-css-'));
      try {
        const files = {
          'entry.js': `import './broken.css';\nimport './other.css';`,
          'other.css': '.other { color: green; }',
        };
        await expect(
          build(
            root,
            { ...files, 'broken.css': '@media print { .a { color: red; }' },
            isDev,
            webpackImpl,
          ),
        ).rejects.toThrow('Unclosed block');
        await expect(
          build(
            root,
            { ...files, 'broken.css': '.a { color: red; }}' },
            isDev,
            webpackImpl,
          ),
        ).rejects.toThrow('Unexpected }');
      } finally {
        await fs.remove(root);
      }
    },
    30_000,
  );
});
