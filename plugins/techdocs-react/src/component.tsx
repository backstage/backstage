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

import {
  PropsWithChildren,
  useState,
  useEffect,
  useLayoutEffect,
  useCallback,
  useMemo,
} from 'react';

import { create } from 'jss';
// The package-root import ensures federated apps share the same styling context.
// eslint-disable-next-line @backstage/no-top-level-material-ui-4-imports
import { StylesProvider, jssPreset } from '@material-ui/styles';

/**
 * Name for the event dispatched when ShadowRoot styles are loaded.
 * @public
 */
export const SHADOW_DOM_STYLE_LOAD_EVENT = 'TECH_DOCS_SHADOW_DOM_STYLE_LOAD';

/**
 * Dispatch style load event after all styles are loaded.
 * @param element - the ShadowRoot tree.
 */
const useShadowDomStylesEvents = (element: Element | null) => {
  // Keep this passive so consumers can subscribe from a layout effect before
  // already-loaded styles dispatch the event synchronously.
  useEffect(() => {
    if (!element) {
      return () => {};
    }

    const styles = Array.from(
      element.querySelectorAll<HTMLLinkElement>(
        'head > link[rel="stylesheet"]',
      ),
    ).filter(style => !style.sheet);

    let count = styles.length;
    const event = new CustomEvent(SHADOW_DOM_STYLE_LOAD_EVENT);

    if (!count) {
      element.dispatchEvent(event);
      return () => {};
    }

    const handleLoad = () => {
      if (--count === 0) {
        element.dispatchEvent(event);
      }
    };

    styles.forEach(style => {
      style.addEventListener('load', handleLoad);
    });

    return () => {
      styles.forEach(style => {
        style.removeEventListener('load', handleLoad);
      });
    };
  }, [element]);
};

/**
 * Returns the style's loading state.
 *
 * Hides the element before paint and reveals it after the
 * {@link SHADOW_DOM_STYLE_LOAD_EVENT} event is dispatched.
 *
 * @example
 * Here's an example that updates the sidebar position only after styles are calculated:
 * ```jsx
 * import {
 *   TechDocsShadowDom,
 *   useShadowDomStylesLoading,
 * } from '@backstage/plugin-techdocs-react';
 *
 * export const TechDocsReaderPageContent = () => {
 *   // ...
 *   const dom = useTechDocsReaderDom(entity);
 *   const isStyleLoading = useShadowDomStylesLoading(dom);
 *
 *   const updateSidebarPosition = useCallback(() => {
 *     //...
 *   }, [dom]);
 *
 *   useEffect(() => {
 *     if (!isStyleLoading) {
 *       updateSidebarPosition();
 *     }
 *   }, [isStyleLoading, updateSidebarPosition]);
 *
 *   const handleDomAppend = useCallback(
 *     (newShadowRoot: ShadowRoot) => {
 *       setShadowRoot(newShadowRoot);
 *     },
 *     [setShadowRoot],
 *   );
 *
 *   return <TechDocsShadowDom element={dom} onAppend={handleDomAppend} />;
 * };
 * ```
 *
 * @param element - which is the ShadowRoot tree.
 * @returns a boolean value, true if styles are being loaded.
 * @public
 */
export const useShadowDomStylesLoading = (element: Element | null) => {
  const [loading, setLoading] = useState(false);

  useLayoutEffect(() => {
    if (!element) return () => {};

    setLoading(true);

    const style = (element as HTMLElement).style;

    style.setProperty('opacity', '0');

    const handleLoad = () => {
      setLoading(false);
      style.setProperty('opacity', '1');
    };

    element.addEventListener(SHADOW_DOM_STYLE_LOAD_EVENT, handleLoad);

    return () => {
      element.removeEventListener(SHADOW_DOM_STYLE_LOAD_EVENT, handleLoad);
    };
  }, [element]);

  return loading;
};

/**
 * Props for {@link TechDocsShadowDom}.
 *
 * @remarks
 * If you want to use portals to render Material UI components in the Shadow DOM,
 * you must render these portals as children because this component wraps its children in a Material UI StylesProvider
 * to ensure that Material UI styles are applied.
 *
 * @public
 */
export type TechDocsShadowDomProps = PropsWithChildren<{
  /**
   * Element tree that is appended to ShadowRoot.
   */
  element: Element;
  /**
   * Callback called when the element tree is appended in ShadowRoot.
   */
  onAppend?: (shadowRoot: ShadowRoot) => void;
}>;

