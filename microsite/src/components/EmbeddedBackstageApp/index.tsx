import BrowserOnly from '@docusaurus/BrowserOnly';
import useBaseUrl from '@docusaurus/useBaseUrl';
import React, { useEffect, useRef, useState } from 'react';
import styles from './styles.module.scss';

type EmbeddedBackstageModule = {
  mount: (element: HTMLElement, app: string) => () => void;
};

function EmbeddedApp({ app, bundleUrl }: { app: string; bundleUrl: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string>();
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let unmount: (() => void) | undefined;
    let cancelled = false;
    // The bundle comes with its own copy of React 18 and is not part of the webpack build.
    import(/* webpackIgnore: true */ bundleUrl)
      .then((module: EmbeddedBackstageModule) => {
        if (!cancelled && container.current) {
          unmount = module.mount(container.current, app);
          setLoaded(true);
        }
      })
      .catch(e => setError(String(e)));
    return () => {
      cancelled = true;
      unmount?.();
    };
  }, [app, bundleUrl]);

  return (
    <div className={styles.frame}>
      {error && <p className={styles.status}>Failed to load the app: {error}</p>}
      {!loaded && !error && <p className={styles.status}>Loading the app…</p>}
      <div ref={container} />
    </div>
  );
}

/**
 * Renders one of the Backstage apps from `microsite/packages/embedded-backstage`
 * in the page. The apps use demo data and no backend.
 */
export default function EmbeddedBackstageApp({ app }: { app: string }) {
  const bundleUrl = useBaseUrl('/embedded-backstage/embedded-backstage.js');
  return (
    <BrowserOnly fallback={<div className={styles.frame} />}>
      {() => (
        <EmbeddedApp
          app={app}
          bundleUrl={new URL(bundleUrl, window.location.origin).href}
        />
      )}
    </BrowserOnly>
  );
}
