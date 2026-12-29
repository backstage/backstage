import BrowserOnly from '@docusaurus/BrowserOnly';
import useBaseUrl from '@docusaurus/useBaseUrl';
import React, { useEffect, useRef, useState } from 'react';
import styles from './styles.module.scss';

type EmbeddedBackstageModule = {
  mount: (
    element: HTMLElement,
    options: { features: string[]; initialPath?: string; title?: string },
  ) => Promise<() => void>;
};

// The runtime of the embedded apps is loaded once for the page, however many apps it has.
// Apps that start at the same time wait for the same request.
let runtime: Promise<EmbeddedBackstageModule> | undefined;

function loadRuntime(bundleUrl: string) {
  if (!runtime) {
    // The bundle comes with its own copy of React 18 and is not part of the webpack build.
    runtime = import(/* webpackIgnore: true */ bundleUrl).catch(error => {
      runtime = undefined;
      throw error;
    });
  }
  return runtime;
}

function EmbeddedApp({
  features,
  initialPath,
  bundleUrl,
}: {
  features: string[];
  initialPath?: string;
  bundleUrl: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string>();
  const [loaded, setLoaded] = useState(false);
  // Props that are arrays change on every render of the page, compare their content.
  const featuresKey = features.join(',');

  useEffect(() => {
    let unmount: (() => void) | undefined;
    let cancelled = false;
    loadRuntime(bundleUrl)
      .then(module =>
        cancelled
          ? undefined
          : module.mount(container.current!, { features, initialPath }),
      )
      .then(unmountApp => {
        if (!unmountApp) {
          return;
        }
        if (cancelled) {
          unmountApp();
        } else {
          unmount = unmountApp;
          setLoaded(true);
        }
      })
      .catch(e => setError(String(e)));
    return () => {
      cancelled = true;
      unmount?.();
    };
  }, [featuresKey, initialPath, bundleUrl]);

  return (
    <div className={styles.frame}>
      {error && <p className={styles.status}>Failed to load the app: {error}</p>}
      {!loaded && !error && <p className={styles.status}>Loading the app…</p>}
      <div ref={container} />
    </div>
  );
}

/**
 * Renders a Backstage app, made of the named features, from `microsite/packages/embedded-backstage`
 * in the page. The apps use demo data and no backend.
 */
export default function EmbeddedBackstageApp({
  features,
  initialPath,
}: {
  /**
   * The parts that the app is made of, loaded when needed, for example
   * `['catalog', 'demo-catalog']`. See `microsite/packages/embedded-backstage`.
   */
  features: string[];
  /** The page of the app to open, for example `/catalog/default/component/shop-api`. */
  initialPath?: string;
}) {
  const bundleUrl = useBaseUrl('/embedded-backstage/embedded-backstage.js');
  return (
    <BrowserOnly fallback={<div className={styles.frame} />}>
      {() => (
        <EmbeddedApp
          features={features}
          initialPath={initialPath}
          bundleUrl={new URL(bundleUrl, window.location.origin).href}
        />
      )}
    </BrowserOnly>
  );
}
