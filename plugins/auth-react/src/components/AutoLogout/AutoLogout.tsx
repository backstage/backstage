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

import { coreApis, useApi } from '@backstage/frontend-plugin-api';
import { useEffect, useState } from 'react';
import { EventsType, useIdleTimer, workerTimers } from 'react-idle-timer';
import { StillTherePrompt } from './StillTherePrompt';

// Keep the timestamp and activity events compatible with the legacy component.
const lastSeenKey = '@backstage/autologout:lastSeenOnline';
const events: EventsType[] = [
  'mousemove',
  'keydown',
  'wheel',
  'DOMMouseScroll',
  'mousewheel',
  'mousedown',
  'touchstart',
  'touchmove',
  'MSPointerDown',
  'MSPointerMove',
  'visibilitychange',
];

// Browsers can block storage. Idle logout must still work in the current tab.
function withStorage<T>(operation: (storage: Storage) => T): T | undefined {
  try {
    return operation(localStorage);
  } catch {
    return undefined;
  }
}

function readActivity() {
  return withStorage(storage => storage.getItem(lastSeenKey));
}

function recordActivity() {
  withStorage(storage => storage.setItem(lastSeenKey, new Date().toJSON()));
}

function clearActivity() {
  withStorage(storage => storage.removeItem(lastSeenKey));
}

/**
 * Props for {@link AutoLogout}.
 * @public
 */
export type AutoLogoutProps = {
  /** Whether to track inactivity. Defaults to true. */
  enabled?: boolean;
  /** Inactivity timeout in minutes. Defaults to 0.5 (30 seconds). */
  idleTimeoutMinutes?: number;
  /**
   * Seconds before logout to show the warning. Defaults to 10.
   * Set to zero to skip the prompt.
   */
  promptBeforeIdleSeconds?: number;
  /** Use web worker timers for background tabs. Defaults to true. */
  useWorkerTimers?: boolean;
  /**
   * Sign out users who return after the timeout with all tabs closed.
   * Defaults to true.
   */
  logoutIfDisconnected?: boolean;
};

/**
 * Signs out inactive users after a configurable timeout. Settings in
 * `auth.autologout` take precedence over the component props.
 *
 * @public
 */
export const AutoLogout = (props: AutoLogoutProps): JSX.Element | null => {
  const config = useApi(coreApis.config).getOptionalConfig('auth.autologout');
  const identity = useApi(coreApis.identity);
  const enabled =
    config?.getOptionalBoolean('enabled') ?? props.enabled ?? true;
  const idleTimeoutMinutes =
    config?.getOptionalNumber('idleTimeoutMinutes') ??
    props.idleTimeoutMinutes ??
    0.5;
  const promptBeforeIdleSeconds =
    config?.getOptionalNumber('promptBeforeIdleSeconds') ??
    props.promptBeforeIdleSeconds ??
    10;
  const useWorkerTimers =
    config?.getOptionalBoolean('useWorkerTimers') ??
    props.useWorkerTimers ??
    true;
  const logoutIfDisconnected =
    config?.getOptionalBoolean('logoutIfDisconnected') ??
    props.logoutIfDisconnected ??
    true;
  const [signedIn, setSignedIn] = useState(false);
  const timeout = idleTimeoutMinutes * 60_000;
  const promptBeforeIdle = promptBeforeIdleSeconds * 1000;

  useEffect(() => {
    if (!enabled) {
      clearActivity();
      return undefined;
    }

    let cancelled = false;
    let retry: ReturnType<typeof setTimeout>;
    async function checkSession() {
      let credentials;
      try {
        credentials = await identity.getCredentials();
      } catch {
        // A failed lookup doesn't mean the user signed out. Keep the timestamp
        // until we can check the session again.
        if (!cancelled) {
          retry = setTimeout(checkSession, 5000);
        }
        return;
      }
      if (cancelled) {
        return;
      }
      if (!credentials.token || !logoutIfDisconnected) {
        clearActivity();
      } else {
        const lastSeen = readActivity();
        if (lastSeen && Date.now() - Date.parse(lastSeen) > timeout) {
          clearActivity();
          await identity.signOut({ preserveLocation: true });
          return;
        }
        recordActivity();
      }
      setSignedIn(Boolean(credentials.token));
    }
    checkSession();
    return () => {
      cancelled = true;
      clearTimeout(retry);
    };
  }, [enabled, identity, logoutIfDisconnected, timeout]);

  if (idleTimeoutMinutes < 0.5) {
    throw new Error('idleTimeoutMinutes must be at least 0.5 minutes');
  }
  if (promptBeforeIdle < 0 || promptBeforeIdle >= timeout) {
    throw new Error(
      'promptBeforeIdleSeconds must be non-negative and shorter than the idle timeout',
    );
  }

  if (!enabled || !signedIn) {
    return null;
  }

  return (
    <IdleTimer
      timeout={timeout}
      promptBeforeIdle={promptBeforeIdle}
      useWorkerTimers={useWorkerTimers}
      logoutIfDisconnected={logoutIfDisconnected}
    />
  );
};

function IdleTimer(props: {
  timeout: number;
  promptBeforeIdle: number;
  useWorkerTimers: boolean;
  logoutIfDisconnected: boolean;
}) {
  const { timeout, promptBeforeIdle, useWorkerTimers, logoutIfDisconnected } =
    props;
  const identity = useApi(coreApis.identity);
  const [remaining, setRemaining] = useState<number>();
  const open = remaining !== undefined;

  // The timer falls back to localStorage when BroadcastChannel is unavailable.
  const [crossTab] = useState(
    () =>
      typeof window.BroadcastChannel === 'function' ||
      readActivity() !== undefined,
  );
  const timer = useIdleTimer({
    timeout,
    events,
    crossTab,
    name: 'autologout-timer',
    timers: useWorkerTimers ? workerTimers : undefined,
    syncTimers: 1000,
    onAction: logoutIfDisconnected ? recordActivity : undefined,
    onIdle() {
      setRemaining(undefined);
      clearActivity();
      identity.signOut();
    },
    onActive: () => setRemaining(undefined),
    onPrompt: promptBeforeIdle
      ? () => setRemaining(promptBeforeIdle)
      : undefined,
    promptBeforeIdle: promptBeforeIdle || undefined,
  });

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const interval = setInterval(
      () => setRemaining(timer.getRemainingTime()),
      500,
    );
    return () => clearInterval(interval);
  }, [timer, open]);

  return promptBeforeIdle ? (
    <StillTherePrompt
      open={open}
      remainingSeconds={Math.ceil((remaining ?? 0) / 1000)}
      onStaySignedIn={() => {
        setRemaining(undefined);
        timer.activate();
      }}
    />
  ) : null;
}
