/*
 * Copyright 2020 The Backstage Authors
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

import { ReactNode, useContext, useState } from 'react';
import {
  Alert,
  ButtonLink,
  DialogBody,
  Flex,
  Switch,
  Text,
  TextProps,
  VisuallyHidden,
} from '@backstage/ui';
import { RiExternalLinkLine } from '@remixicon/react';
import type { V1ObjectMeta } from '@kubernetes/client-node';
import { ResourceMetadata } from '../ResourceMetadata';
import { ContentDialog, ContentDialogTrigger } from '../ContentDialog';
import { ClusterContext } from '../../hooks';
import { ClusterAttributes } from '@backstage/plugin-kubernetes-common';
import { ManifestYaml } from './ManifestYaml';
import { useApi } from '@backstage/core-plugin-api';
import { kubernetesClusterLinkFormatterApiRef } from '../../api';
import useAsync from 'react-use/esm/useAsync';
import { useTranslationRef } from '@backstage/core-plugin-api/alpha';
import { kubernetesReactTranslationRef } from '../../translation';
import styles from './KubernetesStructuredMetadataTableDrawer.module.css';

/**
 *
 *
 * @public
 */
export type LinkErrorPanelProps = {
  cluster: ClusterAttributes;
  errorMessage?: string;
  children?: ReactNode;
};

/**
 *
 *
 * @public
 */
export const LinkErrorPanel = ({
  cluster,
  errorMessage,
}: LinkErrorPanelProps) => {
  const { t } = useTranslationRef(kubernetesReactTranslationRef);
  return (
    <Alert
      role="alert"
      status="warning"
      icon
      title={t('linkErrorPanel.title')}
      description={
        <>
          {t('linkErrorPanel.message', {
            clusterName: cluster.name,
            dashboardApp: cluster.dashboardApp || 'standard',
          })}{' '}
          {errorMessage && (
            <Text as="p" variant="body-small" style={{ color: 'inherit' }}>
              {t('linkErrorPanel.errorsLabel')} {errorMessage}
            </Text>
          )}
        </>
      }
    />
  );
};

/**
 *
 *
 * @public
 */
export interface KubernetesDrawerable {
  metadata?: V1ObjectMeta;
}

interface KubernetesStructuredMetadataTableDrawerContentProps<
  T extends KubernetesDrawerable,
> {
  object: T;
  renderObject: (obj: T) => object;
  kind: string;
}

function replaceNullsWithUndefined(someObj: any) {
  const replacer = (_: any, value: any) =>
    String(value) === 'null' || String(value) === 'undefined'
      ? undefined
      : value;

  return JSON.parse(JSON.stringify(someObj, replacer));
}

const KubernetesStructuredMetadataTableDrawerContent = <
  T extends KubernetesDrawerable,
>({
  object,
  renderObject,
  kind,
}: KubernetesStructuredMetadataTableDrawerContentProps<T>) => {
  const { t } = useTranslationRef(kubernetesReactTranslationRef);
  const [isYaml, setIsYaml] = useState<boolean>(false);

  const formatter = useApi(kubernetesClusterLinkFormatterApiRef);
  const cluster = useContext(ClusterContext);
  const { value: clusterLink, error } = useAsync(
    async () =>
      formatter.formatClusterLink({
        dashboardUrl: cluster.dashboardUrl,
        dashboardApp: cluster.dashboardApp,
        dashboardParameters: cluster.dashboardParameters,
        object,
        kind,
      }),
    [cluster, object, kind, formatter],
  );

  return (
    <DialogBody>
      <Flex direction="column" gap="4">
        <Text variant="body-large" color="secondary">
          {kind}
        </Text>
        <Switch
          style={{ alignSelf: 'start' }}
          isSelected={isYaml}
          onChange={setIsYaml}
          name={t('kubernetesDrawer.yaml')}
          label={t('kubernetesDrawer.yaml')}
        />
        {error && (
          <div className={styles.errorMessage}>
            <LinkErrorPanel
              cluster={cluster}
              errorMessage={error.message || error.toString()}
            />
          </div>
        )}
        {clusterLink && (
          <div>
            <ButtonLink
              variant="secondary"
              size="small"
              href={clusterLink}
              target="_blank"
              rel="noopener"
              iconEnd={<RiExternalLinkLine size={16} />}
            >
              Open Kubernetes Dashboard
              <VisuallyHidden>, {t('externalLink.newWindow')}</VisuallyHidden>
            </ButtonLink>
          </div>
        )}
        <div>
          {isYaml && <ManifestYaml object={object} />}
          {!isYaml && (
            <ResourceMetadata
              data={renderObject(replaceNullsWithUndefined(object))}
            />
          )}
        </div>
      </Flex>
    </DialogBody>
  );
};

const buttonTextProps: Record<
  'h5' | 'subtitle2',
  Pick<TextProps, 'variant' | 'weight'>
> = {
  h5: { variant: 'title-small', weight: 'bold' },
  subtitle2: { variant: 'body-medium', weight: 'bold' },
};

/**
 *
 * @public
 */
export interface KubernetesStructuredMetadataTableDrawerProps<
  T extends KubernetesDrawerable,
> {
  object: T;
  renderObject: (obj: T) => object;
  buttonVariant?: 'h5' | 'subtitle2';
  kind: string;
  expanded?: boolean;
  children?: ReactNode;
}

/**
 *
 * @public
 */
export const KubernetesStructuredMetadataTableDrawer = <
  T extends KubernetesDrawerable,
>({
  object,
  renderObject,
  kind,
  buttonVariant = 'subtitle2',
  expanded = false,
  children,
}: KubernetesStructuredMetadataTableDrawerProps<T>) => {
  const [isOpen, setIsOpen] = useState(expanded);
  const { t } = useTranslationRef(kubernetesReactTranslationRef);

  return (
    <>
      <ContentDialogTrigger onOpen={() => setIsOpen(true)}>
        {children === undefined ? (
          <Text {...buttonTextProps[buttonVariant]}>
            {object.metadata?.name ?? 'unknown object'}
          </Text>
        ) : (
          children
        )}
      </ContentDialogTrigger>
      <ContentDialog
        width={960}
        title={object.metadata?.name ?? t('kubernetesDrawer.unknownName')}
        closeLabel={t('kubernetesDrawer.closeDrawer')}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      >
        <KubernetesStructuredMetadataTableDrawerContent
          kind={kind}
          object={object}
          renderObject={renderObject}
        />
      </ContentDialog>
    </>
  );
};
