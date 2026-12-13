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

import { TechDocsAddonLocations as locations } from '@backstage/plugin-techdocs-react';
import { useTechDocsReaderActionsData } from '../../hooks/useTechDocsReaderHeaderData';
import { TechDocsReaderHeaderActions } from './TechDocsReaderHeaderActions';
import styles from './TechDocsEntityToolbar.module.css';

export type TechDocsEntityToolbarProps = {
  withSearch?: boolean;
  searchResultUrlMapper?: (url: string) => string;
};

export const TechDocsEntityToolbar = (props: TechDocsEntityToolbarProps) => {
  const { withSearch = true, searchResultUrlMapper } = props;
  const { entityRef, hidden, showSourceLink, sourceLink, addons } =
    useTechDocsReaderActionsData();

  if (hidden) return null;

  const headerAddons = addons.renderComponentsByLocation(locations.Header);
  const hasSourceLink = Boolean(showSourceLink && sourceLink);

  if (!withSearch && !hasSourceLink && !headerAddons) {
    return null;
  }

  return (
    <div className={styles.toolbar}>
      <TechDocsReaderHeaderActions
        entityRef={entityRef}
        withSearch={withSearch}
        searchResultUrlMapper={searchResultUrlMapper}
        showSourceLink={showSourceLink}
        sourceLink={sourceLink}
        headerAddons={headerAddons}
        searchClassName={styles.searchWrapper}
      />
    </div>
  );
};
