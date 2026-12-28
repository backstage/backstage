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

import { useSupportConfig } from '@backstage/core-components';
import {
  coreApis,
  createTranslationRef,
  useApi,
  useTranslationRef,
} from '@backstage/frontend-plugin-api';
import { Button, ButtonLink, Flex, Text } from '@backstage/ui';

const appTranslationRef = createTranslationRef({
  id: 'app',
  messages: {
    notFound: {
      title: 'Page not found',
      description:
        'The page you’re looking for may have moved or been deleted.',
      goBack: 'Go back',
      contactSupport: 'Contact support',
    },
  },
});

export function DefaultNotFoundPage() {
  const history = useApi(coreApis.appHistory);
  const support = useSupportConfig();
  const { t } = useTranslationRef(appTranslationRef);

  return (
    <Flex
      direction="column"
      align="start"
      gap="4"
      style={{ padding: 'clamp(var(--bui-space-4), 4%, var(--bui-space-8))' }}
    >
      <Text color="secondary">404</Text>
      <Text as="h1" variant="title-large">
        {t('notFound.title')}
      </Text>
      <Text as="p">{t('notFound.description')}</Text>
      <Flex gap="2" style={{ flexWrap: 'wrap' }}>
        <Button onPress={() => history.navigate(-1)}>
          {t('notFound.goBack')}
        </Button>
        <ButtonLink variant="secondary" href={support.url}>
          {t('notFound.contactSupport')}
        </ButtonLink>
      </Flex>
    </Flex>
  );
}
