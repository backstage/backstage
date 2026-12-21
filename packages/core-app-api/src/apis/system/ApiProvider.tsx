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

import { useContext, ReactNode, PropsWithChildren } from 'react';
import PropTypes from 'prop-types';
import { ApiHolder } from '@backstage/core-plugin-api';
import { ApiAggregator } from './ApiAggregator';
import {
  createVersionedValueMap,
  createVersionedContext,
} from '@backstage/version-bridge';

/**
 * Prop types for the ApiProvider component.
 * @public
 */
export type ApiProviderProps = {
  apis: ApiHolder;
  children: ReactNode;
};

const ApiContext = createVersionedContext<{ 1: ApiHolder }>('api-context');

const ApiProviderRoot = (props: PropsWithChildren<ApiProviderProps>) => {
  const { apis, children } = props;
  const parentHolder = useContext(ApiContext)?.atVersion(1);
  const holder = parentHolder ? new ApiAggregator(apis, parentHolder) : apis;

  return (
    <ApiContext.Provider
      value={createVersionedValueMap({ 1: holder })}
      children={children}
    />
  );
};

/**
 * Provides an {@link @backstage/core-plugin-api#ApiHolder} for consumption in
 * the React tree.
 *
 * @public
 */
export const ApiProvider: {
  (props: PropsWithChildren<ApiProviderProps>): JSX.Element;
  propTypes: {
    apis: PropTypes.Validator<
      NonNullable<
        PropTypes.InferProps<{
          get: PropTypes.Validator<(...args: any[]) => any>;
        }>
      >
    >;
    children: PropTypes.Requireable<PropTypes.ReactNodeLike>;
  };
} = Object.assign(ApiProviderRoot, {
  propTypes: {
    apis: PropTypes.shape({ get: PropTypes.func.isRequired }).isRequired,
    children: PropTypes.node,
  },
});
