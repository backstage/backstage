/*
 * Copyright 2022 The Backstage Authors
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

import { useState, useEffect, useLayoutEffect } from 'react';
import { render, waitFor, screen } from '@testing-library/react';
import Button from '@material-ui/core/Button';
import {
  SHADOW_DOM_STYLE_LOAD_EVENT,
  TechDocsShadowDom,
  TechDocsShadowDomProps,
  useShadowDomStylesLoading,
} from './component';

const createDom = (innerHTML: string) => {
  const newDom = document.createElement('html');
  newDom.innerHTML = innerHTML;
  return newDom;
};

describe('TechDocsShadowDom', () => {
  it('Should render children', async () => {
    const dom = createDom('<head></head><body><h1>Title</h1></body>');
    const onAppend = jest.fn();
    render(
      <TechDocsShadowDom element={dom} onAppend={onAppend}>
        Children
      </TechDocsShadowDom>,
    );
    await waitFor(() => {
      expect(screen.getByText('Children')).toBeInTheDocument();
    });
  });

  it('Should re-render if props changes', async () => {
    const Component = ({
      onAppend,
    }: Pick<TechDocsShadowDomProps, 'onAppend'>) => {
      const [dom, setDom] = useState(createDom('<body><h1>Title1</h1></body>'));

      useEffect(() => {
        setDom(createDom('<body><h1>Title2</h1></body>'));
      }, []);

      return <TechDocsShadowDom element={dom} onAppend={onAppend} />;
    };

    const onAppend = jest.fn();
    render(<Component onAppend={onAppend} />);

    await waitFor(() => {
      const shadowHost = screen.getByTestId('techdocs-native-shadowroot');
      const h1 = shadowHost.shadowRoot?.querySelector('h1');
      expect(h1).toHaveTextContent('Title2');
    });
    expect(onAppend).toHaveBeenCalledTimes(2);
  });

  it('Should dispatch an event after all styles are loaded', async () => {
    const dom = createDom(
      '<head><link rel="stylesheet" src="styles.css"/></head><body><h1>Title</h1></body>',
    );
    let listener: EventListenerOrEventListenerObject = () => {};
    dom.querySelector('link')!.addEventListener = (
      _type: string,
      _listener: EventListenerOrEventListenerObject,
    ) => {
      listener = _listener;
    };
    const handleStylesLoad = jest.fn();
    dom.addEventListener(SHADOW_DOM_STYLE_LOAD_EVENT, handleStylesLoad);

    render(<TechDocsShadowDom element={dom}>Children</TechDocsShadowDom>);

    listener({} as Event);

    expect(handleStylesLoad).toHaveBeenCalledTimes(1);
  });

  it('Should dispatch an event when styles are already loaded', () => {
    const dom = createDom(
      '<head><link rel="stylesheet" src="styles.css"/></head><body><h1>Title</h1></body>',
    );
    Object.defineProperty(dom.querySelector('link'), 'sheet', {
      value: {},
    });
    const handleStylesLoad = jest.fn();
    dom.addEventListener(SHADOW_DOM_STYLE_LOAD_EVENT, handleStylesLoad);

    render(<TechDocsShadowDom element={dom}>Children</TechDocsShadowDom>);

    expect(handleStylesLoad).toHaveBeenCalledTimes(1);
  });

  it('reveals the element when its styles are already loaded', async () => {
    const dom = createDom(
      '<head><link rel="stylesheet" src="styles.css"/></head><body><h1>Title</h1></body>',
    );
    Object.defineProperty(dom.querySelector('link'), 'sheet', {
      value: {},
    });

    const Component = () => {
      useShadowDomStylesLoading(dom);
      return <TechDocsShadowDom element={dom} />;
    };

    render(<Component />);

    await waitFor(() => expect(dom.style.opacity).toBe('1'));
  });

  it('does not leave Material UI sheets in document head for shadow addons', async () => {
    const countMeta = (meta: string) =>
      document.querySelectorAll(`head > style[data-meta="${meta}"]`).length;

    const beforeButtonBase = countMeta('MuiButtonBase');
    const beforeButton = countMeta('MuiButton');

    // Repeated mount/unmount must not accumulate leaked head sheets. Detached
    // insertionPoint avoids head injection; duplicate head sheets added during
    // the mount are removed on unmount when another sheet with the same meta
    // remains.
    for (let i = 0; i < 3; i++) {
      const dom = createDom('<head></head><body><h1>Title</h1></body>');
      const { unmount } = render(
        <TechDocsShadowDom element={dom}>
          <Button>Addon {i}</Button>
        </TechDocsShadowDom>,
      );

      await waitFor(() => {
        expect(screen.getByText(`Addon ${i}`)).toBeInTheDocument();
      });

      unmount();
    }

    expect(countMeta('MuiButtonBase')).toBe(beforeButtonBase);
    expect(countMeta('MuiButton')).toBe(beforeButton);
  });

  it('keeps sole light-DOM sheets that were added while TechDocs is mounted', async () => {
    const dom = createDom('<head></head><body><h1>Title</h1></body>');
    const { unmount } = render(
      <TechDocsShadowDom element={dom}>
        <Button>Addon</Button>
      </TechDocsShadowDom>,
    );

    await waitFor(() => {
      expect(screen.getByText('Addon')).toBeInTheDocument();
    });

    // Simulate shell/sidebar injecting a unique MUI sheet during Docs.
    const lightDomSheet = document.createElement('style');
    lightDomSheet.setAttribute('data-meta', 'LightDomOnly');
    document.head.appendChild(lightDomSheet);
    // MutationObserver delivers asynchronously; flush before unmount.
    await waitFor(() =>
      expect(document.head.contains(lightDomSheet)).toBe(true),
    );
    await new Promise(resolve => setTimeout(resolve, 0));

    unmount();

    expect(document.head.contains(lightDomSheet)).toBe(true);
    lightDomSheet.remove();
  });

  it('removes a tracked head sheet only when a duplicate meta remains', async () => {
    const existing = document.createElement('style');
    existing.setAttribute('data-meta', 'SharedMeta');
    document.head.appendChild(existing);

    const dom = createDom('<head></head><body><h1>Title</h1></body>');
    const { unmount } = render(
      <TechDocsShadowDom element={dom}>
        <Button>Addon</Button>
      </TechDocsShadowDom>,
    );

    await waitFor(() => {
      expect(screen.getByText('Addon')).toBeInTheDocument();
    });

    const leakedDuplicate = document.createElement('style');
    leakedDuplicate.setAttribute('data-meta', 'SharedMeta');
    document.head.appendChild(leakedDuplicate);
    // MutationObserver delivers asynchronously; flush before unmount.
    await waitFor(() =>
      expect(
        document.head.querySelectorAll('style[data-meta="SharedMeta"]').length,
      ).toBe(2),
    );
    await new Promise(resolve => setTimeout(resolve, 0));

    unmount();

    expect(document.head.contains(leakedDuplicate)).toBe(false);
    expect(document.head.contains(existing)).toBe(true);
    existing.remove();
  });
});

describe('useShadowDomStylesLoading', () => {
  it('hides the element before subsequent layout work', () => {
    const dom = createDom('<body><h1>Title</h1></body>');
    const observeLayout = jest.fn();

    const Component = () => {
      useShadowDomStylesLoading(dom);
      useLayoutEffect(() => {
        observeLayout(dom.style.opacity);
      }, []);
      return null;
    };

    render(<Component />);

    expect(observeLayout).toHaveBeenCalledWith('0');
  });
});
