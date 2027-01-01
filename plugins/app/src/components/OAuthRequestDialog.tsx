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

import {
  ComponentType,
  createElement,
  isValidElement,
  useId,
  useRef,
  useEffect,
  useState,
} from 'react';
import { Heading } from 'react-aria-components';
import { coreComponentsTranslationRef } from '@backstage/core-components/alpha';
import { toError } from '@backstage/errors';
import {
  coreApis,
  DialogApiDialog,
  PendingOAuthRequest,
  useApi,
  useTranslationRef,
} from '@backstage/frontend-plugin-api';
import {
  Button,
  Dialog,
  DialogBody,
  DialogFooter,
  Flex,
  Text,
} from '@backstage/ui';
import styles from './OAuthRequestDialog.module.css';

function LoginRequest({
  request,
  busy,
  onLogin,
  error,
}: {
  request: PendingOAuthRequest;
  busy: boolean;
  onLogin: () => void;
  error?: string;
}) {
  const config = useApi(coreApis.config);
  const { t } = useTranslationRef(coreComponentsTranslationRef);
  const { provider } = request;
  const icon = provider.icon;
  const providerId = useId();

  return (
    <Flex align="center" gap="3" role="listitem">
      {icon === null || isValidElement(icon)
        ? icon
        : createElement(icon as ComponentType<{ fontSize: 'large' }>, {
            fontSize: 'large',
          })}
      <Flex
        direction="column"
        gap="1"
        style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}
      >
        <Text weight="bold" id={providerId}>
          {provider.title}
        </Text>
        <Text color="secondary">
          {provider.message ??
            t('oauthRequestDialog.message', {
              appTitle: config.getString('app.title'),
              provider: provider.title,
            })}
        </Text>
        {error && (
          <Text color="danger" role="alert">
            {error}
          </Text>
        )}
      </Flex>
      <Button aria-describedby={providerId} isDisabled={busy} onPress={onLogin}>
        {t('oauthRequestDialog.login')}
      </Button>
    </Flex>
  );
}

// DialogDisplay only mounts the top dialog. Keep login state here so opening
// another dialog cannot clear an error or start a second login.
function LoginSession({ requests }: { requests: PendingOAuthRequest[] }) {
  const dialogs = useApi(coreApis.dialog);
  const config = useApi(coreApis.config);
  const { t } = useTranslationRef(coreComponentsTranslationRef);
  const handle = useRef<DialogApiDialog | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState(() => new Map<string, string>());

  useEffect(() => {
    return () => {
      handle.current?.close();
      handle.current = undefined;
    };
  }, [dialogs]);

  useEffect(() => {
    const login = async (request: PendingOAuthRequest) => {
      const id = request.provider.id;
      setBusy(true);
      setErrors(previous => {
        const next = new Map(previous);
        next.delete(id);
        return next;
      });
      try {
        await request.trigger();
      } catch (e) {
        setErrors(previous => new Map(previous).set(id, toError(e).message));
      } finally {
        setBusy(false);
      }
    };
    const element = (
      <Dialog
        className={styles.dialog}
        isOpen
        isDismissable={false}
        isKeyboardDismissDisabled
        width={480}
      >
        <DialogBody>
          <Flex direction="column" gap="4">
            <Heading slot="title" style={{ margin: 0 }}>
              <Text weight="bold" variant="title-small">
                {t('oauthRequestDialog.title')}
              </Text>
            </Heading>
            {config.getOptionalBoolean('enableExperimentalRedirectFlow') && (
              <Text>{t('oauthRequestDialog.authRedirectTitle')}</Text>
            )}
            <Flex direction="column" gap="4" role="list">
              {requests.map(request => (
                <LoginRequest
                  key={request.provider.id}
                  request={request}
                  busy={busy}
                  error={errors.get(request.provider.id)}
                  onLogin={() => login(request)}
                />
              ))}
            </Flex>
          </Flex>
        </DialogBody>
        <DialogFooter>
          <Button
            variant="secondary"
            onPress={() => requests.forEach(request => request.reject())}
          >
            {t('oauthRequestDialog.rejectAll')}
          </Button>
        </DialogFooter>
      </Dialog>
    );
    if (handle.current) {
      handle.current.update(element);
    } else {
      handle.current = dialogs.open(element);
    }
  }, [dialogs, requests, busy, errors, config, t]);

  return null;
}

export function OAuthRequestDialog() {
  const api = useApi(coreApis.internal.oauthRequest);
  const [{ requests, session }, setState] = useState({
    requests: [] as PendingOAuthRequest[],
    session: 0,
  });

  useEffect(() => {
    const subscription = api.authRequest$().subscribe(next => {
      // A rejected popup can settle after another login starts. Reset the
      // request list even when React batches closing and reopening the dialog.
      setState(previous => ({
        requests: next,
        session: next.length ? previous.session : previous.session + 1,
      }));
    });
    return () => subscription.unsubscribe();
  }, [api]);

  return requests.length ? (
    <LoginSession key={session} requests={requests} />
  ) : null;
}
