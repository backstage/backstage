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

import { ComponentType, PropsWithChildren } from 'react';
import { useApiHolder as useFrontendApiHolder } from '@backstage/frontend-plugin-api';
import { NotImplementedError } from '@backstage/errors';
import type { ApiRef, TypesToApiRefs } from './types';

/**
 * @public
 * @deprecated Use `useApiHolder` from `@backstage/frontend-plugin-api` instead.
 */
export const useApiHolder: typeof useFrontendApiHolder = useFrontendApiHolder;

/**
 * React hook for retrieving APIs in the old frontend system.
 *
 * Returns the API value directly, including promise-valued APIs. Unlike the
 * frontend system's hook, it does not unwrap promises or suspend.
 *
 * @param apiRef - Reference of the API to use.
 * @public
 * @deprecated Use `useApi` from `@backstage/frontend-plugin-api` instead. For promise-valued APIs, the new hook suspends until the API resolves.
 */
export function useApi<T>(apiRef: ApiRef<T>): T {
  const apiHolder = useApiHolder();
  const api = apiHolder.get(apiRef);
  if (api === undefined) {
    throw new NotImplementedError(`No implementation available for ${apiRef}`);
  }
  return api;
}

/**
 * Wrapper for giving a component an API context.
 *
 * @deprecated Wrap class components in a function component that uses `useApi` instead.
 *
 * @example
 * ```tsx
 * import { errorApiRef, useApi } from '@backstage/frontend-plugin-api';
 * import { MyClassComponent, MyClassComponentProps } from './MyClassComponent';
 *
 * export function MyComponent(props: Omit<MyClassComponentProps, 'errorApi'>) {
 *   const errorApi = useApi(errorApiRef);
 *   return <MyClassComponent {...props} errorApi={errorApi} />;
 * }
 * ```
 *
 * @param apis - APIs for the context.
 * @public
 */
export function withApis<T extends {}>(apis: TypesToApiRefs<T>) {
  return function withApisWrapper<TProps extends T>(
    WrappedComponent: ComponentType<TProps>,
  ) {
    const Hoc = (props: PropsWithChildren<Omit<TProps, keyof T>>) => {
      const apiHolder = useApiHolder();
      const impls = {} as T;

      for (const key in apis) {
        if (Object.hasOwn(apis, key)) {
          const ref = apis[key];
          const api = apiHolder.get(ref);
          if (!api) {
            throw new NotImplementedError(
              `No implementation available for ${ref}`,
            );
          }
          impls[key] = api;
        }
      }

      return <WrappedComponent {...(props as TProps)} {...impls} />;
    };
    const displayName =
      WrappedComponent.displayName || WrappedComponent.name || 'Component';

    Hoc.displayName = `withApis(${displayName})`;
    return Hoc;
  };
}
