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

import { renderInTestApp } from '@backstage/test-utils';
import { MarkdownContent } from './MarkdownContent';
import { render, screen } from '@testing-library/react';

let mockRendererLoaded = false;
jest.mock('./MarkdownRenderer', () => {
  mockRendererLoaded = true;
  return jest.requireActual('./MarkdownRenderer');
});

describe('<MarkdownContent />', () => {
  // Must run first, before any other test has rendered MarkdownContent.
  it('loads the renderer on first render rather than on import', async () => {
    expect(mockRendererLoaded).toBe(false);

    const { container } = render(
      <MarkdownContent content="Some **bold** text" />,
    );
    expect(container).toBeEmptyDOMElement();

    expect(
      await screen.findByText('bold', { selector: 'strong' }),
    ).toBeInTheDocument();
    expect(mockRendererLoaded).toBe(true);
  });

  it('render MarkdownContent component', async () => {
    await renderInTestApp(
      <MarkdownContent content={'# H1\n' + '## H2\n' + '### H3'} />,
    );
    expect(screen.getByText('H1', { selector: 'h1' })).toBeInTheDocument();
    expect(screen.getByText('H2', { selector: 'h2' })).toBeInTheDocument();
    expect(screen.getByText('H3', { selector: 'h3' })).toBeInTheDocument();
  });

  it('render MarkdownContent component with GitHub flavored Markdown dialect', async () => {
    await renderInTestApp(<MarkdownContent content="https://example.com" />);
    expect(
      screen.getByText('https://example.com', { selector: 'a' }),
    ).toBeInTheDocument();
  });

  it('Render MarkdownContent component with common mark dialect', async () => {
    await renderInTestApp(
      <MarkdownContent content="https://example.com" dialect="common-mark" />,
    );
    expect(
      screen.getByText('https://example.com', { selector: 'p' }),
    ).toBeInTheDocument();
  });

  it('Render MarkdownContent component without custom class', async () => {
    await renderInTestApp(
      <MarkdownContent content="https://example.com" dialect="common-mark" />,
    );
    const content = screen.getByText('https://example.com', { selector: 'p' });

    expect(
      Array.from(content.parentElement?.classList?.values() ?? []).map(cls =>
        cls.replace(/-\d+$/, ''),
      ),
    ).toEqual(['BackstageMarkdownContent-markdown']);
  });

  it('Render MarkdownContent component with custom class', async () => {
    await renderInTestApp(
      <MarkdownContent
        content="https://example.com"
        dialect="common-mark"
        className="custom-class"
      />,
    );
    const content = screen.getByText('https://example.com', { selector: 'p' });

    expect(
      Array.from(content.parentElement?.classList?.values() ?? []).map(cls =>
        cls.replace(/-\d+$/, ''),
      ),
    ).toEqual(['BackstageMarkdownContent-markdown', 'custom-class']);
  });

  it('render MarkdownContent component with CodeSnippet for code blocks', async () => {
    await renderInTestApp(
      <MarkdownContent content={'```typescript\njest(test: string);\n```'} />,
    );
    const fp1 = await screen.findByText('jest(test:', { selector: 'span' });
    expect(fp1).toBeInTheDocument();
    const fp2 = screen.getByText('string', { selector: 'span' });
    expect(fp2).toBeInTheDocument();
    expect(screen.getByText(');', { selector: 'span' })).toBeInTheDocument();
  });

  it('render MarkdownContent component with transformed link', async () => {
    await renderInTestApp(
      <MarkdownContent
        content="[Title](https://backstage.io/link)"
        transformLinkUri={href => {
          return `${href}-modified`;
        }}
      />,
    );
    const fp1 = screen.getByText('Title', {
      selector: 'a',
    });
    expect(fp1).toBeInTheDocument();
    expect(fp1.getAttribute('href')).toEqual(
      'https://backstage.io/link-modified',
    );
  });

  it('render MarkdownContent component with transformed image', async () => {
    await renderInTestApp(
      <MarkdownContent
        content="![Image](https://backstage.io/blog/assets/6/header.png)"
        transformImageUri={() => {
          return `https://example.com/blog/assets/6/header.png`;
        }}
      />,
    );
    const fp1 = screen.getByAltText('Image');
    expect(fp1).toBeInTheDocument();
    expect(fp1.getAttribute('src')).toEqual(
      'https://example.com/blog/assets/6/header.png',
    );
  });

  it('render MarkdownContent component with link target set to _blank', async () => {
    await renderInTestApp(
      <MarkdownContent
        content="Take a look at the [README](https://github.com/backstage/backstage/blob/master/README.md) file."
        linkTarget="_blank"
      />,
    );
    const readme = screen.getByText('README', {
      selector: 'a',
    });
    expect(readme).toBeInTheDocument();
    expect(readme.getAttribute('href')).toEqual(
      'https://github.com/backstage/backstage/blob/master/README.md',
    );
    expect(readme.getAttribute('target')).toEqual('_blank');
  });

  it('render MarkdownContent component with headings given proper ids', async () => {
    await renderInTestApp(
      <MarkdownContent
        content={
          '# Lorem ipsum\n' +
          '## bing bong\n' +
          '### The FitnessGram Pacer Test is a multistage aerobic capacity test'
        }
      />,
    );

    expect(screen.getByText('Lorem ipsum').getAttribute('id')).toEqual(
      'lorem-ipsum',
    );
    expect(screen.getByText('bing bong').getAttribute('id')).toEqual(
      'bing-bong',
    );
    expect(
      screen
        .getByText(
          'The FitnessGram Pacer Test is a multistage aerobic capacity test',
        )
        .getAttribute('id'),
    ).toEqual(
      'the-fitnessgram-pacer-test-is-a-multistage-aerobic-capacity-test',
    );
  });

  it('render MarkdownContent component with br tags for new lines in GFM dialect', async () => {
    await renderInTestApp(
      <MarkdownContent
        content="<p>Line 1</p><br /><p>Line 2</p><br><p>Line 3</p><br />"
        dialect="gfm"
      />,
    );

    const line1 = screen.getByText(/Line 1/);
    const line2 = screen.getByText(/Line 2/);
    const line3 = screen.getByText(/Line 3/);

    expect(line1.nextSibling?.nodeName).toBe('BR');
    expect(line2.previousSibling?.nodeName).toBe('BR');
    expect(line2.nextSibling?.nodeName).toBe('BR');
    expect(line3.previousSibling?.nodeName).toBe('BR');
  });

  it('render MarkdownContent component without allowing inline styles in GFM dialect', async () => {
    await renderInTestApp(
      <MarkdownContent
        content='<div style="color: blue; border: 1px solid black; padding: 10px;">This is a custom HTML block with inline styles.</div>'
        dialect="gfm"
      />,
    );

    const divElement = screen.getByText(
      'This is a custom HTML block with inline styles.',
    );
    expect(divElement).toBeInTheDocument();
    expect(divElement).not.toHaveStyle('color: blue');
    expect(divElement).not.toHaveStyle('border: 1px solid black');
    expect(divElement).not.toHaveStyle('padding: 10px');
  });

  it('render MarkdownContent component without disallowed elements in GFM dialect', async () => {
    const { container } = await renderInTestApp(
      <MarkdownContent
        content='<script>alert("XSS Attack!");</script><style>body { background-color: red; }</style><p>Safe Content</p>'
        dialect="gfm"
      />,
    );

    expect(screen.getByText('Safe Content')).toBeInTheDocument();
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('style')).toBeNull();
  });

  it('removes dangerous URLs, even when a custom transform returns them', async () => {
    // eslint-disable-next-line no-script-url
    const dangerousUrl = 'javascript:alert(1)';
    const { container } = await renderInTestApp(
      <>
        <MarkdownContent content="[plain](javascript:alert(1))" />
        <MarkdownContent
          content="[transformed](https://backstage.io) ![image](https://backstage.io/a.png)"
          transformLinkUri={() => dangerousUrl}
          transformImageUri={() => dangerousUrl}
        />
        <MarkdownContent
          content='<a href="javascript:alert(1)">raw</a>'
          dialect="gfm"
        />
      </>,
    );

    for (const text of ['plain', 'transformed', 'raw']) {
      const link = await screen.findByText(text);
      expect(link.getAttribute('href') ?? '').not.toMatch(/javascript/i);
    }
    expect(screen.getByAltText('image').getAttribute('src') ?? '').not.toMatch(
      /javascript/i,
    );
    expect(container.innerHTML).not.toMatch(/javascript:/i);
  });

  it('render MarkdownContent component with a link target function', async () => {
    const linkTarget = jest.fn((href: string) =>
      new URL(href, 'http://localhost').hostname === 'example.com'
        ? '_blank'
        : undefined,
    );
    await renderInTestApp(
      <MarkdownContent
        content='[external](https://example.com "Example") [internal](/catalog)'
        linkTarget={linkTarget}
      />,
    );

    expect(
      (await screen.findByText('external', { selector: 'a' })).getAttribute(
        'target',
      ),
    ).toBe('_blank');
    expect(
      screen.getByText('internal', { selector: 'a' }).getAttribute('target'),
    ).toBeNull();
    expect(linkTarget).toHaveBeenCalledWith(
      'https://example.com',
      [expect.objectContaining({ type: 'text', value: 'external' })],
      'Example',
    );
  });

  it('keeps link targets, captions and inline code in GFM', async () => {
    const { container } = await renderInTestApp(
      <MarkdownContent
        content={
          '<a href="https://example.com" target="_self">same tab</a>\n\n' +
          '<a href="//example.com" target="docs" rel="noopener opener">named</a>\n\n' +
          'Run <code class="language-bash">yarn test</code> first.\n\n' +
          '<table><caption>Owners</caption><tr><td>team-a</td></tr></table>'
        }
        dialect="gfm"
      />,
    );

    expect(
      (await screen.findByText('same tab', { selector: 'a' })).getAttribute(
        'target',
      ),
    ).toBe('_self');
    expect(
      screen.getByText('named', { selector: 'a' }).getAttribute('rel'),
    ).toBe('noopener');
    expect(screen.getByText('yarn test').tagName).toBe('CODE');
    expect(screen.getByText('yarn test').closest('p')).not.toBeNull();
    expect(container.querySelector('caption')).toHaveTextContent('Owners');
  });

  it('keeps phone links in common mark', async () => {
    await renderInTestApp(
      <MarkdownContent
        content="[Call support](tel:+15551234567)"
        dialect="common-mark"
      />,
    );
    expect(
      (await screen.findByText('Call support', { selector: 'a' })).getAttribute(
        'href',
      ),
    ).toBe('tel:+15551234567');
  });
});
