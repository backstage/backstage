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
  Alert,
  Button,
  Card,
  CardBody,
  CardFooter,
  Container,
  Flex,
  FullPage,
  Text,
} from '@backstage/ui';
import { useParams } from 'react-router-dom';
import styles from './ApprovalPage.module.css';
import { useApproval } from './useApproval';

// Invisible characters, such as bidirectional overrides, could make the page
// show something else than what runs
const escapeInvisible = (text: string) =>
  text.replace(/\p{Cf}/gu, match =>
    match
      .split('')
      .map(c => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`)
      .join(''),
  );

const Content = ({ approvalId }: { approvalId: string }) => {
  const { approval, decision, decide } = useApproval(approvalId);

  if (approval.error) {
    return (
      <Alert
        status="danger"
        icon
        title="Could not load the tool call"
        description={approval.error.message}
      />
    );
  }
  if (!approval.value) {
    return <Alert loading title="Loading tool call..." />;
  }

  const { serverName, toolName, clientId, userEntityRef, input } =
    approval.value;
  const status = decision.value ?? approval.value.status;

  if (status !== 'pending') {
    return (
      <Alert
        status={status === 'approved' ? 'success' : 'info'}
        icon
        title={
          status === 'approved' ? 'Tool call approved' : 'Tool call declined'
        }
        description="You can close this page and return to your MCP client."
      />
    );
  }

  const args = Object.entries(input);

  return (
    <Card>
      <CardBody>
        <Flex direction="column" gap="4">
          <Text as="h1" variant="title-small" weight="bold">
            Approve this tool call?
          </Text>
          <dl className={styles.details}>
            <dt>Server</dt>
            <dd>{serverName}</dd>
            <dt>Tool</dt>
            <dd>{toolName}</dd>
            <dt>Called by</dt>
            <dd>{clientId}</dd>
            <dt>Approver</dt>
            <dd>{userEntityRef}</dd>
          </dl>
          <Text as="h2" variant="body-medium" weight="bold">
            Arguments ({args.length})
          </Text>
          {args.length > 0 && (
            <dl className={styles.arguments}>
              {args.map(([name, value]) => (
                <div key={name}>
                  <dt>{escapeInvisible(name)}</dt>
                  <dd>{escapeInvisible(JSON.stringify(value, null, 2))}</dd>
                </div>
              ))}
            </dl>
          )}
          <Text variant="body-small" color="secondary">
            Approving allows one run in the next 5 min.
          </Text>
          {decision.error && (
            <Alert
              status="danger"
              icon
              title="Could not save your decision"
              description={decision.error.message}
            />
          )}
        </Flex>
      </CardBody>
      <CardFooter>
        <Flex justify="end" gap="4">
          <Button
            variant="secondary"
            isDisabled={decision.loading}
            onPress={() => decide('declined')}
          >
            Decline
          </Button>
          <Button
            variant="primary"
            isDisabled={decision.loading}
            onPress={() => decide('approved')}
          >
            Approve with passkey
          </Button>
        </Flex>
      </CardFooter>
    </Card>
  );
};

export const ApprovalPage = () => {
  const { approvalId } = useParams<{ approvalId: string }>();

  return (
    <FullPage>
      <Container py="8">
        <div className={styles.content}>
          <Content key={approvalId} approvalId={approvalId!} />
        </div>
      </Container>
    </FullPage>
  );
};
