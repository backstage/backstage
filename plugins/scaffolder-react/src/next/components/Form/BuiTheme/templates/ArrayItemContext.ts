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
import { createContext, useContext } from 'react';

/**
 * Tells a field whether it is rendered directly as an array item. The array
 * item card already shows a header, so the item itself should not render its
 * own title and description. Object templates reset this to `false` for their
 * children, so objects nested inside an item still render their headings.
 */
const ArrayItemContext = createContext<boolean>(false);

export const ArrayItemProvider = ArrayItemContext.Provider;

export const useIsArrayItem = (): boolean => useContext(ArrayItemContext);
