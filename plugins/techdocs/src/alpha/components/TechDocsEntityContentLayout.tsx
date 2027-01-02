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

import { getCompoundEntityRef, parseEntityRef } from '@backstage/catalog-model';
import type { Entity } from '@backstage/catalog-model';
import { ButtonLink, Flex } from '@backstage/ui';
import { RiCodeLine } from '@remixicon/react';
import { useEntity } from '@backstage/plugin-catalog-react';
import { TECHDOCS_EXTERNAL_ANNOTATION } from '@backstage/plugin-techdocs-common';
import {
  getEntityRootTechDocsPath,
  TechDocsAddonLocations as locations,
} from '@backstage/plugin-techdocs-react';

import { TechDocsReaderPage } from '../../reader/components/TechDocsReaderPage';
import { TechDocsReaderPageSubheader } from '../../reader/components/TechDocsReaderPageSubheader';
import { useTechDocsReaderHeaderData } from '../../hooks/useTechDocsReaderHeaderData';
import { useEntityPageTechDocsRedirect } from '../../search/hooks/useTechDocsLocation';
import { TechDocsReaderContent } from './TechDocsReaderContent';
import { TechDocsReaderSearch } from './TechDocsReaderSearch';
import styles from './TechDocsEntityContentLayout.module.css';

/**
 * Documentation can live on another entity than the one owning the tab, in
 * which case the reader is pointed at that entity instead.
 */
function getDocsEntityRef(entity: Entity) {
  const externalAnnotation =
    entity.metadata.annotations?.[TECHDOCS_EXTERNAL_ANNOTATION];
  if (externalAnnotation) {
    try {
      return parseEntityRef(externalAnnotation);
    } catch {
      // Keep the entity's own ref if the annotation is not a valid entity ref.
    }
  }
  return getCompoundEntityRef(entity);
}

/**
 * Provides the reader page context for the documentation of the current
 * entity. The content itself is picked up from the router outlet, the same way
 * the standalone reader page does it, so that it is not placed in the legacy
 * page grid.
 */
export const TechDocsEntityReaderPage = () => {
  const { entity } = useEntity();
  return <TechDocsReaderPage entityRef={getDocsEntityRef(entity)} />;
};

type TechDocsEntityContentToolbarProps = {
  withSearch?: boolean;
  searchResultUrlMapper?: (url: string) => string;
};

/**
 * The entity page already provides a header, so the actions that the
 * standalone reader renders in its header are shown in a toolbar above the
 * documentation instead.
 */
const TechDocsEntityContentToolbar = (
  props: TechDocsEntityContentToolbarProps,
) => {
  const { withSearch = true, searchResultUrlMapper } = props;
  const { entityRef, hidden, showSourceLink, sourceLink, addons } =
    useTechDocsReaderHeaderData();

  if (hidden) return null;

  return (
    <Flex align="center" justify="end" gap="2" mt="4">
      {withSearch && (
        <div className={styles.searchWrapper}>
          <TechDocsReaderSearch
            entityId={entityRef}
            searchResultUrlMapper={searchResultUrlMapper}
          />
        </div>
      )}
      {showSourceLink && (
        <ButtonLink
          href={sourceLink!}
          target="_blank"
          rel="noopener noreferrer"
          variant="secondary"
          size="small"
          iconStart={<RiCodeLine />}
          aria-label="View source"
        />
      )}
      {addons.renderComponentsByLocation(locations.Header)}
    </Flex>
  );
};

export type TechDocsEntityContentLayoutProps = {
  withSearch?: boolean;
  withFeedbackLink?: boolean;
};

/**
 * Renders the documentation of an entity on its page, using the same search
 * bar, source link and header addons as the standalone reader.
 */
export const TechDocsEntityContentLayout = (
  props: TechDocsEntityContentLayoutProps,
) => {
  const { withSearch, withFeedbackLink } = props;
  const { entity } = useEntity();

  // Keeps search results inside the entity page docs tab. Based on the entity
  // owning the tab, rather than the entity owning the documentation.
  const searchResultUrlMapper = useEntityPageTechDocsRedirect(
    getCompoundEntityRef(entity),
  );

  return (
    <>
      <TechDocsEntityContentToolbar
        withSearch={withSearch}
        searchResultUrlMapper={searchResultUrlMapper}
      />
      <TechDocsReaderPageSubheader />
      <TechDocsReaderContent
        withFeedbackLink={withFeedbackLink}
        defaultPath={getEntityRootTechDocsPath(entity)}
      />
    </>
  );
};
