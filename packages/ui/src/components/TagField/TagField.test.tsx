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

import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import type { ReactNode } from 'react';
import { BUIProvider } from '../../provider';
import { useAsyncList } from '../../hooks/useAsyncList';
import { TagField } from './TagField';

const options = ['java', 'go', { value: 'py', label: 'python' }];

function renderInProvider(node: ReactNode) {
  return render(<BUIProvider>{node}</BUIProvider>);
}

const tagNames = () =>
  within(screen.getByRole('grid', { name: 'Selected Tags' }))
    .getAllByRole('row')
    .map(row => row.textContent);

describe('TagField', () => {
  it('adds values from suggestions and removes them by pointer and keyboard', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    renderInProvider(
      <TagField label="Tags" options={options} onChange={onChange} />,
    );

    const input = screen.getByRole('combobox', { name: 'Tags' });
    await user.click(input);
    await user.keyboard('ja{ArrowDown}{Enter}');
    expect(onChange).toHaveBeenLastCalledWith(['java']);
    // The typed text is cleared, so the next pick starts fresh.
    expect(input).toHaveValue('');
    await user.keyboard('pyth{ArrowDown}{Enter}');
    expect(onChange).toHaveBeenLastCalledWith(['java', 'py']);

    // Selected suggestions are marked, and picking one again removes it.
    await user.keyboard('{ArrowDown}');
    const listbox = screen.getByRole('listbox');
    expect(
      within(listbox).getByRole('option', { name: 'java' }),
    ).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('{Escape}');
    expect(tagNames()).toEqual(['java', 'python']);

    // Backspace on the empty input moves to the last tag, and again removes it.
    await user.click(input);
    await user.keyboard('{Escape}{Backspace}');
    expect(screen.getByRole('row', { name: 'python' })).toHaveFocus();
    await user.keyboard('{Backspace}');
    expect(onChange).toHaveBeenLastCalledWith(['java']);

    await user.click(screen.getByRole('button', { name: 'Remove java' }));
    expect(onChange).toHaveBeenLastCalledWith([]);
    expect(input).toHaveFocus();
  });

  it('accepts typed and pasted values, within the limits', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    renderInProvider(
      <TagField
        label="Tags"
        options={options}
        allowsCustomValue
        maxTags={4}
        validate={v =>
          v.includes(' ') ? 'Tags cannot contain spaces' : undefined
        }
        onChange={onChange}
      />,
    );
    const input = screen.getByRole('combobox', { name: 'Tags' });
    await user.click(input);
    await user.keyboard('rust{Enter}');
    expect(onChange).toHaveBeenLastCalledWith(['rust']);
    await user.keyboard('kotlin,');
    expect(onChange).toHaveBeenLastCalledWith(['rust', 'kotlin']);
    // A comma after a suggestion's label adds that suggestion.
    await user.keyboard('python,');
    expect(onChange).toHaveBeenLastCalledWith(['rust', 'kotlin', 'py']);

    await user.keyboard('has space{Enter}');
    expect(onChange).toHaveBeenCalledTimes(3);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    await user.keyboard('{Escape}');
    expect(screen.getByText('Tags cannot contain spaces')).toBeInTheDocument();

    // Typing clears the error. Pasting a list ignores duplicates and stops at
    // the limit.
    await user.click(input);
    await user.clear(input);
    expect(input).not.toHaveAttribute('aria-invalid');
    await user.paste('rust, swift,\nzig');
    expect(onChange).toHaveBeenLastCalledWith([
      'rust',
      'kotlin',
      'py',
      'swift',
    ]);
    await user.keyboard('{Escape}');
    expect(screen.getByText('You can add up to 4 values')).toBeInTheDocument();

    // A paste without separators is plain typing.
    await user.click(input);
    await user.paste('elm');
    expect(input).toHaveValue('elm');
  });

  it('loads suggestions from an async source', async () => {
    const user = userEvent.setup();
    const load = jest.fn(async ({ filterText }: { filterText?: string }) => ({
      items: ['backend', 'frontend', 'platform']
        .filter(t => t.includes(filterText ?? ''))
        .map(t => ({ value: t, label: t.toUpperCase() })),
    }));
    function AsyncField() {
      const list = useAsyncList({ load });
      return <TagField label="Teams" options={list} defaultValue={[]} />;
    }
    renderInProvider(<AsyncField />);
    const input = screen.getByRole('combobox', { name: 'Teams' });
    await user.click(input);
    await user.keyboard('end');
    expect(
      await screen.findByRole('option', { name: 'BACKEND' }),
    ).toBeInTheDocument();
    expect(load).toHaveBeenLastCalledWith(
      expect.objectContaining({ filterText: 'end' }),
    );
    expect(screen.queryByRole('option', { name: 'PLATFORM' })).toBeNull();
    await user.keyboard('{ArrowDown}{Enter}{Escape}');
    // The tag keeps its label after the suggestions change.
    expect(
      within(screen.getByRole('grid', { name: 'Selected Teams' })).getByRole(
        'row',
      ),
    ).toHaveTextContent('BACKEND');
  });

  it('is accessible and supports a controlled value', async () => {
    const onChange = jest.fn();
    const { container, rerender } = renderInProvider(
      <TagField
        label="Tags"
        description="Pick some tags"
        options={options}
        value={['java', 'py']}
        onChange={onChange}
        errorMessage="Pick fewer tags"
      />,
    );
    expect(tagNames()).toEqual(['java', 'python']);
    expect(screen.getByText('Pick fewer tags')).toBeInTheDocument();
    const results = await axe.run(container);
    expect(results.violations.map(v => `${v.id}: ${v.help}`)).toEqual([]);

    rerender(
      <BUIProvider>
        <TagField label="Tags" options={options} value={['go']} isDisabled />
      </BUIProvider>,
    );
    expect(tagNames()).toEqual(['go']);
    expect(screen.getByRole('combobox', { name: 'Tags' })).toBeDisabled();
  });

  it('warns without an accessible name and shows an empty state', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const user = userEvent.setup();
    renderInProvider(<TagField options={[]} allowsCustomValue />);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('TagField requires'),
    );
    await act(async () => {
      await user.click(
        screen.getByRole('button', { name: 'Show suggestions' }),
      );
    });
    expect(screen.getByText('No results')).toBeInTheDocument();
    await user.keyboard('x');
    expect(screen.getByText('Press Enter to add "x"')).toBeInTheDocument();
    warn.mockRestore();
  });
});
