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

import ReactMarkdown, {
  defaultUrlTransform,
  type Components,
  type ExtraProps,
  type Options,
  type UrlTransform,
} from 'react-markdown';
import gfm from 'remark-gfm';
import {
  Children,
  createContext,
  createElement,
  useContext,
  useMemo,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from 'react';
import { CodeSnippet } from '../CodeSnippet';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import { Link } from '../Link';
import type { Props as MarkdownContentProps } from './MarkdownContent';

const flatten = (text: string, child: any): string => {
  if (!child) return text;

  return typeof child === 'string'
    ? text + child
    : Children.toArray(child.props.children).reduce(flatten, text);
};

const createHeadingRenderer =
  (level: number) =>
  ({ children }: { children?: ReactNode }) => {
    const childrenArray = Children.toArray(children);
    const text = childrenArray.reduce(flatten, '');
    const slug = text.toLowerCase().replace(/\W/g, '-');
    return createElement(`h${level}`, { id: slug }, children);
  };

const components: Components = {
  // Fenced code blocks carry a language class, inline code does not
  code: ({ node, className, children, ...props }) => {
    const text = String(children).replace(/\n+$/, '');
    const match = /language-(\w+)/.exec(className || '');
    return match ? (
      <CodeSnippet language={match[1]} text={text} />
    ) : (
      <code className={className} {...props}>
        {children}
      </code>
    );
  },
  h1: createHeadingRenderer(1),
  h2: createHeadingRenderer(2),
  h3: createHeadingRenderer(3),
  h4: createHeadingRenderer(4),
  h5: createHeadingRenderer(5),
  h6: createHeadingRenderer(6),
  a: MarkdownLink,
};

// Passed through context rather than closed over, so that the link component
// keeps a stable identity and links are not remounted on every render
const LinkTargetContext =
  createContext<MarkdownContentProps['linkTarget']>(undefined);

function MarkdownLink({
  node,
  href,
  children,
  title,
  target,
  rel,
}: ComponentPropsWithoutRef<'a'> & ExtraProps) {
  const linkTarget = useContext(LinkTargetContext);
  if (!href) {
    return <>{children}</>;
  }
  const resolvedTarget =
    typeof linkTarget === 'function'
      ? linkTarget(href, node?.children ?? [], title ?? null)
      : linkTarget ?? target;
  return (
    <Link
      to={href}
      title={title}
      {...(resolvedTarget ? { target: resolvedTarget } : {})}
      {...(rel ? { rel } : {})}
    >
      {children}
    </Link>
  );
}

function createUrlTransform(
  transformLinkUri: MarkdownContentProps['transformLinkUri'],
  transformImageUri: MarkdownContentProps['transformImageUri'],
): UrlTransform {
  return (url, key, node) => {
    let result = url;
    if (key === 'href' && node.tagName === 'a' && transformLinkUri) {
      result = transformLinkUri(url);
    } else if (key === 'src' && node.tagName === 'img' && transformImageUri) {
      result = transformImageUri(url);
    }
    // Always apply the default transform last, so that a custom transform
    // can never produce a dangerous URL such as `javascript:`
    return defaultUrlTransform(result);
  };
}

const gfmRehypePlugins: Options['rehypePlugins'] = [
  [
    rehypeRaw,
    {
      tagfilter: true,
    },
  ],
  [
    rehypeSanitize,
    {
      ...defaultSchema,
      attributes: {
        ...defaultSchema.attributes,
        code: [
          ...(defaultSchema.attributes?.code ?? []),
          // for syntax highlighting classes in code blocks
          // breaks the codesnippet component override above if omitted
          ['className'],
        ],
      },
    },
  ],
];

/**
 * The markdown renderer behind {@link MarkdownContent}. It lives in its own
 * module so that react-markdown and its remark and rehype plugins load on
 * first use instead of with the app.
 */
export default function MarkdownRenderer(
  props: MarkdownContentProps & { className: string },
) {
  const {
    content,
    dialect = 'gfm',
    linkTarget,
    transformLinkUri,
    transformImageUri,
    className,
  } = props;
  const urlTransform = useMemo(
    () => createUrlTransform(transformLinkUri, transformImageUri),
    [transformLinkUri, transformImageUri],
  );
  return (
    <LinkTargetContext.Provider value={linkTarget}>
      <div className={className}>
        <ReactMarkdown
          remarkPlugins={dialect === 'gfm' ? [gfm] : []}
          rehypePlugins={dialect === 'gfm' ? gfmRehypePlugins : []}
          components={components}
          urlTransform={urlTransform}
        >
          {content}
        </ReactMarkdown>
      </div>
    </LinkTargetContext.Provider>
  );
}
