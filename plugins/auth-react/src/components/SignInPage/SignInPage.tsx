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

import { ComponentType, ReactNode, useState } from 'react';
import {
  ApiRef,
  BackstageIdentityApi,
  coreApis,
  ProfileInfoApi,
  Progress,
  SessionApi,
  useApi,
  useTranslationRef,
} from '@backstage/frontend-plugin-api';
import type { SignInPageProps as AppSignInPageProps } from '@backstage/plugin-app-react';
import {
  Alert,
  Button,
  Card,
  Flex,
  PasswordField,
  Text,
  TextField,
} from '@backstage/ui';
import { authReactTranslationRef } from '../../translation';
import { parseCustomToken } from './providers';
import { providerId, useSignIn } from './useSignIn';
import styles from './SignInPage.module.css';

/**
 * A sign-in option backed by an authentication API.
 * @public
 */
export type SignInProviderConfig = {
  /** Stable, unique ID used to remember the user's choice across visits. */
  id: string;
  title: string;
  message: string;
  apiRef: ApiRef<ProfileInfoApi & BackstageIdentityApi & SessionApi>;
};

/**
 * Sign-in options in display order. Use `custom` only for local development.
 * @public
 */
export type IdentityProviders = ('guest' | 'custom' | SignInProviderConfig)[];

/**
 * Props for {@link SignInPage}.
 * @public
 */
export type SignInPageProps = AppSignInPageProps & {
  /** Replaces the inline error for a single provider. */
  ErrorComponent?: ComponentType<{ error?: Error }>;
} & (
    | {
        provider: SignInProviderConfig;
        /** Start sign-in automatically if there is no existing session. */
        auto?: boolean;
      }
    | {
        providers: IdentityProviders;
        title?: string;
        /** Replaces the title above the provider cards. */
        titleComponent?: ReactNode;
        align?: 'center' | 'left';
      }
  );

/**
 * A sign-in page for the new frontend system. Pass a single `provider` to
 * check its session on every visit, or `providers` to restore the user's
 * last selection before offering a choice.
 * @public
 */
export function SignInPage(props: SignInPageProps) {
  const config = useApi(coreApis.config);
  const { t } = useTranslationRef(authReactTranslationRef);
  const { providers, loading, pending, error, signIn, signInCustom } =
    useSignIn(props);
  const { ErrorComponent } = props;

  if (loading) {
    return <Progress />;
  }

  const multipleProviders =
    providers.filter(provider => typeof provider !== 'string').length > 1;
  const center = 'provider' in props || props.align === 'center';
  return (
    <main className={styles.page} data-center={center}>
      <Text as="h1" variant="title-large">
        {config.getString('app.title')}
      </Text>
      {'providers' in props &&
        (props.titleComponent ??
          (props.title && (
            <Text as="h2" variant="title-medium">
              {props.title}
            </Text>
          )))}
      <ul className={styles.providers}>
        {providers.map(provider => {
          const id = providerId(provider);
          const title =
            typeof provider === 'string'
              ? t(
                  provider === 'guest'
                    ? 'signIn.guestProvider.title'
                    : 'signIn.customProvider.title',
                )
              : provider.title;
          const message =
            typeof provider === 'string'
              ? t(
                  provider === 'guest'
                    ? 'signIn.guestProvider.subtitle'
                    : 'signIn.customProvider.subtitle',
                )
              : provider.message;
          return (
            <li className={styles.item} key={id}>
              <Card>
                <Flex direction="column" gap="4" p="2" grow>
                  <Flex direction="column" gap="2" grow>
                    <Text as="h2" variant="title-small">
                      {title}
                    </Text>
                    <div className={styles.message}>
                      <Text as="p" variant="body-medium" color="secondary">
                        {message}
                      </Text>
                    </div>
                  </Flex>
                  {error &&
                    (ErrorComponent ? (
                      <ErrorComponent error={error} />
                    ) : (
                      <Alert
                        role="alert"
                        status="danger"
                        title={t('signIn.loginFailed')}
                        description={error.message}
                      />
                    ))}
                  {provider === 'custom' ? (
                    <CustomUserForm
                      disabled={pending !== undefined}
                      onSubmit={signInCustom}
                    />
                  ) : (
                    <Button
                      variant="primary"
                      aria-label={
                        multipleProviders && provider !== 'guest'
                          ? `${t('signIn.title')} (${title})`
                          : undefined
                      }
                      isPending={pending === id}
                      isDisabled={pending !== undefined && pending !== id}
                      onPress={() => signIn(provider)}
                    >
                      {provider === 'guest'
                        ? t('signIn.guestProvider.enter')
                        : t('signIn.title')}
                    </Button>
                  )}
                </Flex>
              </Card>
            </li>
          );
        })}
      </ul>
    </main>
  );
}

function CustomUserForm(props: {
  disabled: boolean;
  onSubmit(userId: string, token?: string): void;
}) {
  const { t } = useTranslationRef(authReactTranslationRef);
  const [userId, setUserId] = useState('');
  const [token, setToken] = useState('');
  const invalid = !!token && !parseCustomToken(token);
  const disabled = props.disabled || !userId.trim() || invalid;

  return (
    <form
      onSubmit={event => {
        event.preventDefault();
        if (!disabled) {
          props.onSubmit(userId.trim(), token || undefined);
        }
      }}
    >
      <Flex direction="column" gap="4">
        <TextField
          label={t('signIn.customProvider.userId')}
          value={userId}
          onChange={setUserId}
          isRequired
        />
        <PasswordField
          label={t('signIn.customProvider.idToken')}
          autoComplete="off"
          value={token}
          onChange={setToken}
          isInvalid={invalid}
          validationBehavior="aria"
          description={
            invalid ? t('signIn.customProvider.tokenInvalid') : undefined
          }
        />
        <Button type="submit" variant="primary" isDisabled={disabled}>
          {t('signIn.customProvider.continue')}
        </Button>
      </Flex>
    </form>
  );
}
