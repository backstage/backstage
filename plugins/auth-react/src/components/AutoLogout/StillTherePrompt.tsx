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
  createTranslationRef,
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
import { Heading } from 'react-aria-components';
import styles from './StillTherePrompt.module.css';

const authReactTranslationRef = createTranslationRef({
  id: 'auth-react',
  messages: {
    autoLogout: {
      stillTherePrompt: {
        title: 'Logging out due to inactivity',
        countdown_one:
          'You will be signed out in {{ count }} second. Are you still there?',
        countdown_other:
          'You will be signed out in {{ count }} seconds. Are you still there?',
        buttonText: "Yes! Don't log me out",
      },
    },
  },
});

export function StillTherePrompt(props: {
  open: boolean;
  remainingSeconds: number;
  onStaySignedIn: () => void;
}) {
  const { open, remainingSeconds, onStaySignedIn } = props;
  const { t } = useTranslationRef(authReactTranslationRef);

  return (
    <Dialog
      className={styles.dialog}
      isOpen={open}
      isDismissable={false}
      isKeyboardDismissDisabled
    >
      <DialogBody>
        <Flex direction="column" gap="3">
          <Heading slot="title" style={{ margin: 0 }}>
            <Text variant="title-small" weight="bold">
              {t('autoLogout.stillTherePrompt.title')}
            </Text>
          </Heading>
          <Text>
            {t('autoLogout.stillTherePrompt.countdown', {
              count: remainingSeconds,
            })}
          </Text>
        </Flex>
      </DialogBody>
      <DialogFooter>
        <Button onPress={onStaySignedIn}>
          {t('autoLogout.stillTherePrompt.buttonText')}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
