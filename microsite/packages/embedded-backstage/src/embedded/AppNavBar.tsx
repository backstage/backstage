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
import { ButtonIcon, Flex, Text } from '@backstage/ui';
import {
  RiArrowGoBackLine,
  RiArrowLeftLine,
  RiArrowRightLine,
} from '@remixicon/react';
import { useSyncExternalStore } from 'react';

/**
 * A small browser-like bar for an embedded app, driven by the history of that app only. It
 * shows where the app is, and has buttons to go back, forward and to the start page again.
 */
export function AppNavBar() {
  const history = useApi(coreApis.appHistory);
  const config = useApi(coreApis.config);
  const initialPath = config.getOptionalString('embedded.initialPath') ?? '/';
  const snapshot = useSyncExternalStore(
    history.subscribe,
    history.getSnapshot,
  );
  const { location } = snapshot;
  const index = snapshot.entry?.index ?? 0;
  const length = snapshot.length ?? 1;

  return (
    <Flex
      align="center"
      gap="1"
      px="2"
      py="1"
      bg="neutral"
      role="navigation"
      aria-label="Embedded app history"
      style={{ borderBottom: '1px solid var(--bui-border-1)' }}
    >
      <ButtonIcon
        aria-label="Back"
        size="small"
        variant="tertiary"
        icon={<RiArrowLeftLine />}
        isDisabled={index <= 0}
        onPress={() => history.navigate(-1)}
      />
      <ButtonIcon
        aria-label="Forward"
        size="small"
        variant="tertiary"
        icon={<RiArrowRightLine />}
        isDisabled={index >= length - 1}
        onPress={() => history.navigate(1)}
      />
      <ButtonIcon
        aria-label="Back to the start page"
        size="small"
        variant="tertiary"
        icon={<RiArrowGoBackLine />}
        isDisabled={`${location.pathname}${location.search}` === initialPath}
        onPress={() => history.navigate(initialPath)}
      />
      <Text
        as="span"
        variant="body-small"
        data-testid="embedded-app-path"
        style={{ fontFamily: 'monospace', marginLeft: 8 }}
      >
        {location.pathname}
        {location.search}
        {location.hash}
      </Text>
    </Flex>
  );
}
