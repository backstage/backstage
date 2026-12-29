/*
 * Copyright 2024 The Backstage Authors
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
import { EntityContentBlueprint } from './EntityContentBlueprint';
import {
  createExtensionTester,
  renderInTestApp,
  mockApis,
} from '@backstage/frontend-test-utils';
import {
  coreExtensionData,
  createExtension,
  createExtensionInput,
  createRouteRef,
  createTranslationRef,
  useNestedPageTitle,
  usePageTitle,
} from '@backstage/frontend-plugin-api';
import { Entity } from '@backstage/catalog-model';
import { waitFor, screen } from '@testing-library/react';
import { z } from 'zod';

describe('EntityContentBlueprint', () => {
  it('should return an extension with sane defaults', () => {
    const extension = EntityContentBlueprint.make({
      name: 'test',
      params: {
        path: '/test',
        title: 'Test',
        loader: async () => <div>Test!</div>,
      },
    });

    expect(extension).toMatchInlineSnapshot(`
      {
        "$$type": "@backstage/ExtensionDefinition",
        "T": undefined,
        "attachTo": {
          "id": "page:catalog/entity",
          "input": "contents",
        },
        "configSchema": {
          "parse": [Function],
          "schema": [Function],
        },
        "disabled": false,
        "factory": [Function],
        "if": undefined,
        "inputs": {},
        "kind": "entity-content",
        "name": "test",
        "output": [
          [Function],
          [Function],
          [Function],
          {
            "$$type": "@backstage/ExtensionDataRef",
            "config": {
              "optional": true,
            },
            "id": "core.titleTranslation",
            "optional": [Function],
            "toString": [Function],
          },
          {
            "$$type": "@backstage/ExtensionDataRef",
            "config": {
              "optional": true,
            },
            "id": "core.routing.ref",
            "optional": [Function],
            "toString": [Function],
          },
          {
            "$$type": "@backstage/ExtensionDataRef",
            "config": {
              "optional": true,
            },
            "id": "catalog.entity-filter-function",
            "optional": [Function],
            "toString": [Function],
          },
          {
            "$$type": "@backstage/ExtensionDataRef",
            "config": {
              "optional": true,
            },
            "id": "catalog.entity-filter-expression",
            "optional": [Function],
            "toString": [Function],
          },
          {
            "$$type": "@backstage/ExtensionDataRef",
            "config": {
              "optional": true,
            },
            "id": "catalog.entity-content-group",
            "optional": [Function],
            "toString": [Function],
          },
          {
            "$$type": "@backstage/ExtensionDataRef",
            "config": {
              "optional": true,
            },
            "id": "catalog.entity-content-icon",
            "optional": [Function],
            "toString": [Function],
          },
        ],
        "override": [Function],
        "toString": [Function],
        "version": "v2",
      }
    `);
  });

  it('should emit the correct defaults', () => {
    const mockRouteRef = createRouteRef();
    const extension = EntityContentBlueprint.make({
      name: 'test',
      params: {
        path: '/test',
        title: 'Test',
        routeRef: mockRouteRef,
        loader: async () => <div>Test!</div>,
      },
    });

    const tester = createExtensionTester(extension);

    // todo(blam): route paths are always set to / in the createExtensionTester. This will work eventually.
    // expect(tester.get(coreExtensionData.routePath)).toBe('/test');

    expect(tester.get(coreExtensionData.routeRef)).toBe(mockRouteRef);
    expect(tester.get(EntityContentBlueprint.dataRefs.title)).toBe('Test');
  });

  it('resolves available translations and configured fallbacks while preserving static title data', () => {
    const ref = createTranslationRef({
      id: 'entity-titles',
      messages: { title: 'Default', interpolated: 'Hello {{name}}' },
    });
    const extension = EntityContentBlueprint.make({
      name: 'translated',
      params: {
        path: '/translated',
        title: ref('title'),
        loader: async () => <div>Translated content</div>,
      },
    });
    const tester = createExtensionTester(extension, {
      apis: [mockApis.translation()],
    });
    expect(tester.get(EntityContentBlueprint.dataRefs.title)).toBe('Default');
    expect(
      tester.get(EntityContentBlueprint.dataRefs.titleTranslation),
    ).toEqual(ref('title'));
    const api = mockApis.translation.mock();
    api.getTranslation.mockReturnValue({
      ready: false,
      t: jest.fn().mockReturnValue('Available title'),
    });
    const loading = createExtensionTester(extension, { apis: [api] });
    expect(loading.get(EntityContentBlueprint.dataRefs.title)).toBe(
      'Available title',
    );
    const configured = createExtensionTester(extension, {
      apis: [api],
      config: { title: 'Configured' },
    });
    expect(configured.get(EntityContentBlueprint.dataRefs.title)).toBe(
      'Configured',
    );
    expect(
      configured.get(EntityContentBlueprint.dataRefs.titleTranslation),
    ).toEqual({ ...ref('title'), configuredTitle: 'Configured' });
    expect(api.getTranslation).toHaveBeenCalledTimes(1);
    expect(() =>
      createExtensionTester(extension).get(
        EntityContentBlueprint.dataRefs.title,
      ),
    ).toThrow(/Translation API \(core\.translation\)/);
    EntityContentBlueprint.make({
      name: 'interpolated',
      params: {
        path: '/invalid',
        // @ts-expect-error Entity content titles cannot require interpolation values.
        title: ref('interpolated'),
        loader: async () => <div />,
      },
    });
  });

  it('should emit the correct filter output', () => {
    const mockFilter = (_entity: Entity) => true;

    expect(
      createExtensionTester(
        EntityContentBlueprint.make({
          name: 'test',
          params: {
            path: '/test',
            title: 'Test',
            loader: async () => <div>Test!</div>,
            filter: 'test',
          },
        }),
      ).get(EntityContentBlueprint.dataRefs.filterExpression),
    ).toBe('test');

    expect(
      createExtensionTester(
        EntityContentBlueprint.make({
          name: 'test',
          params: {
            path: '/test',
            title: 'Test',
            loader: async () => <div>Test!</div>,
          },
        }),
        { config: { filter: 'test' } },
      ).get(EntityContentBlueprint.dataRefs.filterExpression),
    ).toBe('test');

    expect(
      createExtensionTester(
        EntityContentBlueprint.make({
          name: 'test',
          params: {
            path: '/test',
            title: 'Test',
            filter: mockFilter,
            loader: async () => <div>Test!</div>,
          },
        }),
      ).get(EntityContentBlueprint.dataRefs.filterFunction),
    ).toBe(mockFilter);
  });

  it('should allow overriding config and inputs', async () => {
    const extension = EntityContentBlueprint.makeWithOverrides({
      name: 'test',
      inputs: {
        mock: createExtensionInput([coreExtensionData.reactElement]),
      },
      configSchema: {
        mock: z.string(),
      },
      factory(originalFactory, { inputs, config }) {
        return originalFactory({
          path: '/test',
          title: 'Test',
          loader: async () => (
            <div data-testid="test">
              config: {config.mock}
              <div data-testid="contents">
                {inputs.mock.map((i, k) => (
                  <div key={k}>{i.get(coreExtensionData.reactElement)}</div>
                ))}
              </div>
            </div>
          ),
        });
      },
    });

    const mockExtension = createExtension({
      attachTo: { id: 'entity-content:test', input: 'mock' },
      output: [coreExtensionData.reactElement],
      factory() {
        return [coreExtensionData.reactElement(<div>im a mock</div>)];
      },
    });

    renderInTestApp(
      createExtensionTester(extension, { config: { mock: 'mock test config' } })
        .add(mockExtension)
        .reactElement(),
    );

    await waitFor(() => {
      expect(screen.getByTestId('test')).toBeInTheDocument();
      expect(screen.getByTestId('test')).toHaveTextContent(
        'config: mock test config',
      );
      expect(screen.getByTestId('contents')).toHaveTextContent('im a mock');
    });
  });
  it('contributes its title to the document title, except at the index route', async () => {
    function InnerTitle(props: { replace?: boolean }) {
      useNestedPageTitle('Run 42');
      usePageTitle(props.replace ? 'Replaced' : undefined);
      return null;
    }
    const renderContent = (path: string, title: string, replace?: boolean) =>
      renderInTestApp(
        createExtensionTester(
          EntityContentBlueprint.make({
            name: title.toLowerCase(),
            params: {
              path,
              title,
              loader: async () => (
                <div>
                  <InnerTitle replace={replace} />
                  {title} content
                </div>
              ),
            },
          }),
        ).reactElement(),
        { config: { app: { title: 'My Portal' } } },
      );

    const ci = renderContent('/ci', 'CI');
    await screen.findByText('CI content');
    // Segments added by the content come after the content's own
    await waitFor(() => expect(document.title).toBe('Run 42 | CI | My Portal'));
    ci.unmount();

    // The content can replace the default segment of its tab
    document.title = '';
    const replaced = renderContent('/ci', 'CI', true);
    await screen.findByText('CI content');
    await waitFor(() =>
      expect(document.title).toBe('Run 42 | Replaced | My Portal'),
    );
    replaced.unmount();

    // The tab title is shown while the content is still loading
    document.title = '';
    const pending = renderInTestApp(
      createExtensionTester(
        EntityContentBlueprint.make({
          name: 'pending',
          params: {
            path: '/pending',
            title: 'Pending',
            loader: () => new Promise<JSX.Element>(() => {}),
          },
        }),
      ).reactElement(),
      { config: { app: { title: 'My Portal' } } },
    );
    await waitFor(() => expect(document.title).toBe('Pending | My Portal'));
    pending.unmount();

    document.title = '';
    renderContent('/', 'Overview');
    await screen.findByText('Overview content');
    await waitFor(() => expect(document.title).toBe('Run 42 | My Portal'));
  });
});
