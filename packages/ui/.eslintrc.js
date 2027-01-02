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
module.exports = {
  ...require('@backstage/cli-module-eslint/config/factory')(__dirname),
  extends: ['plugin:storybook/recommended'],
  rules: {
    'react/forbid-elements': 'off',
    '@backstage/no-mixed-plugin-imports': 'off',
    '@backstage/no-deprecated-bui-tokens': 'warn',
    '@backstage/no-unknown-bui-tokens': 'error',
  },
};
