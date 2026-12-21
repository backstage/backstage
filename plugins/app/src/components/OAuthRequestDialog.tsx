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
  useEffect,
  useState,
} from 'react';
import { Heading } from 'react-aria-components';
import { coreComponentsTranslationRef } from '@backstage/core-components/alpha';
import { toError } from '@backstage/errors';
import {
  coreApis,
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
  setBusy,
}: {
  request: PendingOAuthRequest;
  busy: boolean;
  setBusy: (busy: boolean) => void;
}) {
  const config = useApi(coreApis.config);
  const { t } = useTranslationRef(coreComponentsTranslationRef);
  const [error, setError] = useState<string>();
  const { provider } = request;
  const icon = provider.icon;
  const providerId = useId();

  const login = async () => {
    setBusy(true);
    setError(undefined);
    try {
      await request.trigger();
    } catch (e) {
      setError(toError(e).message);
    } finally {
      setBusy(false);
    }
  };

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
      <Button aria-describedby={providerId} isDisabled={busy} onPress={login}>
        {t('oauthRequestDialog.login')}
      </Button>
    </Flex>
  );
}

function LoginRequests({ requests }: { requests: PendingOAuthRequest[] }) {
  const [busy, setBusy] = useState(false);
  return (
    <Flex direction="column" gap="4" role="list">
      {requests.map(request => (
        <LoginRequest
          key={request.provider.id}
          request={request}
          busy={busy}
          setBusy={setBusy}
        />
      ))}
    </Flex>
  );
}

export function OAuthRequestDialog() {
  const api = useApi(coreApis.internal.oauthRequest);
  const config = useApi(coreApis.config);
  const { t } = useTranslationRef(coreComponentsTranslationRef);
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

  return (
    <Dialog
      className={styles.dialog}
      isOpen={requests.length > 0}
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
          {requests.length > 0 && (
            <LoginRequests key={session} requests={requests} />
          )}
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
}
