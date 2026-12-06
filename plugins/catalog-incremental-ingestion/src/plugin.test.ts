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
  createExtensionTester,
  mockApis,
} from '@backstage/frontend-test-utils';
import {
  catalogIncrementalIngestionApi,
  catalogIncrementalIngestionDevToolsContent,
  catalogIncrementalIngestionPlugin,
} from './plugin';
import {
  ApiBlueprint,
  coreApis,
  coreExtensionData,
} from '@backstage/frontend-plugin-api';
import {
  catalogIncrementalIngestionApiRef,
  CatalogIncrementalIngestionClient,
} from './api';

describe('catalog-incremental-ingestion plugin', () => {
  it('should export plugin with the correct name', () => {
    expect(catalogIncrementalIngestionPlugin).toBeDefined();
    expect(catalogIncrementalIngestionPlugin.pluginId).toBe(
      'catalog-incremental-ingestion',
    );
  });

  describe('catalogIncrementalIngestionApi', () => {
    it('registers the catalogIncrementalIngestionApi', () => {
      const tester = createExtensionTester(catalogIncrementalIngestionApi);
      const apiFactory = tester.get(ApiBlueprint.dataRefs.factory);

      expect(apiFactory.api).toBe(catalogIncrementalIngestionApiRef);
    });

    it('declares discoveryApi and fetchApi as deps', () => {
      const tester = createExtensionTester(catalogIncrementalIngestionApi);
      const apiFactory = tester.get(ApiBlueprint.dataRefs.factory);

      expect(apiFactory.deps).toMatchObject({
        discoveryApi: coreApis.discovery,
        fetchApi: coreApis.fetch,
      });
    });

    it('factory produces a CatalogIncrementalIngestionClient', () => {
      const tester = createExtensionTester(catalogIncrementalIngestionApi);
      const apiFactory = tester.get(ApiBlueprint.dataRefs.factory);

      const instance = apiFactory.factory({
        discoveryApi: mockApis.discovery(),
        fetchApi: mockApis.fetch(),
      });

      expect(instance).toBeInstanceOf(CatalogIncrementalIngestionClient);
    });
  });

  describe('catalogIncrementalIngestionDevToolsContent', () => {
    it('attaches to the devtools page', () => {
      expect(catalogIncrementalIngestionDevToolsContent).toMatchObject({
        attachTo: { id: 'page:devtools', input: 'pages' },
      });
    });

    it('mounts at the incremental-ingestion sub-path', () => {
      const tester = createExtensionTester(
        catalogIncrementalIngestionDevToolsContent,
      );
      const path = tester.get(coreExtensionData.routePath);
      expect(path).toBe('incremental-ingestion');
    });
  });
});
