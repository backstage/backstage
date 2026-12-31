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

import { forwardRef, useEffect, useRef, useState } from 'react';
import { ResponseError } from '@backstage/errors';
import {
  Accordion,
  AccordionPanel,
  AccordionTrigger,
  ButtonIcon,
  Flex,
  Text,
  VisuallyHidden,
} from '@backstage/ui';
import { RiErrorWarningLine, RiFileCopyLine } from '@remixicon/react';
import copyToClipboard from 'copy-to-clipboard';
import { createClassName } from '../../createClassName';
import { ErrorPanelDefinition } from './definition';
import type { ErrorPanelProps } from './types';
import styles from './ErrorPanel.module.css';

const getClassName = createClassName(ErrorPanelDefinition.classNames, styles);

function Detail({ label, value }: { label: string; value: string }) {
  const valueRef = useRef<HTMLPreElement>(null);
  const [scrollable, setScrollable] = useState(false);
  useEffect(() => {
    const element = valueRef.current;
    if (!element) {
      return undefined;
    }
    const update = () =>
      setScrollable(element.scrollHeight > element.clientHeight);
    update();
    if (typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [value]);

  const [feedback, setFeedback] = useState('');
  useEffect(() => {
    if (!feedback) {
      return undefined;
    }
    const timer = setTimeout(() => setFeedback(''), 2000);
    return () => clearTimeout(timer);
  }, [feedback]);

  async function copy() {
    try {
      if (typeof window.navigator.clipboard?.writeText === 'function') {
        await window.navigator.clipboard.writeText(value);
      } else if (!copyToClipboard(value)) {
        setFeedback('Copy failed');
        return;
      }
      setFeedback('Copied');
    } catch {
      setFeedback('Copy failed');
    }
  }

  return (
    <div>
      <Flex align="center" gap="2">
        <Text weight="bold">{label}</Text>
        <ButtonIcon
          size="small"
          variant="tertiary"
          icon={<RiFileCopyLine />}
          aria-label={`Copy ${label.toLowerCase()}`}
          onPress={copy}
        />
        <Text role="status" variant="body-small">
          {feedback}
        </Text>
      </Flex>
      <pre
        ref={valueRef}
        className={getClassName('value')}
        role={scrollable ? 'group' : undefined}
        aria-label={scrollable ? label : undefined}
        tabIndex={scrollable ? 0 : undefined}
      >
        {value}
      </pre>
    </div>
  );
}

function formatBody(body: ResponseError['body']) {
  try {
    return JSON.stringify(body, undefined, 2);
  } catch {
    // An error boundary must still render if a custom response is circular.
    return undefined;
  }
}

function ErrorDetails({ error }: { error: Error }) {
  const response = ResponseError.is(error) ? error : undefined;
  const { name, message, stack } = response?.cause ?? error;
  const request = response?.body.request;
  const json = response && formatBody(response.body);
  return (
    <>
      <Detail
        label="Error"
        value={response ? `${response.statusCode}: ${name}` : name}
      />
      <Detail
        label="Message"
        value={response ? message.replace(/\\n/g, '\n') : message}
      />
      {typeof stack === 'string' && stack && (
        <Detail
          label="Stack trace"
          value={response ? stack.replace(/\\n/g, '\n') : stack}
        />
      )}
      {typeof request?.method === 'string' &&
        typeof request.url === 'string' && (
          <Detail label="Request" value={`${request.method} ${request.url}`} />
        )}
      {json && <Detail label="Full error as JSON" value={json} />}
    </>
  );
}

/**
 * Displays an expandable error with copyable diagnostics and optional actions.
 *
 * @public
 */
export const ErrorPanel = forwardRef<HTMLDivElement, ErrorPanelProps>(
  (
    { title, error, defaultExpanded, children, className, ...restProps },
    ref,
  ) => {
    const summary = title || error.message || error.name || 'Error';
    return (
      <Accordion
        ref={ref}
        className={getClassName('root', className)}
        defaultExpanded={defaultExpanded}
        {...restProps}
      >
        <VisuallyHidden role="alert">{summary}</VisuallyHidden>
        <AccordionTrigger
          icon={<RiErrorWarningLine color="var(--bui-fg-negative)" />}
          title={summary}
        />
        <AccordionPanel>
          <Flex
            direction="column"
            align="start"
            gap="3"
            mt="2"
            className={getClassName('details')}
          >
            <ErrorDetails error={error} />
            {children}
          </Flex>
        </AccordionPanel>
      </Accordion>
    );
  },
);
ErrorPanel.displayName = 'ErrorPanel';
