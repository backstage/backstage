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

import { TestRouter } from '../../testUtils/TestRouter';
import preview from '../../../../../.storybook/preview';
import { useState } from 'react';
import { BUIProvider } from '../../provider';
import { useAsyncList } from '../../hooks/useAsyncList';
import { TagField } from '.';

const meta = preview.meta({
  title: 'Backstage UI/TagField',
  component: TagField,
  decorators: [
    Story => (
      <TestRouter>
        <BUIProvider>
          <div style={{ maxWidth: 400 }}>
            <Story />
          </div>
        </BUIProvider>
      </TestRouter>
    ),
  ],
});

const languages = ['go', 'java', 'kotlin', 'python', 'rust', 'typescript'];

export const Default = meta.story({
  args: {
    label: 'Languages',
    description: 'Pick the languages this component uses.',
    options: languages,
    defaultValue: ['java', 'go'],
  },
});

export const Controlled = meta.story({
  render: () => {
    const [value, setValue] = useState<string[]>(['typescript']);
    return (
      <>
        <TagField
          label="Languages"
          options={languages}
          value={value}
          onChange={setValue}
        />
        <p>Value: {JSON.stringify(value)}</p>
      </>
    );
  },
});

export const Async = meta.story({
  render: () => {
    const list = useAsyncList<{ value: string; label: string }>({
      async load({ filterText, signal }) {
        await new Promise(resolve => setTimeout(resolve, 300));
        signal.throwIfAborted();
        const query = filterText?.toLowerCase() ?? '';
        return {
          items: ['backend', 'frontend', 'platform', 'security', 'data']
            .filter(team => team.includes(query))
            .map(team => ({ value: `group:${team}`, label: team })),
        };
      },
    });
    return <TagField label="Owners" options={list} />;
  },
});

export const FreeText = meta.story({
  args: {
    label: 'Tags',
    allowsCustomValue: true,
    placeholder: 'Type a tag and press Enter',
    description: 'Separate tags with commas, or paste a list.',
  },
});

export const WithErrors = meta.story({
  args: {
    label: 'Tags',
    options: languages,
    allowsCustomValue: true,
    maxTags: 3,
    validate: (value: string) =>
      /^[a-z0-9-]+$/.test(value)
        ? undefined
        : 'Use lowercase letters, numbers and hyphens',
    defaultValue: ['java'],
  },
});

export const Disabled = meta.story({
  args: {
    label: 'Languages',
    options: languages,
    defaultValue: ['java', 'go'],
    isDisabled: true,
  },
});