/**
 * Renders a tree of elements in a Shadow DOM.
 *
 * @remarks
 * Centers the styles loaded event to avoid having multiple locations setting the opacity style in Shadow DOM causing the screen to flash multiple times,
 * so if you want to know when Shadow DOM styles are computed, you can listen for the "TECH_DOCS_SHADOW_DOM_STYLE_LOAD" event dispatched by the element tree.
 *
 * @example
 * Here is an example using this component and also listening for styles loaded event:
 *```jsx
 * import {
 *   TechDocsShadowDom,
 *   SHADOW_DOM_STYLE_LOAD_EVENT,
 * } from '@backstage/plugin-techdocs-react';
 *
 * export const TechDocsReaderPageContent = ({ entity }: TechDocsReaderPageContentProps) => {
 *   // ...
 *   const dom = useTechDocsReaderDom(entity);
 *
 *   useEffect(() => {
 *     const updateSidebarPosition = () => {
 *       // ...
 *     };
 *     dom?.addEventListener(SHADOW_DOM_STYLE_LOAD_EVENT, updateSidebarPosition);
 *     return () => {
 *       dom?.removeEventListener(SHADOW_DOM_STYLE_LOAD_EVENT, updateSidebarPosition);
 *     };
 *   }, [dom]);
 *
 *   const handleDomAppend = useCallback(
 *     (newShadowRoot: ShadowRoot) => {
 *       setShadowRoot(newShadowRoot);
 *     },
 *     [setShadowRoot],
 *   );
 *
 *   return <TechDocsShadowDom element={dom} onAppend={handleDomAppend} />;
 * };
 * ```
 *
 * @param props - see {@link TechDocsShadowDomProps}.
 * @public
 */
export const TechDocsShadowDom = (props: TechDocsShadowDomProps) => {
  const { element, onAppend, children } = props;

  // Never use insertionPoint: undefined (document.head). Start with a detached
  // host so the first paint cannot leak global MUI sheets, then retarget into
  // the shadow <head> once it exists. Always rendering StylesProvider also
  // avoids a blank/flashing first frame from delaying children.
  const [jss, setJss] = useState(() =>
    create({
      ...jssPreset(),
      insertionPoint: document.createElement('div'),
    }),
  );
  // Recreate when jss changes so sheets re-inject into the new insertion point.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- jss identity is the intentional cache key
  const sheetsManager = useMemo(() => new Map(), [jss]);

  // Federated apps may still inject sheets into document.head when the nested
  // StylesProvider context is not shared. Track nodes added during this mount
  // and, on unmount, remove a tracked sheet only when another sheet with the
  // same data-meta remains — so sole light-DOM (shell/sidebar) sheets survive.
  useEffect(() => {
    const leaked: HTMLStyleElement[] = [];
    const observer = new MutationObserver(mutations => {
      for (const mutation of mutations) {
        mutation.addedNodes.forEach(node => {
          if (
            node instanceof HTMLStyleElement &&
            node.hasAttribute('data-meta') &&
            node.parentElement === document.head
          ) {
            leaked.push(node);
          }
        });
      }
    });
    observer.observe(document.head, { childList: true });
    return () => {
      observer.disconnect();
      for (const node of leaked) {
        if (!node.isConnected) {
          continue;
        }
        const meta = node.getAttribute('data-meta');
        if (!meta) {
          continue;
        }
        const hasDuplicate = Array.from(
          document.head.querySelectorAll('style[data-meta]'),
        ).some(
          other => other !== node && other.getAttribute('data-meta') === meta,
        );
        if (hasDuplicate) {
          node.remove();
        }
      }
    };
  }, []);

  useShadowDomStylesEvents(element);

  const ref = useCallback(
    (shadowHost: HTMLDivElement) => {
      if (!element || !shadowHost) return;

      let shadowRoot = shadowHost.shadowRoot;

      if (!shadowRoot) {
        shadowRoot = shadowHost.attachShadow({ mode: 'open' });
      }

      shadowRoot.replaceChildren(element);

      let head = element.querySelector('head');
      if (!head) {
        head = document.createElement('head');
        element.insertBefore(head, element.firstChild);
      }

      setJss(
        create({
          ...jssPreset(),
          insertionPoint: head,
        }),
      );

      if (typeof onAppend === 'function') {
        onAppend(shadowRoot);
      }
    },
    [element, onAppend],
  );

  return (
    <>
      <div ref={ref} data-testid="techdocs-native-shadowroot" />
      <StylesProvider jss={jss} sheetsManager={sheetsManager}>
        {children}
      </StylesProvider>
    </>
  );
};
