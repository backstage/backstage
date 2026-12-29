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

// @ts-expect-error TypeScript can't resolve data: URLs
import staticImport from 'data:text/javascript,export default "static"';

// @ts-expect-error TypeScript can't resolve data: URLs
import('data:text/javascript,export default "dynamic"').then(dynamicImport =>
  console.log(
    JSON.stringify({ static: staticImport, dynamic: dynamicImport.default }),
  ),
);
