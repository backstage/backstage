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

import { ReactElement, Suspense } from 'react';
import { useRoutes } from 'react-router-dom';
import { getCompoundEntityRef, parseEntityRef } from '@backstage/catalog-model';
import {
  MissingAnnotationEmptyState,
  useEntity,
} from '@backstage/plugin-catalog-react';
import {
  TECHDOCS_ANNOTATION,
  TECHDOCS_EXTERNAL_ANNOTATION,
} from '@backstage/plugin-techdocs-common';
import {
  getEntityRootTechDocsPath,
  TechDocsAddons,
  type TechDocsAddonOptions,
} from '@backstage/plugin-techdocs-react';
import { attachTechDocsAddonComponentData } from '@backstage/plugin-techdocs-react/alpha';
import { TechDocsReaderRouter } from '../../Router';
import { TechDocsReaderPage as LegacyTechDocsReaderPage } from '../../reader/components/TechDocsReaderPage';
import { TechDocsReaderPageSubheader } from '../../reader/components/TechDocsReaderPageSubheader';
import { useEntityPageTechDocsRedirect } from '../../search/hooks/useTechDocsLocation';
import { TechDocsEntityToolbar } from './TechDocsEntityToolbar';
import { TechDocsReaderContent } from './TechDocsReaderContent';
import { TechDocsReaderLayout } from './TechDocsReaderLayout';

// Deliberately a function call rather than a component. Addons are discovered
// by walking the router outlet as an element tree: the walk only follows
// `props.children` and never invokes a component, and this is also the only
// place the addon component data is attached. A component wrapper breaks both,
// because its children are built by a render that the walk never performs.
function renderAddons(addonOptions: TechDocsAddonOptions[]) {
  return (
    <TechDocsAddons>
      {addonOptions.map(options => {
        const Addon = options.component;
        attachTechDocsAddonComponentData(Addon, options);
        return (
          <Suspense key={options.name} fallback={null}>
            <Addon />
          </Suspense>
        );
      })}
    </TechDocsAddons>
  );
}

function TechDocsEntityLayout(props: {
  withSearch: boolean;
  withFeedbackLink: boolean;
  searchResultUrlMapper: (url: string) => string;
  defaultPath?: string;
}) {
  return (
    <>
      <TechDocsEntityToolbar
        withSearch={props.withSearch}
        searchResultUrlMapper={props.searchResultUrlMapper}
      />
      <TechDocsReaderPageSubheader />
      <TechDocsReaderContent
        defaultPath={props.defaultPath}
        withFeedbackLink={props.withFeedbackLink}
      />
    </>
  );
}

export function TechDocsReaderPage(props: {
  addonOptions: TechDocsAddonOptions[];
  withSearch: boolean;
  withHeader: boolean;
  withFeedbackLink: boolean;
}) {
  return (
    <TechDocsReaderRouter>
      <TechDocsReaderLayout
        withSearch={props.withSearch}
        withHeader={props.withHeader}
        withFeedbackLink={props.withFeedbackLink}
      />
      {renderAddons(props.addonOptions)}
    </TechDocsReaderRouter>
  );
}

export function TechDocsEntityContent(props: {
  addonOptions: TechDocsAddonOptions[];
  emptyState?: ReactElement;
  withSearch?: boolean;
  withFeedbackLink: boolean;
}) {
  const { entity } = useEntity();

  let entityRef = getCompoundEntityRef(entity);
  if (entity.metadata.annotations?.[TECHDOCS_EXTERNAL_ANNOTATION]) {
    try {
      entityRef = parseEntityRef(
        entity.metadata.annotations?.[TECHDOCS_EXTERNAL_ANNOTATION],
      );
    } catch {
      // not a fan of this but we don't care if the parseEntityRef fails
    }
  }

  const searchResultUrlMapper = useEntityPageTechDocsRedirect(entityRef);
  const defaultPath = getEntityRootTechDocsPath(entity);

  // Using objects instead of <Route> elements, otherwise "outlet" will be null on sub-pages and add-ons won't render
  const element = useRoutes([
    {
      path: '/*',
      element: <LegacyTechDocsReaderPage entityRef={entityRef} />,
      children: [
        {
          path: '*',
          element: (
            <>
              <TechDocsEntityLayout
                withSearch={props.withSearch ?? true}
                withFeedbackLink={props.withFeedbackLink}
                searchResultUrlMapper={searchResultUrlMapper}
                defaultPath={defaultPath}
              />
              {renderAddons(props.addonOptions)}
            </>
          ),
        },
      ],
    },
  ]);

  const projectId =
    entity.metadata.annotations?.[TECHDOCS_ANNOTATION] ||
    entity.metadata.annotations?.[TECHDOCS_EXTERNAL_ANNOTATION];

  if (!projectId) {
    return (
      props.emptyState ?? (
        <MissingAnnotationEmptyState annotation={[TECHDOCS_ANNOTATION]} />
      )
    );
  }

  return element;
}
