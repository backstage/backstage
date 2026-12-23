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

export function AutoLogout(props: {
  idleTimeoutMinutes: number;
  promptBeforeIdleSeconds: number;
  useWorkerTimers: boolean;
  logoutIfDisconnected: boolean;
}) {
  const {
    idleTimeoutMinutes,
    promptBeforeIdleSeconds,
    useWorkerTimers,
    logoutIfDisconnected,
  } = props;
  const identity = useApi(coreApis.identity);
  const [session, setSession] = useState<{
    onIdle: () => void;
    onAction?: () => void;
  }>();
  const timeout = idleTimeoutMinutes * 60_000;
  const promptBeforeIdle = promptBeforeIdleSeconds * 1000;

  useEffect(() => {
    setSession(undefined);
    let cancelled = false;
    let retry: ReturnType<typeof setTimeout>;
    let expired = false;

    async function signOut(preserveLocation: boolean) {
      try {
        if (preserveLocation) {
          await identity.signOut({ preserveLocation: true });
        } else {
          await identity.signOut();
        }
        if (!cancelled) {
          clearActivity();
        }
      } catch {
        if (!cancelled) {
          retry = setTimeout(() => signOut(preserveLocation), 5000);
        }
      }
    }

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
          await signOut(true);
          return;
        }
        recordActivity();
      }
      if (credentials.token) {
        setSession({
          onIdle() {
            if (!cancelled && !expired) {
              expired = true;
              setSession(undefined);
              void signOut(false);
            }
          },
          onAction: logoutIfDisconnected
            ? () => {
                if (!cancelled && !expired) {
                  recordActivity();
                }
              }
            : undefined,
        });
      }
    }
    checkSession();
    return () => {
      cancelled = true;
      clearTimeout(retry);
    };
  }, [identity, logoutIfDisconnected, timeout]);

  if (!session) {
    return null;
  }

  return (
    <IdleTimer
      timeout={timeout}
      promptBeforeIdle={promptBeforeIdle}
      useWorkerTimers={useWorkerTimers}
      {...session}
    />
  );
}

function IdleTimer(props: {
  timeout: number;
  promptBeforeIdle: number;
  useWorkerTimers: boolean;
  onIdle: () => void;
  onAction?: () => void;
}) {
  const { timeout, promptBeforeIdle, useWorkerTimers, onIdle, onAction } =
    props;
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
    onAction,
    onIdle,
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
