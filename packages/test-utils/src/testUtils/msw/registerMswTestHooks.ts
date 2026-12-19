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

/**
 * Sets up handlers for request mocking
 * @public
 * @deprecated Use `registerMswTestHooks` from `@backstage/frontend-test-utils` instead.
 * @param worker - service worker
 */
export const registerMswTestHooks = (worker: {
  listen: (t: any) => void;
  close: () => void;
  resetHandlers: () => void;
}) => {
  // msw 3 renamed onUnhandledRequest to onUnhandledFrame. Pass both, so that
  // msw 1, 2 and 3 all fail on unhandled requests
  beforeAll(() =>
    worker.listen({ onUnhandledRequest: 'error', onUnhandledFrame: 'error' }),
  );
  afterAll(() => worker.close());
  afterEach(() => worker.resetHandlers());
};
