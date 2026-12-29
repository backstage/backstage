/*
 * Copyright 2022 The Backstage Authors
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
import { renderInTestApp } from '@backstage/test-utils';
import { JsonObject, JsonValue } from '@backstage/types';
import type { FieldValidation, RJSFValidationError } from '@rjsf/utils';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect } from 'react';

import { FieldExtensionComponentProps } from '../../../extensions';
import { LayoutTemplate } from '../../../layouts';
import { SecretsContextProvider } from '../../../secrets';
import { ReviewStepProps } from '../../../components/types';
import { TemplateParameterSchema } from '../../../types';
import { ReviewState } from '../ReviewState';
import { Stepper } from './Stepper';

describe('Stepper', () => {
  it('still evaluates visible schema constraints against retained hidden values', async () => {
    const onCreate = jest.fn();
    await renderInTestApp(
      <SecretsContextProvider>
        <Stepper
          manifest={{
            title: 'Conditional settings',
            steps: [
              {
                title: 'Settings',
                schema: {
                  properties: { enabled: { type: 'boolean' } },
                  not: {
                    properties: { mode: { const: 'advanced' } },
                    required: ['mode'],
                  },
                },
              },
              {
                title: 'Optional settings',
                when: '${{ parameters.enabled }}',
                schema: { properties: { mode: { type: 'string' } } },
              },
              {
                title: 'Finish',
                schema: { properties: { enabled: { type: 'boolean' } } },
              },
            ],
          }}
          initialState={{ enabled: true, mode: 'basic' }}
          extensions={[]}
          onCreate={onCreate}
        />
      </SecretsContextProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.change(await screen.findByRole('textbox', { name: 'mode' }), {
      target: { value: 'advanced' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(await screen.findByRole('checkbox', { name: 'enabled' }));
    expect(screen.queryByText('Optional settings')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Review' }));

    expect(
      await screen.findAllByText(/matched "not" schema/i),
    ).not.toHaveLength(0);
    expect(
      screen.queryByRole('button', { name: 'Create' }),
    ).not.toBeInTheDocument();
    expect(onCreate).not.toHaveBeenCalled();
  });

  it('includes each visible step title and position in its accessible name', async () => {
    await renderInTestApp(
      <SecretsContextProvider>
        <Stepper
          manifest={{
            title: 'Example form',
            steps: [
              { title: 'General information', schema: { properties: {} } },
              {
                title: 'Optional settings',
                when: '${{ parameters.optional }}',
                schema: { properties: {} },
              },
              { title: 'Additional information', schema: { properties: {} } },
            ],
          }}
          initialState={{ optional: false }}
          extensions={[]}
          onCreate={jest.fn()}
        />
      </SecretsContextProvider>,
    );
    expect(
      screen.getByRole('button', { name: 'General information, Step 1' }),
    ).toHaveTextContent('General information');
    expect(
      screen.getByRole('button', { name: 'Additional information, Step 2' }),
    ).toHaveTextContent('Additional information');
    expect(screen.queryByText('Optional settings')).not.toBeInTheDocument();
  });

  it.each(['manual', 'automatic'] as const)(
    'does not reuse a successful completion after a failed %s retry',
    async retry => {
      let rejected = false;
      const validate = jest.fn(
        async (_value: unknown, errors: FieldValidation) => {
          if (rejected) errors.addError('Remote check failed');
        },
      );
      const onCreate = jest.fn();
      const Name = ({ formData }: FieldExtensionComponentProps<string>) => (
        <input aria-label="Name" value={formData ?? ''} readOnly />
      );
      await renderInTestApp(
        <SecretsContextProvider>
          <Stepper
            manifest={{
              title: 'Failed retry',
              steps: [
                {
                  title: 'Name',
                  schema: {
                    properties: {
                      name: { type: 'string', 'ui:field': 'Name' },
                    },
                  },
                },
                {
                  title: 'Later',
                  schema: { properties: { note: { type: 'string' } } },
                },
              ],
            }}
            initialState={{ name: 'approved', note: 'unchanged' }}
            extensions={[
              { name: 'Name', component: Name, validation: validate },
            ]}
            onCreate={onCreate}
          />
        </SecretsContextProvider>,
      );
      fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      await screen.findByRole('textbox', { name: 'note' });
      fireEvent.click(screen.getByRole('button', { name: 'Review' }));
      await screen.findByRole('button', { name: 'Create' });
      rejected = true;
      if (retry === 'manual') {
        fireEvent.click(screen.getByRole('button', { name: 'Name, Step 1' }));
        fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      } else {
        fireEvent.click(screen.getByRole('button', { name: 'Back' }));
        fireEvent.change(await screen.findByRole('textbox', { name: 'note' }), {
          target: { value: 'updated' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Review' }));
      }
      expect(
        await screen.findAllByText('Remote check failed'),
      ).not.toHaveLength(0);
      expect(validate).toHaveBeenCalledTimes(2);
      fireEvent.click(screen.getByRole('button', { name: 'Later, Step 2' }));
      // Returning to the old inputs must not restore the old API-backed success.
      fireEvent.change(await screen.findByRole('textbox', { name: 'note' }), {
        target: { value: 'unchanged' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Review' }));
      expect(
        await screen.findAllByText('Remote check failed'),
      ).not.toHaveLength(0);
      expect(validate).toHaveBeenCalledTimes(3);
      expect(
        screen.queryByRole('button', { name: 'Create' }),
      ).not.toBeInTheDocument();
      expect(onCreate).not.toHaveBeenCalled();
      rejected = false;
      fireEvent.click(screen.getByRole('button', { name: 'Later, Step 2' }));
      await screen.findByRole('textbox', { name: 'note' });
      fireEvent.click(screen.getByRole('button', { name: 'Review' }));
      // A successful retry proceeds directly; another Name-page visit is unnecessary.
      fireEvent.click(await screen.findByRole('button', { name: 'Create' }));
      await waitFor(() =>
        expect(onCreate).toHaveBeenCalledWith({
          name: 'approved',
          note: 'unchanged',
        }),
      );
      expect(validate).toHaveBeenCalledTimes(4);
    },
  );

  it.each(['not', 'enum'] as const)(
    'checks full cross-page %s constraints even when projected inputs are unchanged',
    async keyword => {
      const allowed = { answer: 'valid', mode: 'allowed' };
      const constraints = {
        not: {
          not: {
            properties: { mode: { const: 'blocked' } },
            required: ['mode'],
          },
        },
        enum: { enum: [allowed] },
      };
      const onCreate = jest.fn();
      await renderInTestApp(
        <SecretsContextProvider>
          <Stepper
            manifest={{
              title: 'Cross-page constraints',
              steps: [
                {
                  title: 'Answer',
                  schema: {
                    type: 'object',
                    properties: { answer: { type: 'string' } },
                    ...constraints[keyword],
                  },
                },
                {
                  title: 'Mode',
                  schema: { properties: { mode: { type: 'string' } } },
                },
              ],
            }}
            initialState={allowed}
            extensions={[]}
            onCreate={onCreate}
          />
        </SecretsContextProvider>,
      );
      fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      fireEvent.change(await screen.findByRole('textbox', { name: 'mode' }), {
        target: { value: 'blocked' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Review' }));
      expect(
        await screen.findByRole('textbox', { name: 'answer' }),
      ).toHaveValue('valid');
      expect(
        await screen.findAllByText(
          keyword === 'not'
            ? /matched "not" schema/i
            : /does not match any of/i,
        ),
      ).not.toHaveLength(0);
      expect(
        screen.queryByRole('button', { name: 'Create' }),
      ).not.toBeInTheDocument();
      expect(onCreate).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole('button', { name: 'Mode, Step 2' }));
      fireEvent.change(await screen.findByRole('textbox', { name: 'mode' }), {
        target: { value: 'allowed' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Review' }));
      fireEvent.click(await screen.findByRole('button', { name: 'Create' }));
      await waitFor(() => expect(onCreate).toHaveBeenCalledWith(allowed));
    },
  );

  it('interrupts validation when the manifest reveals a page and still requires its visit', async () => {
    let finish!: () => void;
    const pending = new Promise<void>(resolve => {
      finish = resolve;
    });
    const validate = jest
      .fn()
      .mockImplementationOnce(async (_value, errors) => {
        await pending;
        errors.addError('Old manifest failure');
      });
    const onCreate = jest.fn();
    const Current = ({ formData }: FieldExtensionComponentProps<string>) => (
      <input aria-label="Current value" value={formData ?? ''} readOnly />
    );
    const manifest: TemplateParameterSchema = {
      title: 'Revealed page',
      steps: [
        {
          title: 'Earlier',
          when: false,
          schema: {
            required: ['earlier'],
            properties: { earlier: { type: 'string' } },
          },
        },
        {
          title: 'Current',
          schema: {
            properties: { current: { type: 'string', 'ui:field': 'Current' } },
          },
        },
      ],
    };
    const extensions = [
      { name: 'Current', component: Current, validation: validate },
    ];
    const renderStepper = (definition: TemplateParameterSchema) => (
      <SecretsContextProvider>
        <Stepper
          manifest={definition}
          initialState={{ earlier: 'prefilled', current: 'value' }}
          extensions={extensions}
          onCreate={onCreate}
        />
      </SecretsContextProvider>
    );
    const { rerender } = await renderInTestApp(renderStepper(manifest));
    fireEvent.click(screen.getByRole('button', { name: 'Review' }));
    await screen.findByRole('progressbar');
    rerender(
      renderStepper({
        ...manifest,
        steps: [{ ...manifest.steps[0], when: true }, manifest.steps[1]],
      }),
    );
    expect(
      await screen.findByText(/form changed during validation/),
    ).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Review' })).toBeEnabled();
    await act(async () => {
      finish();
      await pending;
    });
    expect(screen.queryByText('Old manifest failure')).not.toBeInTheDocument();
    expect(onCreate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Review' }));
    expect(await screen.findByRole('textbox', { name: 'earlier' })).toHaveValue(
      'prefilled',
    );
    expect(
      screen.queryByRole('button', { name: 'Create' }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Create' }));
    await waitFor(() =>
      expect(onCreate).toHaveBeenCalledWith({
        earlier: 'prefilled',
        current: 'value',
      }),
    );
    expect(validate).toHaveBeenCalledTimes(2);
  });

  it('checks several cross-page validators without a navigation cycle', async () => {
    const onCreate = jest.fn();
    const validate = jest.fn(
      async (
        _value: unknown,
        errors: FieldValidation,
        context: { formData: JsonObject },
      ) => {
        if (context.formData.context !== 'approved')
          errors.addError('Fix the context');
      },
    );
    const Field = ({ formData }: FieldExtensionComponentProps<string>) => (
      <input aria-label="Validated value" value={formData ?? ''} readOnly />
    );
    await renderInTestApp(
      <SecretsContextProvider>
        <Stepper
          manifest={{
            title: 'Cross-page checks',
            steps: [
              {
                title: 'First',
                schema: {
                  properties: {
                    first: { type: 'string', 'ui:field': 'Checked' },
                  },
                },
              },
              {
                title: 'Second',
                schema: {
                  properties: {
                    second: { type: 'string', 'ui:field': 'Checked' },
                  },
                },
              },
              {
                title: 'Context',
                schema: {
                  properties: {
                    context: { type: 'string' },
                    note: { type: 'string' },
                  },
                },
              },
            ],
          }}
          initialState={{ first: 'one', second: 'two', context: 'approved' }}
          extensions={[
            { name: 'Checked', component: Field, validation: validate },
          ]}
          onCreate={onCreate}
        />
      </SecretsContextProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await screen.findByRole('button', { name: 'Back' });
    await waitFor(() => expect(validate).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.change(await screen.findByRole('textbox', { name: 'note' }), {
      target: { value: 'changed' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Review' }));
    await screen.findByRole('button', { name: 'Create' });
    expect(validate).toHaveBeenCalledTimes(4);
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    fireEvent.change(await screen.findByRole('textbox', { name: 'context' }), {
      target: { value: 'blocked' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Review' }));
    expect(await screen.findAllByText('Fix the context')).not.toHaveLength(0);
    expect(
      screen.queryByRole('button', { name: 'Create' }),
    ).not.toBeInTheDocument();
    expect(onCreate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Context, Step 3' }));
    fireEvent.change(await screen.findByRole('textbox', { name: 'context' }), {
      target: { value: 'approved' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'note' }), {
      target: { value: 'fixed' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Review' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Create' }));
    await waitFor(() =>
      expect(onCreate).toHaveBeenCalledWith({
        first: 'one',
        second: 'two',
        context: 'approved',
        note: 'fixed',
      }),
    );
  });

  it.each(['{Enter}', ' '])(
    'recovers from failed context validation using %s to reach a later page',
    async key => {
      const user = userEvent.setup();
      const onCreate = jest.fn();
      const validate = jest.fn(
        async (
          _value: unknown,
          errors: FieldValidation,
          context: { formData: JsonObject },
        ) => {
          if (context.formData.context !== 'approved')
            errors.addError('Context is not approved');
        },
      );
      const Custom = ({ formData }: FieldExtensionComponentProps<string>) => (
        <input aria-label="Name" value={formData ?? ''} readOnly />
      );
      await renderInTestApp(
        <SecretsContextProvider>
          <Stepper
            manifest={{
              title: 'Context validation',
              steps: [
                {
                  title: 'Name',
                  schema: {
                    properties: {
                      name: { type: 'string', 'ui:field': 'Custom' },
                    },
                  },
                },
                {
                  title: 'Context',
                  schema: { properties: { context: { type: 'string' } } },
                },
              ],
            }}
            initialState={{ name: 'existing', context: 'approved' }}
            extensions={[
              { name: 'Custom', component: Custom, validation: validate },
            ]}
            onCreate={onCreate}
          />
        </SecretsContextProvider>,
      );
      // Pages that have not been visited are still reached through validation.
      expect(
        screen.getByRole('button', { name: 'Context, Step 2' }),
      ).toBeDisabled();
      fireEvent.click(screen.getByLabelText('Context, Step 2'));
      expect(screen.getByRole('textbox', { name: 'Name' })).toBeInTheDocument();
      expect(
        screen.queryByRole('textbox', { name: 'context' }),
      ).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      fireEvent.change(
        await screen.findByRole('textbox', { name: 'context' }),
        {
          target: { value: 'blocked' },
        },
      );
      fireEvent.click(screen.getByRole('button', { name: 'Review' }));
      await screen.findByRole('textbox', { name: 'Name' });
      expect(
        await screen.findAllByText('Context is not approved'),
      ).not.toHaveLength(0);
      expect(validate).toHaveBeenCalledTimes(2);
      expect(onCreate).not.toHaveBeenCalled();
      await user.tab();
      const contextButton = screen.getByRole('button', {
        name: 'Context, Step 2',
      });
      expect(contextButton).toHaveFocus();
      await user.keyboard(key);
      const context = await screen.findByRole('textbox', { name: 'context' });
      expect(context).toHaveValue('blocked');
      expect(
        screen.queryByText('Context is not approved'),
      ).not.toBeInTheDocument();
      // Automatic checking still blocks review until the later input is fixed.
      fireEvent.click(screen.getByRole('button', { name: 'Review' }));
      await screen.findByRole('textbox', { name: 'Name' });
      expect(
        screen.queryByRole('button', { name: 'Create' }),
      ).not.toBeInTheDocument();
      act(() =>
        screen.getByRole('button', { name: 'Context, Step 2' }).focus(),
      );
      await user.keyboard(key);
      fireEvent.change(
        await screen.findByRole('textbox', { name: 'context' }),
        {
          target: { value: 'approved' },
        },
      );
      fireEvent.click(screen.getByRole('button', { name: 'Review' }));
      // Successful context validation does not require another Name-page visit.
      fireEvent.click(await screen.findByRole('button', { name: 'Create' }));
      await waitFor(() =>
        expect(onCreate).toHaveBeenCalledWith({
          name: 'existing',
          context: 'approved',
        }),
      );
      // A later failure supersedes the old success, even after restoring its context.
      expect(validate).toHaveBeenCalledTimes(4);
    },
  );

  it.each(['if.required', 'allOf', '$ref'] as const)(
    'revalidates constraints changed through %s by a later page',
    async composition => {
      const onCreate = jest.fn();
      const condition = {
        if:
          composition === 'if.required'
            ? { required: ['mode'] }
            : { properties: { mode: { const: 'strict' } }, required: ['mode'] },
        then: {
          properties: { answer: { minLength: 8 } },
          required: ['answer'],
        },
      };
      const compositions = {
        'if.required': condition,
        allOf: { allOf: [condition] },
        $ref: {
          definitions: { conditional: condition },
          $ref: '#/definitions/conditional',
        },
      };
      const composed = compositions[composition];
      await renderInTestApp(
        <SecretsContextProvider>
          <Stepper
            manifest={{
              title: 'Conditional constraints',
              steps: [
                {
                  title: 'Answer',
                  schema: {
                    type: 'object',
                    properties: { answer: { type: 'string' } },
                    ...composed,
                  },
                },
                {
                  title: 'Mode',
                  schema: { properties: { mode: { type: 'string' } } },
                },
              ],
            }}
            initialState={{
              answer: 'short',
              ...(composition === 'if.required' ? {} : { mode: 'relaxed' }),
            }}
            extensions={[]}
            onCreate={onCreate}
          />
        </SecretsContextProvider>,
      );
      fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      fireEvent.change(await screen.findByRole('textbox', { name: 'mode' }), {
        target: { value: 'strict' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Review' }));
      const answer = await screen.findByRole('textbox', { name: /answer/ });
      expect(answer).toHaveValue('short');
      fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      expect(
        await screen.findAllByText(/String is too short .*< 8/),
      ).not.toHaveLength(0);
      expect(onCreate).not.toHaveBeenCalled();
      fireEvent.change(answer, { target: { value: 'long enough' } });
      fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      // The intervening page is already valid; recovery goes straight to review.
      fireEvent.click(await screen.findByRole('button', { name: 'Create' }));
      await waitFor(() =>
        expect(onCreate).toHaveBeenCalledWith({
          answer: 'long enough',
          mode: 'strict',
        }),
      );
    },
  );

  it.each(['insert', 'reorder', 'schema'])(
    'revalidates steps after a manifest %s while review is open',
    async change => {
      const onCreate = jest.fn();
      const validateFirst = jest.fn();
      const manifest: TemplateParameterSchema = {
        title: 'Changing definitions',
        steps: [
          {
            title: 'First',
            schema: {
              properties: { shared: { type: 'string', 'ui:field': 'Shared' } },
            },
          },
          {
            title: 'Last',
            schema: { properties: { last: { type: 'string' } } },
          },
        ],
      };
      const Shared = ({
        formData,
        onChange,
      }: FieldExtensionComponentProps<string>) => (
        <input
          aria-label="Shared"
          value={formData ?? ''}
          onChange={event => onChange(event.target.value)}
        />
      );
      const renderStepper = (current: TemplateParameterSchema) => (
        <SecretsContextProvider>
          <Stepper
            manifest={current}
            initialState={{ shared: 'approved' }}
            extensions={[
              { name: 'Shared', component: Shared, validation: validateFirst },
            ]}
            onCreate={onCreate}
          />
        </SecretsContextProvider>
      );
      const { rerender } = await renderInTestApp(renderStepper(manifest));
      fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      await screen.findByRole('textbox', { name: 'last' });
      fireEvent.click(screen.getByRole('button', { name: 'Review' }));
      await screen.findByRole('button', { name: 'Create' });
      validateFirst.mockClear();
      const required = {
        title: 'Required',
        schema: {
          required: ['newValue'],
          properties: { newValue: { type: 'string' } },
        },
      };
      const replacements: Record<string, TemplateParameterSchema['steps']> = {
        insert: [required, ...manifest.steps],
        reorder: [manifest.steps[1], manifest.steps[0]],
        schema: [
          {
            ...manifest.steps[0],
            schema: { ...manifest.steps[0].schema, ...required.schema },
          },
          manifest.steps[1],
        ],
      };
      rerender(renderStepper({ ...manifest, steps: replacements[change] }));
      if (change === 'insert') {
        await screen.findByRole('textbox', { name: 'last' });
        fireEvent.click(screen.getByRole('button', { name: 'Review' }));
      } else {
        fireEvent.click(screen.getByRole('button', { name: 'Create' }));
      }
      if (change === 'reorder') {
        fireEvent.click(await screen.findByRole('button', { name: 'Next' }));
        await screen.findByRole('textbox', { name: 'Shared' });
        fireEvent.click(screen.getByRole('button', { name: 'Review' }));
        await screen.findByRole('button', { name: 'Create' });
      } else {
        const input = await screen.findByRole('textbox', { name: 'newValue' });
        fireEvent.click(screen.getByRole('button', { name: 'Next' }));
        await screen.findByRole('textbox', { name: 'newValue' });
        fireEvent.change(input, { target: { value: 'configured' } });
      }
      expect(validateFirst).toHaveBeenCalledTimes(change === 'reorder' ? 1 : 0);
      expect(onCreate).not.toHaveBeenCalled();
    },
  );

  it('revalidates custom fields after shared inputs or other form context changes', async () => {
    const onCreate = jest.fn();
    const validateShared = jest.fn(
      async (value: unknown, errors: FieldValidation) => {
        if (value !== 'approved')
          errors.addError('Shared value must be approved');
      },
    );
    const Shared = ({
      formData,
      onChange,
    }: FieldExtensionComponentProps<string>) => (
      <input
        aria-label="Shared"
        value={formData ?? ''}
        onChange={event => onChange(event.target.value)}
      />
    );
    await renderInTestApp(
      <SecretsContextProvider>
        <Stepper
          manifest={{
            title: 'Shared inputs',
            steps: [
              {
                title: 'Validate shared',
                schema: {
                  properties: {
                    shared: { type: 'string', 'ui:field': 'Shared' },
                  },
                },
              },
              {
                title: 'Edit shared',
                schema: {
                  properties: {
                    shared: { type: 'string' },
                    unrelated: { type: 'string' },
                  },
                },
              },
            ],
          }}
          initialState={{ shared: 'approved' }}
          extensions={[
            { name: 'Shared', component: Shared, validation: validateShared },
          ]}
          onCreate={onCreate}
        />
      </SecretsContextProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.change(
      await screen.findByRole('textbox', { name: 'unrelated' }),
      { target: { value: 'other' } },
    );
    fireEvent.click(screen.getByRole('button', { name: 'Review' }));
    // A context-only change is checked without sending the user back.
    await screen.findByRole('button', { name: 'Create' });
    expect(validateShared).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    fireEvent.change(await screen.findByRole('textbox', { name: 'shared' }), {
      target: { value: 'invalid' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Review' }));
    await screen.findByRole('textbox', { name: 'Shared' });
    expect(
      screen.queryByRole('button', { name: 'Create' }),
    ).not.toBeInTheDocument();
    expect(
      await screen.findAllByText('Shared value must be approved'),
    ).not.toHaveLength(0);
    expect(onCreate).not.toHaveBeenCalled();
    fireEvent.change(screen.getByRole('textbox', { name: 'Shared' }), {
      target: { value: 'approved' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Create' }));
    await waitFor(() =>
      expect(onCreate).toHaveBeenCalledWith({
        shared: 'approved',
        unrelated: 'other',
      }),
    );
  });

  it.each([false, true])(
    'validates a newly revealed earlier step before review (previously validated: %s)',
    async previouslyValidated => {
      const onCreate = jest.fn();
      const validateEarlier = jest.fn(
        async (value: unknown, errors: FieldValidation) => {
          if (value !== 'approved') {
            errors.addError('Enter approved value');
          }
        },
      );
      const EarlierField = ({
        formData,
        onChange,
      }: FieldExtensionComponentProps<string>) => (
        <input
          aria-label="Earlier value"
          value={formData ?? ''}
          onChange={event => onChange(event.target.value || undefined)}
        />
      );
      const manifest: TemplateParameterSchema = {
        title: 'Required earlier step',
        steps: [
          {
            title: 'Earlier',
            when: '${{ parameters.enabled }}',
            schema: {
              required: ['earlier'],
              properties: {
                earlier: { type: 'string', 'ui:field': 'Earlier' },
              },
            },
          },
          {
            title: 'Current',
            schema: { properties: { enabled: { type: 'boolean' } } },
          },
        ],
      };
      await renderInTestApp(
        <SecretsContextProvider>
          <Stepper
            manifest={manifest}
            extensions={[
              {
                name: 'Earlier',
                component: EarlierField,
                validation: validateEarlier,
              },
            ]}
            initialState={{
              enabled: previouslyValidated,
              ...(previouslyValidated ? { earlier: 'approved' } : {}),
            }}
            onCreate={onCreate}
          />
        </SecretsContextProvider>,
      );
      if (previouslyValidated) {
        fireEvent.click(screen.getByRole('button', { name: 'Next' }));
        fireEvent.click(
          await screen.findByRole('checkbox', { name: 'enabled' }),
        );
      }
      validateEarlier.mockClear();
      fireEvent.click(screen.getByRole('checkbox', { name: 'enabled' }));
      expect(
        screen.queryByRole('textbox', { name: 'Earlier value' }),
      ).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Review' }));
      const earlier = await screen.findByRole('textbox', {
        name: 'Earlier value',
      });
      expect(
        screen.queryByRole('button', { name: 'Create' }),
      ).not.toBeInTheDocument();
      fireEvent.change(earlier, { target: { value: 'temporary' } });
      fireEvent.change(earlier, { target: { value: '' } });
      fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      expect(
        await screen.findAllByText(/required property "earlier"/),
      ).not.toHaveLength(0);
      expect(validateEarlier).not.toHaveBeenCalled();
      expect(onCreate).not.toHaveBeenCalled();
      fireEvent.change(earlier, { target: { value: 'invalid' } });
      fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      expect(
        await screen.findAllByText(/Enter approved value/),
      ).not.toHaveLength(0);
      expect(validateEarlier).toHaveBeenCalled();
      expect(
        screen.queryByRole('button', { name: 'Create' }),
      ).not.toBeInTheDocument();
      fireEvent.change(earlier, { target: { value: 'approved' } });
      fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      fireEvent.click(await screen.findByRole('button', { name: 'Create' }));
      await waitFor(() =>
        expect(onCreate).toHaveBeenCalledWith({
          enabled: true,
          earlier: 'approved',
        }),
      );
    },
  );

  it.each([false, true])(
    'keeps the displayed cursor when an earlier step is revealed (self hiding: %s)',
    async selfHiding => {
      const manifest: TemplateParameterSchema = {
        title: 'Cursor',
        steps: [
          {
            title: 'Earlier',
            when: '${{ parameters.enabled }}',
            schema: {
              properties: selfHiding
                ? { enabled: { type: 'boolean' } }
                : { earlier: { type: 'string' } },
            },
          },
          {
            title: 'Current',
            schema: { properties: { enabled: { type: 'boolean' } } },
          },
        ],
      };
      await renderInTestApp(
        <SecretsContextProvider>
          <Stepper
            manifest={manifest}
            extensions={[]}
            initialState={{ enabled: selfHiding }}
            onCreate={jest.fn()}
          />
        </SecretsContextProvider>,
      );
      if (selfHiding) {
        fireEvent.click(screen.getByRole('checkbox', { name: 'enabled' }));
      }
      expect(
        screen.getByRole('button', { name: 'Review' }),
      ).toBeInTheDocument();
      fireEvent.click(screen.getByRole('checkbox', { name: 'enabled' }));
      expect(
        screen.getByRole('button', { name: 'Review' }),
      ).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Back' }));
      expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
    },
  );

  it('visits a pending earlier step when the current step hides itself', async () => {
    const onCreate = jest.fn();
    await renderInTestApp(
      <SecretsContextProvider>
        <Stepper
          manifest={{
            title: 'Mutually exclusive steps',
            steps: [
              {
                title: 'Earlier',
                when: '${{ parameters.enabled }}',
                schema: {
                  required: ['earlier'],
                  properties: {
                    earlier: { type: 'string' },
                    enabled: { type: 'boolean', 'ui:widget': 'hidden' },
                  },
                },
              },
              {
                title: 'Current',
                when: '${{ not parameters.enabled }}',
                schema: {
                  properties: { enabled: { type: 'boolean' } },
                },
              },
            ],
          }}
          initialState={{ enabled: false }}
          extensions={[]}
          onCreate={onCreate}
        />
      </SecretsContextProvider>,
    );
    fireEvent.click(screen.getByRole('checkbox', { name: 'enabled' }));
    const earlier = await screen.findByRole('textbox', { name: /earlier/ });
    expect(
      screen.queryByRole('button', { name: 'Create' }),
    ).not.toBeInTheDocument();
    expect(onCreate).not.toHaveBeenCalled();
    fireEvent.change(earlier, { target: { value: 'configured' } });
    fireEvent.click(screen.getByRole('button', { name: 'Review' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Create' }));
    await waitFor(() =>
      expect(onCreate).toHaveBeenCalledWith({
        enabled: true,
        earlier: 'configured',
      }),
    );
  });

  it('rechecks a visited page before review when the final page hides itself', async () => {
    const onCreate = jest.fn();
    await renderInTestApp(
      <SecretsContextProvider>
        <Stepper
          manifest={{
            title: 'Conditional final page',
            steps: [
              {
                title: 'Details',
                schema: {
                  properties: { name: { type: 'string' } },
                },
              },
              {
                title: 'Optional',
                when: '${{ parameters.enabled }}',
                schema: {
                  properties: { enabled: { type: 'boolean' } },
                },
              },
            ],
          }}
          initialState={{ enabled: true, name: 'example' }}
          extensions={[]}
          onCreate={onCreate}
        />
      </SecretsContextProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(await screen.findByRole('checkbox', { name: 'enabled' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Create' }));
    expect(onCreate).toHaveBeenCalledWith({ name: 'example' });
  });

  it('stays on review after the last step hides itself', async () => {
    const onCreate = jest.fn();
    const manifest: TemplateParameterSchema = {
      title: 'Review cursor',
      steps: [
        {
          title: 'Optional',
          when: '${{ parameters.enabled }}',
          schema: {
            properties: { enabled: { type: 'boolean' } },
          },
        },
      ],
    };
    const { rerender } = await renderInTestApp(
      <SecretsContextProvider>
        <Stepper
          manifest={manifest}
          initialState={{ enabled: true }}
          extensions={[]}
          onCreate={onCreate}
        />
      </SecretsContextProvider>,
    );
    fireEvent.click(screen.getByRole('checkbox', { name: 'enabled' }));
    expect(
      await screen.findByRole('button', { name: 'Create' }),
    ).toBeInTheDocument();
    const revealedManifest = {
      ...manifest,
      steps: [
        {
          title: 'Optional',
          schema: { properties: { enabled: { type: 'boolean' } } },
        },
      ],
    };
    rerender(
      <SecretsContextProvider>
        <Stepper
          manifest={revealedManifest}
          extensions={[]}
          onCreate={onCreate}
        />
      </SecretsContextProvider>,
    );
    expect(screen.getByRole('button', { name: 'Create' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Create' }));
    expect(
      await screen.findByRole('checkbox', { name: 'enabled' }),
    ).toBeInTheDocument();
    expect(onCreate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Review' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Create' }));
    await waitFor(() =>
      expect(onCreate).toHaveBeenCalledWith({ enabled: false }),
    );
  });

  it('should render the step titles for each step of the manifest', async () => {
    const manifest: TemplateParameterSchema = {
      steps: [
        { title: 'Step 1', schema: { properties: {} } },
        { title: 'Step 2', schema: { properties: {} } },
      ],
      title: 'React JSON Schema Form Test',
    };

    const { getByText } = await renderInTestApp(
      <SecretsContextProvider>
        <Stepper manifest={manifest} extensions={[]} onCreate={jest.fn()} />
      </SecretsContextProvider>,
    );

    for (const step of manifest.steps) {
      expect(getByText(step.title)).toBeInTheDocument();
    }
  });

  it('should render next / review button', async () => {
    const manifest: TemplateParameterSchema = {
      steps: [
        { title: 'Step 1', schema: { properties: {} } },
        { title: 'Step 2', schema: { properties: {} } },
      ],
      title: 'React JSON Schema Form Test',
    };

    const { getByRole } = await renderInTestApp(
      <SecretsContextProvider>
        <Stepper manifest={manifest} extensions={[]} onCreate={jest.fn()} />
      </SecretsContextProvider>,
    );

    expect(getByRole('button', { name: 'Next' })).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(getByRole('button', { name: 'Next' }));
    });

    expect(getByRole('button', { name: 'Review' })).toBeInTheDocument();
  });

  it('should remember the state of the form when cycling through the pages', async () => {
    const manifest: TemplateParameterSchema = {
      steps: [
        {
          title: 'Step 1',
          schema: {
            properties: {
              name: {
                type: 'string',
              },
            },
          },
        },
        {
          title: 'Step 2',
          schema: {
            properties: {
              description: {
                type: 'string',
              },
            },
          },
        },
      ],
      title: 'React JSON Schema Form Test',
    };

    const { getByRole } = await renderInTestApp(
      <SecretsContextProvider>
        <Stepper manifest={manifest} extensions={[]} onCreate={jest.fn()} />
      </SecretsContextProvider>,
    );

    await act(async () => {
      fireEvent.change(getByRole('textbox', { name: 'name' }), {
        target: { value: 'im a test value' },
      });
      fireEvent.click(getByRole('button', { name: 'Next' }));
    });

    await act(async () => {
      fireEvent.click(getByRole('button', { name: 'Back' }));
    });

    expect(getByRole('textbox', { name: 'name' })).toHaveValue(
      'im a test value',
    );
  });

  it('should remember the state of the form when cycling through the pages by directly clicking on the step labels', async () => {
    const manifest: TemplateParameterSchema = {
      steps: [
        {
          title: 'Step 1',
          schema: {
            properties: {
              name: {
                type: 'string',
              },
            },
          },
        },
        {
          title: 'Step 2',
          schema: {
            properties: {
              description: {
                type: 'string',
              },
            },
          },
        },
      ],
      title: 'React JSON Schema Form Test',
    };

    const { getByRole, getByLabelText } = await renderInTestApp(
      <SecretsContextProvider>
        <Stepper manifest={manifest} extensions={[]} onCreate={jest.fn()} />
      </SecretsContextProvider>,
    );

    await act(async () => {
      fireEvent.change(getByRole('textbox', { name: 'name' }), {
        target: { value: 'im a test value' },
      });
      fireEvent.click(getByRole('button', { name: 'Next' }));
    });

    await act(async () => {
      fireEvent.click(getByLabelText('Step 1'));
    });

    expect(getByRole('textbox', { name: 'name' })).toHaveValue(
      'im a test value',
    );
  });

  it('should omit properties that are no longer pertinent to the current step', async () => {
    const manifest: TemplateParameterSchema = {
      title: 'Conditional Input Form',
      steps: [
        {
          title: 'Conditional Input step',
          schema: {
            type: 'object',
            properties: {
              moreInfo: {
                type: 'boolean',
                title: 'More info',
              },
            },
            dependencies: {
              moreInfo: {
                oneOf: [
                  {
                    properties: {
                      moreInfo: {
                        const: true,
                      },
                      description: {
                        type: 'string',
                        title: 'Description',
                      },
                    },
                    required: ['description'],
                  },
                  {
                    properties: {
                      moreInfo: {
                        not: {
                          const: true,
                        },
                      },
                    },
                  },
                ],
              },
            },
          },
        },
      ],
    };

    const onCreate = jest.fn();

    const { getByRole, queryByRole } = await renderInTestApp(
      <SecretsContextProvider>
        <Stepper
          manifest={manifest}
          onCreate={onCreate}
          extensions={[]}
          formProps={{ omitExtraData: true, liveOmit: true }}
        />
      </SecretsContextProvider>,
    );

    await act(async () => {
      fireEvent.click(getByRole('checkbox', { name: 'More info' }));
      fireEvent.change(getByRole('textbox', { name: 'Description' }), {
        target: { value: 'My Test Description' },
      });
      fireEvent.click(getByRole('button', { name: 'Review' }));
    });

    expect(
      getByRole('cell', { name: 'My Test Description' }),
    ).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(getByRole('button', { name: 'Back' }));
    });

    await act(async () => {
      fireEvent.click(getByRole('checkbox', { name: 'More info' }));
      fireEvent.click(getByRole('button', { name: 'Review' }));
    });

    expect(
      queryByRole('cell', { name: 'My Test Description' }),
    ).not.toBeInTheDocument();

    await act(async () => {
      fireEvent.click(getByRole('button', { name: 'Create' }));
    });

    expect(onCreate).toHaveBeenCalledWith({ moreInfo: false });
  });

  it('should omit inactive oneOf dependency branch values on review and submit when omitExtraData is enabled', async () => {
    const manifest: TemplateParameterSchema = {
      title: 'OneOf Dependencies Form',
      steps: [
        {
          title: 'Choose type',
          schema: {
            type: 'object',
            properties: {
              type: {
                type: 'string',
                title: 'Type',
                enum: ['a', 'b'],
              },
            },
            dependencies: {
              type: {
                oneOf: [
                  {
                    properties: {
                      type: { const: 'a' },
                      a_only_field: {
                        type: 'string',
                        title: 'A Only Field',
                      },
                    },
                  },
                  {
                    properties: {
                      type: { const: 'b' },
                      b_only_field: {
                        type: 'string',
                        title: 'B Only Field',
                      },
                    },
                  },
                ],
              },
            },
          },
        },
      ],
    };

    const onCreate = jest.fn();

    const { getByRole, queryByRole } = await renderInTestApp(
      <SecretsContextProvider>
        <Stepper
          manifest={manifest}
          onCreate={onCreate}
          extensions={[]}
          formProps={{ omitExtraData: true }}
        />
      </SecretsContextProvider>,
    );

    await act(async () => {
      fireEvent.mouseDown(getByRole('button', { name: /Type/ }));
    });
    await act(async () => {
      fireEvent.click(getByRole('option', { name: 'a' }));
    });
    await act(async () => {
      fireEvent.change(getByRole('textbox', { name: 'A Only Field' }), {
        target: { value: 'from-a' },
      });
    });

    // Without liveOmit, toggling a -> b -> a before submitting keeps a_only_field
    await act(async () => {
      fireEvent.mouseDown(getByRole('button', { name: /Type/ }));
    });
    await act(async () => {
      fireEvent.click(getByRole('option', { name: 'b' }));
    });
    await act(async () => {
      fireEvent.mouseDown(getByRole('button', { name: /Type/ }));
    });
    await act(async () => {
      fireEvent.click(getByRole('option', { name: 'a' }));
    });
    expect(getByRole('textbox', { name: 'A Only Field' })).toHaveValue(
      'from-a',
    );

    // Switching back to b and submitting omits a_only_field on review & create
    await act(async () => {
      fireEvent.mouseDown(getByRole('button', { name: /Type/ }));
    });
    await act(async () => {
      fireEvent.click(getByRole('option', { name: 'b' }));
    });
    await act(async () => {
      fireEvent.click(getByRole('button', { name: 'Review' }));
    });

    expect(queryByRole('cell', { name: 'from-a' })).not.toBeInTheDocument();

    await act(async () => {
      fireEvent.click(getByRole('button', { name: 'Create' }));
    });

    expect(onCreate).toHaveBeenCalledWith({ type: 'b' });
  });

  it('should preserve other steps values when omitting extra data in multi-step forms', async () => {
    const manifest: TemplateParameterSchema = {
      title: 'Multi-step Conditional Form',
      steps: [
        {
          title: 'Step 1',
          schema: {
            type: 'object',
            properties: {
              step1Field: {
                type: 'string',
                title: 'Step 1 Field',
              },
              step1Config: {
                type: 'object',
                properties: {
                  step1Only: {
                    type: 'string',
                    title: 'Config Step 1',
                  },
                },
              },
            },
          },
        },
        {
          title: 'Step 2',
          schema: {
            type: 'object',
            properties: {
              moreInfo: {
                type: 'boolean',
                title: 'More info',
              },
              config: {
                type: 'object',
                properties: {
                  enableNested: {
                    type: 'boolean',
                    title: 'Enable Nested',
                  },
                },
                dependencies: {
                  enableNested: {
                    oneOf: [
                      {
                        properties: {
                          enableNested: { const: true },
                          step2Only: {
                            type: 'string',
                            title: 'Config Step 2',
                          },
                        },
                      },
                      {
                        properties: {
                          enableNested: { not: { const: true } },
                        },
                      },
                    ],
                  },
                },
              },
            },
            dependencies: {
              moreInfo: {
                oneOf: [
                  {
                    properties: {
                      moreInfo: { const: true },
                      description: {
                        type: 'string',
                        title: 'Description',
                      },
                    },
                  },
                  {
                    properties: {
                      moreInfo: { not: { const: true } },
                    },
                  },
                ],
              },
            },
          },
        },
        {
          title: 'Conditional Followup',
          when: '${{ parameters.description }}',
          schema: {
            type: 'object',
            properties: {
              followup: {
                type: 'string',
                title: 'Followup',
              },
            },
          },
        },
      ],
    };

    const onCreate = jest.fn();

    const { getByRole, queryByText, queryByRole } = await renderInTestApp(
      <SecretsContextProvider>
        <Stepper
          manifest={manifest}
          onCreate={onCreate}
          extensions={[]}
          formProps={{ omitExtraData: true, liveOmit: true }}
        />
      </SecretsContextProvider>,
    );

    await act(async () => {
      fireEvent.change(getByRole('textbox', { name: 'Step 1 Field' }), {
        target: { value: 'keep-me' },
      });
      fireEvent.change(getByRole('textbox', { name: 'Config Step 1' }), {
        target: { value: 'keep-nested' },
      });
      fireEvent.click(getByRole('button', { name: 'Next' }));
    });

    await act(async () => {
      fireEvent.click(getByRole('checkbox', { name: 'More info' }));
      fireEvent.change(getByRole('textbox', { name: 'Description' }), {
        target: { value: 'temp-desc' },
      });
      fireEvent.click(getByRole('checkbox', { name: 'Enable Nested' }));
      fireEvent.change(getByRole('textbox', { name: 'Config Step 2' }), {
        target: { value: 'drop-nested' },
      });
    });

    expect(screen.getByText('Conditional Followup')).toBeInTheDocument();

    // Uncheck both conditional branches on Step 2
    await act(async () => {
      fireEvent.click(getByRole('checkbox', { name: 'More info' }));
      fireEvent.click(getByRole('checkbox', { name: 'Enable Nested' }));
    });

    expect(queryByText('Conditional Followup')).not.toBeInTheDocument();

    await act(async () => {
      fireEvent.click(getByRole('button', { name: 'Review' }));
    });

    expect(getByRole('cell', { name: 'keep-me' })).toBeInTheDocument();
    expect(getByRole('cell', { name: 'keep-nested' })).toBeInTheDocument();
    expect(queryByRole('cell', { name: 'temp-desc' })).not.toBeInTheDocument();
    expect(
      queryByRole('cell', { name: 'drop-nested' }),
    ).not.toBeInTheDocument();

    await act(async () => {
      fireEvent.click(getByRole('button', { name: 'Create' }));
    });

    expect(onCreate).toHaveBeenCalledWith({
      step1Field: 'keep-me',
      step1Config: {
        step1Only: 'keep-nested',
      },
      moreInfo: false,
      config: {
        enableNested: false,
      },
    });
  });

  it('should keep inactive branch data by default when omitExtraData is not set', async () => {
    const manifest: TemplateParameterSchema = {
      title: 'Default Non-Omit Form',
      steps: [
        {
          title: 'Conditional Input step',
          schema: {
            type: 'object',
            properties: {
              moreInfo: {
                type: 'boolean',
                title: 'More info',
              },
            },
            dependencies: {
              moreInfo: {
                oneOf: [
                  {
                    properties: {
                      moreInfo: { const: true },
                      description: {
                        type: 'string',
                        title: 'Description',
                      },
                    },
                  },
                  {
                    properties: {
                      moreInfo: { not: { const: true } },
                    },
                  },
                ],
              },
            },
          },
        },
      ],
    };

    const onCreate = jest.fn();

    const { getByRole } = await renderInTestApp(
      <SecretsContextProvider>
        <Stepper manifest={manifest} onCreate={onCreate} extensions={[]} />
      </SecretsContextProvider>,
    );

    await act(async () => {
      fireEvent.click(getByRole('checkbox', { name: 'More info' }));
      fireEvent.change(getByRole('textbox', { name: 'Description' }), {
        target: { value: 'Preserved Description' },
      });
      fireEvent.click(getByRole('checkbox', { name: 'More info' }));
      fireEvent.click(getByRole('button', { name: 'Review' }));
    });

    await act(async () => {
      fireEvent.click(getByRole('button', { name: 'Create' }));
    });

    expect(onCreate).toHaveBeenCalledWith({
      moreInfo: false,
      description: 'Preserved Description',
    });
  });

  it('should disable form edits and ignore changes while async validation is pending', async () => {
    let resolveValidation!: () => void;
    let shouldFailValidation = true;
    const LateChangeField = ({
      disabled,
      onChange,
    }: FieldExtensionComponentProps<string>) => (
      <button
        type="button"
        data-disabled={String(Boolean(disabled))}
        onClick={() => onChange('late-edit')}
      >
        Late Edit
      </button>
    );

    const manifest: TemplateParameterSchema = {
      title: 'Async Concurrent Edit Test',
      steps: [
        {
          title: 'Step 1',
          schema: {
            type: 'object',
            properties: {
              submitted: {
                type: 'string',
                title: 'Submitted Field',
              },
              lateValue: {
                type: 'string',
                default: 'initial-late',
                'ui:field': 'LateChangeField',
              },
            },
          },
        },
      ],
    };

    const onCreate = jest.fn();

    const { getByRole, queryByRole } = await renderInTestApp(
      <SecretsContextProvider>
        <Stepper
          manifest={manifest}
          onCreate={onCreate}
          extensions={[
            {
              name: 'LateChangeField',
              component: LateChangeField,
              validation: (_value, fieldValidation) =>
                new Promise<void>(resolve => {
                  resolveValidation = () => {
                    if (shouldFailValidation) {
                      fieldValidation.addError('Validation failed');
                    }
                    resolve();
                  };
                }),
            },
          ]}
        />
      </SecretsContextProvider>,
    );

    await act(async () => {
      fireEvent.change(getByRole('textbox', { name: 'Submitted Field' }), {
        target: { value: 'initial' },
      });
    });

    await act(async () => {
      fireEvent.click(getByRole('button', { name: 'Review' }));
    });

    expect(getByRole('textbox', { name: 'Submitted Field' })).toBeDisabled();
    expect(getByRole('button', { name: 'Late Edit' })).toHaveAttribute(
      'data-disabled',
      'true',
    );

    // Even if a custom field invokes onChange while validating, the edit is ignored
    await act(async () => {
      fireEvent.click(getByRole('button', { name: 'Late Edit' }));
    });

    await act(async () => {
      resolveValidation();
    });

    // After failed validation, the form re-enables and can be edited and resubmitted
    expect(
      getByRole('textbox', { name: 'Submitted Field' }),
    ).not.toBeDisabled();
    shouldFailValidation = false;

    await act(async () => {
      fireEvent.change(getByRole('textbox', { name: 'Submitted Field' }), {
        target: { value: 'updated' },
      });
      fireEvent.click(getByRole('button', { name: 'Review' }));
    });

    await act(async () => {
      resolveValidation();
    });

    expect(queryByRole('cell', { name: 'late-edit' })).not.toBeInTheDocument();

    await act(async () => {
      fireEvent.click(getByRole('button', { name: 'Create' }));
    });

    expect(onCreate).toHaveBeenCalledWith({
      submitted: 'updated',
      lateValue: 'initial-late',
    });
  });

  it('should prevent navigating back via step labels while async validation is pending', async () => {
    let resolveValidation!: () => void;
    const AsyncStep2Field = ({
      formData,
      onChange,
    }: FieldExtensionComponentProps<string>) => (
      <input
        aria-label="Step 2 Field"
        value={formData ?? ''}
        onChange={e => onChange(e.target.value)}
      />
    );

    const manifest: TemplateParameterSchema = {
      title: 'Step Label Navigation Guard Test',
      steps: [
        {
          title: 'Step 1',
          schema: {
            type: 'object',
            properties: {
              step1Value: { type: 'string', title: 'Step 1 Field' },
            },
          },
        },
        {
          title: 'Step 2',
          schema: {
            type: 'object',
            properties: {
              step2Value: {
                type: 'string',
                default: 'step2-default',
                'ui:field': 'AsyncStep2Field',
              },
            },
          },
        },
      ],
    };

    const onCreate = jest.fn();

    const { getByLabelText, getByRole, queryByRole } = await renderInTestApp(
      <SecretsContextProvider>
        <Stepper
          manifest={manifest}
          onCreate={onCreate}
          extensions={[
            {
              name: 'AsyncStep2Field',
              component: AsyncStep2Field,
              validation: () =>
                new Promise<void>(resolve => {
                  resolveValidation = resolve;
                }),
            },
          ]}
          formProps={{ omitExtraData: true }}
        />
      </SecretsContextProvider>,
    );

    await act(async () => {
      fireEvent.change(getByRole('textbox', { name: 'Step 1 Field' }), {
        target: { value: 'step1-data' },
      });
      fireEvent.click(getByRole('button', { name: 'Next' }));
    });

    await act(async () => {
      fireEvent.click(getByRole('button', { name: 'Review' }));
    });

    expect(getByLabelText('Step 1')).toBeDisabled();
    await act(async () => {
      fireEvent.click(getByLabelText('Step 1'));
    });

    // Clicking Step 1 label while validating must not navigate away from Step 2
    expect(queryByRole('textbox', { name: 'Step 1 Field' })).toBeNull();
    expect(getByRole('textbox', { name: 'Step 2 Field' })).toBeInTheDocument();

    await act(async () => {
      resolveValidation();
    });

    await act(async () => {
      fireEvent.click(getByRole('button', { name: 'Create' }));
    });

    expect(onCreate).toHaveBeenCalledWith({
      step1Value: 'step1-data',
      step2Value: 'step2-default',
    });
  });

  it('should handle recursive schemas when omitExtraData and liveOmit are enabled', async () => {
    const manifest: TemplateParameterSchema = {
      title: 'Recursive Schema Form',
      steps: [
        {
          title: 'Recursive Step',
          schema: {
            type: 'object',
            definitions: {
              Node: {
                type: 'object',
                properties: {
                  label: { type: 'string', title: 'Label' },
                  child: { $ref: '#/definitions/Node' },
                },
              },
            },
            properties: {
              node: {
                type: 'object',
                properties: {
                  label: { type: 'string', title: 'Root Label' },
                },
              },
              moreInfo: {
                type: 'boolean',
                title: 'More info',
              },
            },
            dependencies: {
              moreInfo: {
                oneOf: [
                  {
                    properties: {
                      moreInfo: { const: true },
                      extraNode: { $ref: '#/definitions/Node' },
                    },
                  },
                  {
                    properties: {
                      moreInfo: { not: { const: true } },
                    },
                  },
                ],
              },
            },
          },
        },
      ],
    };

    const onCreate = jest.fn();

    const { getByRole, queryByText } = await renderInTestApp(
      <SecretsContextProvider>
        <Stepper
          manifest={manifest}
          onCreate={onCreate}
          extensions={[]}
          initialState={{
            node: { label: 'root' },
            moreInfo: false,
            extraNode: { label: 'stale', child: { label: 'nested-stale' } },
          }}
          formProps={{ omitExtraData: true, liveOmit: true }}
        />
      </SecretsContextProvider>,
    );

    await act(async () => {
      fireEvent.click(getByRole('button', { name: 'Review' }));
    });

    expect(queryByText('stale')).not.toBeInTheDocument();
    expect(queryByText('nested-stale')).not.toBeInTheDocument();

    await act(async () => {
      fireEvent.click(getByRole('button', { name: 'Create' }));
    });

    expect(onCreate).toHaveBeenCalledWith({
      node: { label: 'root' },
      moreInfo: false,
    });
  });

  it('should drop plain type: object custom fields without additionalProperties and keep them with additionalProperties: true when omitExtraData is enabled', async () => {
    const CustomObjectField = (
      fieldProps: FieldExtensionComponentProps<Record<string, string>>,
    ) => (
      <button type="button" onClick={() => fieldProps.onChange({ foo: 'bar' })}>
        Set custom object
      </button>
    );

    const onCreatePlain = jest.fn();
    const plainRender = await renderInTestApp(
      <SecretsContextProvider>
        <Stepper
          manifest={{
            title: 'Plain Object Custom Field',
            steps: [
              {
                title: 'Step 1',
                schema: {
                  type: 'object',
                  properties: {
                    customObj: {
                      type: 'object',
                      'ui:field': 'CustomObjectField',
                    },
                  },
                },
              },
            ],
          }}
          onCreate={onCreatePlain}
          extensions={[
            { name: 'CustomObjectField', component: CustomObjectField },
          ]}
          formProps={{ omitExtraData: true }}
        />
      </SecretsContextProvider>,
    );

    await act(async () => {
      fireEvent.click(
        plainRender.getByRole('button', { name: 'Set custom object' }),
      );
    });
    await act(async () => {
      fireEvent.click(plainRender.getByRole('button', { name: 'Review' }));
    });
    expect(plainRender.queryByText('bar')).not.toBeInTheDocument();

    await act(async () => {
      fireEvent.click(plainRender.getByRole('button', { name: 'Create' }));
    });
    expect(onCreatePlain).toHaveBeenCalledWith({});
    plainRender.unmount();

    const onCreateAdditional = jest.fn();
    const additionalRender = await renderInTestApp(
      <SecretsContextProvider>
        <Stepper
          manifest={{
            title: 'AdditionalProperties Custom Field',
            steps: [
              {
                title: 'Step 1',
                schema: {
                  type: 'object',
                  properties: {
                    customObj: {
                      type: 'object',
                      additionalProperties: true,
                      'ui:field': 'CustomObjectField',
                    },
                  },
                },
              },
              {
                title: 'Step 2',
                schema: {
                  type: 'object',
                  properties: {
                    name: { type: 'string', title: 'Name' },
                  },
                },
              },
            ],
          }}
          onCreate={onCreateAdditional}
          extensions={[
            { name: 'CustomObjectField', component: CustomObjectField },
          ]}
          formProps={{ omitExtraData: true, liveOmit: true }}
        />
      </SecretsContextProvider>,
    );

    await act(async () => {
      fireEvent.click(
        additionalRender.getByRole('button', { name: 'Set custom object' }),
      );
    });
    await act(async () => {
      fireEvent.click(additionalRender.getByRole('button', { name: 'Next' }));
    });

    await act(async () => {
      fireEvent.change(
        additionalRender.getByRole('textbox', { name: 'Name' }),
        { target: { value: 'svc' } },
      );
      fireEvent.click(additionalRender.getByRole('button', { name: 'Review' }));
    });

    expect(
      additionalRender.getByRole('cell', { name: 'bar' }),
    ).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(additionalRender.getByRole('button', { name: 'Create' }));
    });

    expect(onCreateAdditional).toHaveBeenCalledWith({
      customObj: { foo: 'bar' },
      name: 'svc',
    });
  });

  it('should pass merged formData from previous steps to custom validators when omitExtraData is enabled', async () => {
    let seenFormData: JsonObject | undefined;
    const ValidatedField = (props: {
      formData?: string;
      onChange: (value: string) => void;
    }) => (
      <input
        aria-label="Component"
        value={props.formData ?? ''}
        onChange={e => props.onChange(e.target.value)}
      />
    );

    const manifest: TemplateParameterSchema = {
      title: 'Cross-Step Validation Form',
      steps: [
        {
          title: 'Step 1',
          schema: {
            type: 'object',
            properties: {
              owner: {
                type: 'string',
                title: 'Owner',
              },
            },
          },
        },
        {
          title: 'Step 2',
          schema: {
            type: 'object',
            properties: {
              component: {
                type: 'string',
                'ui:field': 'ValidatedField',
              },
            },
          },
        },
      ],
    };

    const onCreate = jest.fn();

    const { getByRole, getByText } = await renderInTestApp(
      <SecretsContextProvider>
        <Stepper
          manifest={manifest}
          onCreate={onCreate}
          extensions={[
            {
              name: 'ValidatedField',
              component: ValidatedField,
              validation: (_value, fieldValidation, context) => {
                seenFormData = context.formData;
                if (context.formData.owner !== 'team-a') {
                  fieldValidation.addError('Must belong to team-a');
                }
              },
            },
          ]}
          formProps={{ omitExtraData: true }}
        />
      </SecretsContextProvider>,
    );

    await act(async () => {
      fireEvent.change(getByRole('textbox', { name: 'Owner' }), {
        target: { value: 'team-b' },
      });
      fireEvent.click(getByRole('button', { name: 'Next' }));
    });

    await act(async () => {
      fireEvent.change(getByRole('textbox', { name: 'Component' }), {
        target: { value: 'svc' },
      });
      fireEvent.click(getByRole('button', { name: 'Review' }));
    });

    expect(seenFormData).toEqual({ owner: 'team-b', component: 'svc' });
    expect(getByText('Must belong to team-a')).toBeInTheDocument();
    expect(onCreate).not.toHaveBeenCalled();

    await act(async () => {
      fireEvent.click(getByRole('button', { name: 'Back' }));
    });

    await act(async () => {
      fireEvent.change(getByRole('textbox', { name: 'Owner' }), {
        target: { value: 'team-a' },
      });
      fireEvent.click(getByRole('button', { name: 'Next' }));
    });

    await act(async () => {
      fireEvent.click(getByRole('button', { name: 'Review' }));
    });

    expect(seenFormData).toEqual({ owner: 'team-a', component: 'svc' });

    await act(async () => {
      fireEvent.click(getByRole('button', { name: 'Create' }));
    });

    expect(onCreate).toHaveBeenCalledWith({
      owner: 'team-a',
      component: 'svc',
    });
  });

  it('should merge and overwrite nested formData correctly', async () => {
    const manifest: TemplateParameterSchema = {
      steps: [
        {
          title: 'Step 1',
          schema: {
            properties: {
              foo: {
                type: 'string',
                title: 'Foo - 1',
              },
            },
          },
        },
        {
          title: 'Step 2',
          schema: {
            properties: {
              foo: {
                type: 'string',
                title: 'Foo - 2',
              },
              bar: {
                type: 'string',
                title: 'Bar - 2',
              },
            },
          },
        },
      ],
      title: 'React JSON Schema Form Test',
    };

    const onCreate = jest.fn();

    const { getByRole } = await renderInTestApp(
      <SecretsContextProvider>
        <Stepper manifest={manifest} onCreate={onCreate} extensions={[]} />
      </SecretsContextProvider>,
    );

    await act(async () => {
      fireEvent.change(getByRole('textbox', { name: 'Foo - 1' }), {
        target: { value: 'value 1' },
      });
      fireEvent.click(getByRole('button', { name: 'Next' }));
    });

    await act(async () => {
      fireEvent.change(getByRole('textbox', { name: 'Foo - 2' }), {
        target: { value: 'value 2' },
      });
      fireEvent.change(getByRole('textbox', { name: 'Bar - 2' }), {
        target: { value: 'value 2' },
      });
      fireEvent.click(getByRole('button', { name: 'Review' }));
    });

    // The changed shared input is checked automatically before review.
    expect(
      await screen.findByRole('button', { name: 'Create' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('textbox', { name: 'Foo - 1' }),
    ).not.toBeInTheDocument();
    expect(onCreate).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(getByRole('button', { name: 'Create' }));
    });

    expect(onCreate).toHaveBeenCalledWith({
      foo: 'value 2',
      bar: 'value 2',
    });
  });

  it('should render custom field extensions properly', async () => {
    const MockComponent = () => {
      return <h1>im a custom field extension</h1>;
    };

    const manifest: TemplateParameterSchema = {
      title: 'Custom Fields',
      steps: [
        {
          title: 'Test',
          schema: {
            properties: {
              name: {
                type: 'string',
                'ui:field': 'Mock',
              },
            },
          },
        },
      ],
    };

    const { getByText } = await renderInTestApp(
      <SecretsContextProvider>
        <Stepper
          manifest={manifest}
          extensions={[{ name: 'Mock', component: MockComponent }]}
          onCreate={jest.fn()}
        />
      </SecretsContextProvider>,
    );

    expect(getByText('im a custom field extension')).toBeInTheDocument();
  });

  it('should disable the form with progress when async validators are running', async () => {
    const MockComponent = () => {
      return <h1>im a custom field extension</h1>;
    };

    const manifest: TemplateParameterSchema = {
      title: 'Custom Fields',
      steps: [
        {
          title: 'Test',
          schema: {
            properties: {
              name: {
                type: 'string',
                'ui:field': 'Mock',
              },
            },
          },
        },
      ],
    };

    const { getByRole } = await renderInTestApp(
      <SecretsContextProvider>
        <Stepper
          manifest={manifest}
          extensions={[
            {
              name: 'Mock',
              component: MockComponent,
              validation: async () => new Promise(r => setTimeout(r, 1000)),
            },
          ]}
          onCreate={jest.fn()}
        />
      </SecretsContextProvider>,
    );
    fireEvent.click(getByRole('button', { name: 'Review' }));
    await waitFor(() => {
      expect(getByRole('progressbar')).toBeInTheDocument(); // Check if progress bar is rendered
      expect(getByRole('button', { name: 'Review' })).toBeDisabled(); // Check if the button is disabled
    });
  });

  it('should transform default error message', async () => {
    const manifest: TemplateParameterSchema = {
      steps: [
        {
          title: 'Step 1',
          schema: {
            properties: {
              postcode: {
                type: 'string',
                pattern: '[A-Z][0-9][A-Z] [0-9][A-Z][0-9]',
              },
            },
          },
        },
      ],
      title: 'transformErrors Form Test',
    };

    const transformErrors = (errors: RJSFValidationError[]) => {
      return errors.map(err =>
        err.property === '.postcode'
          ? { ...err, message: 'invalid postcode' }
          : err,
      );
    };

    const { getByText, getByRole } = await renderInTestApp(
      <SecretsContextProvider>
        <Stepper
          manifest={manifest}
          extensions={[]}
          onCreate={jest.fn()}
          formProps={{ transformErrors }}
        />
      </SecretsContextProvider>,
    );

    await act(async () => {
      fireEvent.change(getByRole('textbox', { name: 'postcode' }), {
        target: { value: 'invalid' },
      });
      fireEvent.click(getByRole('button', { name: 'Review' }));
    });

    expect(getByText('invalid postcode')).toBeInTheDocument();
  });

  it('should render errorMessage messages', async () => {
    const manifest: TemplateParameterSchema = {
      steps: [
        {
          title: 'Step 1',
          schema: {
            properties: {
              postcode: {
                type: 'string',
                pattern: '[A-Z][0-9][A-Z] [0-9][A-Z][0-9]',
              },
            },
            errorMessage: {
              properties: {
                postcode: 'invalid postcode',
              },
            },
          },
        },
      ],
      title: 'transformErrors Form Test',
    };

    const { getByText, getByRole } = await renderInTestApp(
      <SecretsContextProvider>
        <Stepper manifest={manifest} extensions={[]} onCreate={jest.fn()} />
      </SecretsContextProvider>,
    );

    await act(async () => {
      fireEvent.change(getByRole('textbox', { name: 'postcode' }), {
        target: { value: 'invalid' },
      });

      fireEvent.click(getByRole('button', { name: 'Review' }));
    });

    expect(getByText('invalid postcode')).toBeInTheDocument();
  });

  it('should grab the initial formData from the query', async () => {
    const manifest: TemplateParameterSchema = {
      steps: [
        {
          title: 'Step 1',
          schema: {
            properties: {
              firstName: {
                type: 'string',
              },
            },
          },
        },
      ],
      title: 'initialize formData',
    };

    const mockFormData = { firstName: 'John' };

    // Use history.replaceState to set the query string (jsdom 27 doesn't allow redefining window.location)
    window.history.replaceState(
      {},
      '',
      `?formData=${JSON.stringify(mockFormData)}`,
    );

    const { getByRole } = await renderInTestApp(
      <SecretsContextProvider>
        <Stepper manifest={manifest} extensions={[]} onCreate={jest.fn()} />
      </SecretsContextProvider>,
    );

    expect(getByRole('textbox', { name: 'firstName' })).toHaveValue('John');
  });

  it('should initialize formState with undefined form values', async () => {
    const manifest: TemplateParameterSchema = {
      steps: [
        {
          title: 'Step 1',
          schema: {
            properties: {
              firstName: {
                type: 'string',
              },
            },
          },
        },
      ],
      title: 'initialize formData',
    };

    const onCreate = jest.fn(async (values: Record<string, JsonValue>) => {
      expect(values).toHaveProperty('firstName');
    });

    const { getByRole } = await renderInTestApp(
      <SecretsContextProvider>
        <Stepper manifest={manifest} extensions={[]} onCreate={onCreate} />
      </SecretsContextProvider>,
    );

    await act(async () => {
      fireEvent.click(getByRole('button', { name: 'Review' }));
    });

    expect(getByRole('button', { name: 'Create' })).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(getByRole('button', { name: 'Create' }));
    });

    // flush promises
    return new Promise(process.nextTick);
  });

  it('should override the Create and Review button text', async () => {
    const manifest: TemplateParameterSchema = {
      title: 'Custom Fields',
      steps: [
        {
          title: 'Test',
          schema: {
            properties: {
              name: {
                type: 'string',
              },
            },
          },
        },
      ],
    };

    const { getByRole } = await renderInTestApp(
      <SecretsContextProvider>
        <Stepper
          manifest={manifest}
          onCreate={jest.fn()}
          extensions={[]}
          components={{
            createButtonText: <b>Make</b>,
            reviewButtonText: <i>Inspect</i>,
          }}
        />
      </SecretsContextProvider>,
    );

    await act(async () => {
      fireEvent.click(getByRole('button', { name: 'Inspect' }));
    });

    expect(getByRole('button', { name: 'Make' })).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(getByRole('button', { name: 'Make' }));
    });
  });

  it('should allow overrides to the uiSchema and formContext correctly', async () => {
    const manifest: TemplateParameterSchema = {
      title: 'Custom Fields',
      steps: [
        {
          title: 'Test',
          schema: {
            properties: {
              name: {
                type: 'string',
                'ui:placeholder': 'Enter your name',
              },
              age: {
                type: 'number',
                'ui:placeholder': 'Enter your age',
              },
            },
          },
        },
      ],
    };

    const uiSchema = {
      name: {
        'ui:readonly': true,
        'ui:placeholder': 'Should be overwritten',
      },
    };

    const formContext = {
      readOnlyAsDisabled: true,
    };

    const { getByRole } = await renderInTestApp(
      <SecretsContextProvider>
        <Stepper
          manifest={manifest}
          onCreate={jest.fn()}
          extensions={[]}
          formProps={{ uiSchema, formContext }}
          initialState={{ name: 'Some Name', age: 40 }}
        />
      </SecretsContextProvider>,
    );

    expect(getByRole('textbox', { name: 'name' })).toHaveValue('Some Name');
    expect(getByRole('textbox', { name: 'name' })).toBeDisabled();
    expect(getByRole('textbox', { name: 'name' })).toHaveAttribute(
      'placeholder',
      'Enter your name',
    );

    expect(getByRole('spinbutton', { name: 'age' })).toHaveValue(40);
    expect(getByRole('spinbutton', { name: 'age' })).toBeEnabled();
    expect(getByRole('spinbutton', { name: 'age' })).toHaveAttribute(
      'placeholder',
      'Enter your age',
    );
  });

  it('should scroll the window to top on step change when there is no <main> element', async () => {
    const manifest: TemplateParameterSchema = {
      steps: [
        { title: 'Step 1', schema: { properties: {} } },
        { title: 'Step 2', schema: { properties: {} } },
      ],
      title: 'Scroll Test (no main)',
    };

    // Apps on the new frontend system render no <main> element. With none
    // present, the Stepper should fall back to scrolling the window.
    // (jsdom does not implement window.scrollTo, so we stub it.)
    const scrollToSpy = jest
      .spyOn(window, 'scrollTo')
      .mockImplementation(() => {});

    const { getByRole, unmount } = await renderInTestApp(
      <SecretsContextProvider>
        <Stepper manifest={manifest} extensions={[]} onCreate={jest.fn()} />
      </SecretsContextProvider>,
    );

    scrollToSpy.mockClear();
    await act(async () => {
      fireEvent.click(getByRole('button', { name: 'Next' }));
    });

    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });

    scrollToSpy.mockRestore();
    unmount();
  });

  it('should scroll the nearest scrollable ancestor to top when activeStep changes', async () => {
    const manifest: TemplateParameterSchema = {
      steps: [
        { title: 'Step 1', schema: { properties: {} } },
        { title: 'Step 2', schema: { properties: {} } },
      ],
      title: 'Scroll Test',
    };

    const windowScrollSpy = jest
      .spyOn(window, 'scrollTo')
      .mockImplementation(() => {});

    const { getByRole, container, unmount } = await renderInTestApp(
      <SecretsContextProvider>
        <Stepper manifest={manifest} extensions={[]} onCreate={jest.fn()} />
      </SecretsContextProvider>,
    );

    const scrollableAncestor = container as HTMLElement;
    const scrollToMock = jest.fn();
    scrollableAncestor.scrollTo = scrollToMock;
    scrollableAncestor.style.overflowY = 'auto';
    Object.defineProperty(scrollableAncestor, 'scrollHeight', {
      configurable: true,
      value: 1000,
    });
    Object.defineProperty(scrollableAncestor, 'clientHeight', {
      configurable: true,
      value: 500,
    });

    windowScrollSpy.mockClear();
    await act(async () => {
      fireEvent.click(getByRole('button', { name: 'Next' }));
    });

    expect(scrollToMock).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    expect(windowScrollSpy).not.toHaveBeenCalled();

    windowScrollSpy.mockRestore();
    unmount();
  });

  it('should scroll the window when a non-scrollable <main> exists', async () => {
    const manifest: TemplateParameterSchema = {
      steps: [
        { title: 'Step 1', schema: { properties: {} } },
        { title: 'Step 2', schema: { properties: {} } },
      ],
      title: 'Scroll Test (non-scrollable main)',
    };

    const main = document.createElement('main');
    document.body.appendChild(main);
    const mainScrollTo = jest.fn();
    main.scrollTo = mainScrollTo;

    const windowScrollSpy = jest
      .spyOn(window, 'scrollTo')
      .mockImplementation(() => {});

    const { getByRole, unmount } = await renderInTestApp(
      <SecretsContextProvider>
        <Stepper manifest={manifest} extensions={[]} onCreate={jest.fn()} />
      </SecretsContextProvider>,
    );

    // Ignore the initial mount effect call; only measure the step change.
    windowScrollSpy.mockClear();

    await act(async () => {
      fireEvent.click(getByRole('button', { name: 'Next' }));
    });

    expect(mainScrollTo).not.toHaveBeenCalled();
    expect(windowScrollSpy).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });

    windowScrollSpy.mockRestore();
    document.body.removeChild(main);
    unmount();
  });

  describe('Scaffolder Layouts', () => {
    it('should render the step in the scaffolder layout', async () => {
      const ScaffolderLayout: LayoutTemplate = ({ properties }) => (
        <>
          <h1>A Scaffolder Layout</h1>
          {properties.map((prop, i) => (
            <div key={i}>{prop.content}</div>
          ))}
        </>
      );

      const manifest: TemplateParameterSchema = {
        steps: [
          {
            title: 'Step 1',
            schema: {
              type: 'object',
              'ui:ObjectFieldTemplate': 'Layout',
              properties: {
                field1: {
                  type: 'string',
                },
              },
            },
          },
        ],
        title: 'scaffolder layouts',
      };

      const { getByText, getByRole } = await renderInTestApp(
        <SecretsContextProvider>
          <Stepper
            manifest={manifest}
            extensions={[]}
            onCreate={jest.fn()}
            layouts={[{ name: 'Layout', component: ScaffolderLayout }]}
          />
        </SecretsContextProvider>,
      );

      expect(getByText('A Scaffolder Layout')).toBeInTheDocument();
      expect(getByRole('textbox', { name: 'field1' })).toBeInTheDocument();
    });
  });

  describe('state tracking', () => {
    it('should render perfectly when using field extensions that may do some strange things', async () => {
      const FieldExtension = ({
        formData,
        onChange,
      }: FieldExtensionComponentProps<{ repoOrg?: string }>) => {
        useEffect(() => {
          if (!formData?.repoOrg) onChange({ repoOrg: 'backstage' });
        }, [formData, onChange]);

        return (
          <>
            Some field
            <input
              type="text"
              value={formData?.repoOrg ?? ''}
              onChange={e => onChange({ repoOrg: e.target.value })}
            />
          </>
        );
      };

      const manifest: TemplateParameterSchema = {
        title: 'Custom Fields',
        steps: [
          {
            title: 'Test',
            schema: {
              properties: {
                thing: {
                  type: 'object',
                  'ui:field': 'FieldExtension',
                  properties: {
                    repoOrg: {
                      type: 'string',
                    },
                  },
                },
              },
            },
          },
        ],
      };

      // `onCreate` must be async to mock the submit button disabled behavior
      const onCreate = jest.fn(
        () => new Promise<void>(resolve => setTimeout(resolve, 0)),
      );

      const { getByRole } = await renderInTestApp(
        <SecretsContextProvider>
          <Stepper
            manifest={manifest}
            onCreate={onCreate}
            extensions={[
              {
                name: 'FieldExtension',
                component: FieldExtension,
              },
            ]}
          />
        </SecretsContextProvider>,
      );

      await act(async () => {
        fireEvent.click(getByRole('button', { name: 'Review' }));
      });

      fireEvent.click(getByRole('button', { name: 'Create' }));

      await waitFor(() =>
        expect(getByRole('button', { name: 'Create' })).toBeDisabled(),
      );

      await act(async () => {
        fireEvent.click(getByRole('button', { name: 'Create' }));
      });

      expect(onCreate).toHaveBeenCalledTimes(1);

      expect(onCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          thing: { repoOrg: 'backstage' },
        }),
      );
    });
  });

  describe('conditional steps with when', () => {
    it.each(['nested', 'reference'])(
      'excludes hidden %s fields while preserving visible values',
      async shape => {
        const visible: JsonObject =
          shape === 'nested'
            ? {
                properties: {
                  config: {
                    type: 'object',
                    properties: { project: { type: 'string' } },
                  },
                },
              }
            : { properties: { name: { type: 'string' } } };
        const hidden: JsonObject =
          shape === 'nested'
            ? {
                properties: {
                  config: {
                    type: 'object',
                    properties: { awsRegion: { type: 'string' } },
                  },
                },
              }
            : {
                definitions: {
                  Hidden: {
                    type: 'object',
                    properties: { awsRegion: { type: 'string' } },
                  },
                },
                allOf: [{ $ref: '#/definitions/Hidden' }],
              };
        const initial: Record<string, JsonValue> =
          shape === 'nested'
            ? { config: { project: 'keep', awsRegion: 'remove' } }
            : { name: 'keep', awsRegion: 'remove' };
        const onCreate = jest.fn();
        await renderInTestApp(
          <SecretsContextProvider>
            <Stepper
              manifest={{
                title: 'Hidden fields',
                steps: [
                  { title: 'Visible', schema: visible },
                  { title: 'Hidden', when: false, schema: hidden },
                ],
              }}
              extensions={[]}
              initialState={initial}
              onCreate={onCreate}
            />
          </SecretsContextProvider>,
        );
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: 'Review' }));
        });
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: 'Create' }));
        });
        expect(onCreate).toHaveBeenCalledWith(
          shape === 'nested'
            ? { config: { project: 'keep' } }
            : { name: 'keep' },
        );
      },
    );

    it('uses Nunjitsu conditions and keeps steps with matching titles separate', async () => {
      const manifest: TemplateParameterSchema = {
        title: 'Conditional Steps',
        steps: [
          {
            title: 'Provider',
            schema: { properties: { provider: { type: 'string' } } },
          },
          {
            title: 'Configuration',
            when: "${{ parameters.provider | lower in ['aws'] and not parameters.disabled }}",
            schema: { properties: { awsRegion: { type: 'string' } } },
          },
          {
            title: 'Configuration',
            when: "${{ parameters.provider === 'GCP' }}",
            schema: { properties: { project: { type: 'string' } } },
          },
          { title: 'Configuration', schema: { properties: {} } },
        ],
      };
      const onCreate = jest.fn();
      const consoleError = jest.spyOn(console, 'error').mockImplementation();
      try {
        await renderInTestApp(
          <SecretsContextProvider>
            <Stepper
              manifest={manifest}
              extensions={[]}
              initialState={{ provider: 'AWS', disabled: false }}
              onCreate={onCreate}
            />
          </SecretsContextProvider>,
        );

        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: 'Next' }));
        });
        expect(
          screen.getByRole('textbox', { name: 'awsRegion' }),
        ).toBeInTheDocument();
        await act(async () => {
          fireEvent.change(screen.getByRole('textbox', { name: 'awsRegion' }), {
            target: { value: 'us-east-1' },
          });
          fireEvent.click(screen.getByRole('button', { name: 'Back' }));
        });
        await act(async () => {
          fireEvent.change(screen.getByRole('textbox', { name: 'provider' }), {
            target: { value: 'GCP' },
          });
        });
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: 'Next' }));
        });
        expect(
          screen.queryByRole('textbox', { name: 'awsRegion' }),
        ).not.toBeInTheDocument();
        await act(async () => {
          fireEvent.change(screen.getByRole('textbox', { name: 'project' }), {
            target: { value: 'my-project' },
          });
          fireEvent.click(screen.getByRole('button', { name: 'Next' }));
        });
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: 'Review' }));
        });
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: 'Create' }));
        });

        expect(onCreate).toHaveBeenCalledWith({
          provider: 'GCP',
          disabled: false,
          project: 'my-project',
        });
        expect(consoleError.mock.calls.flat().join(' ')).not.toContain(
          'Encountered two children with the same key',
        );
      } finally {
        consoleError.mockRestore();
      }
    });

    it('keeps malformed conditions visible so required fields can be completed', async () => {
      await renderInTestApp(
        <SecretsContextProvider>
          <Stepper
            manifest={{
              title: 'Malformed Condition',
              steps: [
                {
                  title: 'Required Input',
                  when: '${{ invalid...syntax }}',
                  schema: {
                    required: ['name'],
                    properties: { name: { type: 'string' } },
                  },
                },
              ],
            }}
            extensions={[]}
            onCreate={jest.fn()}
          />
        </SecretsContextProvider>,
      );
      expect(screen.getByRole('textbox', { name: /name/ })).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Create' }),
      ).not.toBeInTheDocument();
    });

    it('should hide steps whose when condition evaluates to false', async () => {
      const manifest: TemplateParameterSchema = {
        title: 'Conditional Steps',
        steps: [
          {
            title: 'Choose Provider',
            schema: {
              properties: {
                cloudProvider: {
                  type: 'string',
                  enum: ['AWS', 'GCP'],
                },
              },
            },
          },
          {
            title: 'AWS Config',
            when: "${{ parameters.cloudProvider === 'AWS' }}",
            schema: {
              properties: {
                awsRegion: { type: 'string' },
              },
            },
          },
          {
            title: 'GCP Config',
            when: "${{ parameters.cloudProvider === 'GCP' }}",
            schema: {
              properties: {
                gcpProjectId: { type: 'string' },
              },
            },
          },
        ],
      };

      const { getByText, queryByText } = await renderInTestApp(
        <SecretsContextProvider>
          <Stepper manifest={manifest} extensions={[]} onCreate={jest.fn()} />
        </SecretsContextProvider>,
      );

      expect(getByText('Choose Provider')).toBeInTheDocument();
      expect(queryByText('AWS Config')).not.toBeInTheDocument();
      expect(queryByText('GCP Config')).not.toBeInTheDocument();
    });

    it('should show conditional steps when their condition becomes true', async () => {
      const manifest: TemplateParameterSchema = {
        title: 'Conditional Steps',
        steps: [
          {
            title: 'Choose Provider',
            schema: {
              properties: {
                cloudProvider: {
                  type: 'string',
                },
              },
            },
          },
          {
            title: 'AWS Config',
            when: "${{ parameters.cloudProvider === 'AWS' }}",
            schema: {
              properties: {
                awsRegion: { type: 'string' },
              },
            },
          },
        ],
      };

      const { getByText, queryByText, getByRole } = await renderInTestApp(
        <SecretsContextProvider>
          <Stepper manifest={manifest} extensions={[]} onCreate={jest.fn()} />
        </SecretsContextProvider>,
      );

      expect(queryByText('AWS Config')).not.toBeInTheDocument();

      await act(async () => {
        fireEvent.change(getByRole('textbox'), {
          target: { value: 'AWS' },
        });
      });

      expect(getByText('AWS Config')).toBeInTheDocument();
    });

    it('should exclude hidden step data from submission', async () => {
      const manifest: TemplateParameterSchema = {
        title: 'Conditional Steps',
        steps: [
          {
            title: 'Choose Provider',
            schema: {
              properties: {
                cloudProvider: {
                  type: 'string',
                },
              },
            },
          },
          {
            title: 'AWS Config',
            when: "${{ parameters.cloudProvider === 'AWS' }}",
            schema: {
              properties: {
                awsRegion: { type: 'string' },
              },
            },
          },
        ],
      };

      const onCreate = jest.fn();

      const { getByRole } = await renderInTestApp(
        <SecretsContextProvider>
          <Stepper
            manifest={manifest}
            extensions={[]}
            onCreate={onCreate}
            initialState={{ cloudProvider: 'GCP', awsRegion: 'us-east-1' }}
          />
        </SecretsContextProvider>,
      );

      await act(async () => {
        fireEvent.click(getByRole('button', { name: 'Review' }));
      });

      await act(async () => {
        fireEvent.click(getByRole('button', { name: 'Create' }));
      });

      expect(onCreate).toHaveBeenCalledWith(
        expect.not.objectContaining({ awsRegion: expect.anything() }),
      );
      expect(onCreate).toHaveBeenCalledWith(
        expect.objectContaining({ cloudProvider: 'GCP' }),
      );
    });

    it('hides chained steps whose condition depends on a hidden step', async () => {
      const onCreate = jest.fn();
      await renderInTestApp(
        <SecretsContextProvider>
          <Stepper
            manifest={{
              title: 'Chained Steps',
              steps: [
                {
                  title: 'Provider',
                  schema: { properties: { cloudProvider: { type: 'string' } } },
                },
                {
                  title: 'AWS Config',
                  when: "${{ parameters.cloudProvider === 'AWS' }}",
                  schema: { properties: { awsAdvanced: { type: 'boolean' } } },
                },
                {
                  title: 'AWS Advanced',
                  when: '${{ parameters.awsAdvanced }}',
                  schema: { properties: { awsTuning: { type: 'string' } } },
                },
              ],
            }}
            extensions={[]}
            onCreate={onCreate}
            initialState={{
              cloudProvider: 'GCP',
              awsAdvanced: true,
              awsTuning: 'fast',
            }}
          />
        </SecretsContextProvider>,
      );

      expect(screen.queryByText('AWS Config')).not.toBeInTheDocument();
      expect(screen.queryByText('AWS Advanced')).not.toBeInTheDocument();

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Review' }));
      });
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Create' }));
      });
      expect(onCreate).toHaveBeenCalledWith({ cloudProvider: 'GCP' });
    });

    it('stays on the active step when an earlier step is shown', async () => {
      await renderInTestApp(
        <SecretsContextProvider>
          <Stepper
            manifest={{
              title: 'Active Step',
              steps: [
                {
                  title: 'Start',
                  schema: {
                    properties: { name: { type: 'string', title: 'Name' } },
                  },
                },
                {
                  title: 'Early',
                  when: '${{ parameters.toggle }}',
                  schema: {
                    properties: { early: { type: 'string', title: 'Early' } },
                  },
                },
                {
                  title: 'Details',
                  schema: {
                    properties: { toggle: { type: 'string', title: 'Toggle' } },
                  },
                },
              ],
            }}
            extensions={[]}
            onCreate={jest.fn()}
          />
        </SecretsContextProvider>,
      );

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      });
      expect(
        screen.getByRole('textbox', { name: 'Toggle' }),
      ).toBeInTheDocument();
      expect(screen.queryByText('Early')).not.toBeInTheDocument();

      await act(async () => {
        fireEvent.change(screen.getByRole('textbox', { name: 'Toggle' }), {
          target: { value: 'yes' },
        });
      });

      expect(screen.getByText('Early')).toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: 'Toggle' })).toHaveValue(
        'yes',
      );
      expect(
        screen.queryByRole('textbox', { name: 'Early' }),
      ).not.toBeInTheDocument();

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Back' }));
      });
      expect(
        screen.getByRole('textbox', { name: 'Early' }),
      ).toBeInTheDocument();
    });

    it('masks secrets on review when hidden steps own related fields', async () => {
      await renderInTestApp(
        <SecretsContextProvider>
          <Stepper
            manifest={{
              title: 'Review masking',
              steps: [
                {
                  title: 'Hidden mode',
                  when: false,
                  schema: { properties: { mode: { type: 'string' } } },
                },
                {
                  title: 'Hidden connection',
                  when: false,
                  schema: {
                    properties: {
                      connection: {
                        type: 'object',
                        additionalProperties: true,
                        'ui:backstage': { review: { show: false } },
                      },
                    },
                  },
                },
                {
                  title: 'Visible',
                  schema: {
                    properties: {
                      connection: {
                        type: 'object',
                        properties: { username: { type: 'string' } },
                      },
                    },
                    dependencies: {
                      mode: {
                        properties: {
                          password: {
                            type: 'string',
                            'ui:widget': 'password',
                          },
                        },
                      },
                    },
                  },
                },
              ],
            }}
            extensions={[]}
            onCreate={jest.fn()}
            initialState={{
              mode: 'create',
              password: 'DEPENDENCY_SECRET',
              connection: { username: 'user', password: 'NESTED_SECRET' },
            }}
          />
        </SecretsContextProvider>,
      );

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Review' }));
      });

      expect(screen.queryByText('DEPENDENCY_SECRET')).not.toBeInTheDocument();
      expect(screen.queryByText('NESTED_SECRET')).not.toBeInTheDocument();
      expect(screen.getByText('user')).toBeInTheDocument();
    });

    it('masks fields on review that a hidden step marks as a password', async () => {
      const manifest: TemplateParameterSchema = {
        title: 'Hidden step masking',
        steps: [
          {
            title: 'Visible',
            schema: { properties: { token: { type: 'string' } } },
          },
          {
            title: 'Hidden',
            when: false,
            schema: {
              properties: {
                token: { type: 'string', 'ui:widget': 'password' },
              },
            },
          },
        ],
      };
      const initialState = { token: 'HIDDEN_STEP_SECRET' };

      const { unmount } = await renderInTestApp(
        <SecretsContextProvider>
          <Stepper
            manifest={manifest}
            extensions={[]}
            onCreate={jest.fn()}
            initialState={initialState}
          />
        </SecretsContextProvider>,
      );
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Review' }));
      });
      expect(screen.queryByText('HIDDEN_STEP_SECRET')).not.toBeInTheDocument();
      expect(screen.getByText('******')).toBeInTheDocument();
      unmount();

      // A custom review step gets everything it needs to keep the same masks
      let reviewProps: ReviewStepProps | undefined;
      const CustomReviewStep = (props: ReviewStepProps) => {
        reviewProps = props;
        return (
          <ReviewState
            formState={props.formData}
            schemaFormState={props.schemaFormState}
            schemas={props.steps}
            maskSchemas={props.allSteps}
          />
        );
      };
      await renderInTestApp(
        <SecretsContextProvider>
          <Stepper
            manifest={manifest}
            extensions={[]}
            onCreate={jest.fn()}
            initialState={initialState}
            components={{ ReviewStepComponent: CustomReviewStep }}
          />
        </SecretsContextProvider>,
      );
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Review' }));
      });
      expect(reviewProps?.steps).toHaveLength(1);
      expect(reviewProps?.allSteps).toHaveLength(2);
      expect(reviewProps?.schemaFormState).toEqual(initialState);
      expect(screen.queryByText('HIDDEN_STEP_SECRET')).not.toBeInTheDocument();
      expect(screen.getByText('******')).toBeInTheDocument();
    });

    it('should show steps with boolean when: true', async () => {
      const manifest: TemplateParameterSchema = {
        title: 'Boolean Condition',
        steps: [
          {
            title: 'Always Shown',
            when: true,
            schema: { properties: { name: { type: 'string' } } },
          },
          {
            title: 'Never Shown',
            when: false,
            schema: { properties: { hidden: { type: 'string' } } },
          },
        ],
      };

      const { getByText, queryByText } = await renderInTestApp(
        <SecretsContextProvider>
          <Stepper manifest={manifest} extensions={[]} onCreate={jest.fn()} />
        </SecretsContextProvider>,
      );

      expect(getByText('Always Shown')).toBeInTheDocument();
      expect(queryByText('Never Shown')).not.toBeInTheDocument();
    });

    it('should show steps without a when condition', async () => {
      const manifest: TemplateParameterSchema = {
        title: 'Mixed Steps',
        steps: [
          {
            title: 'Unconditional Step',
            schema: { properties: { name: { type: 'string' } } },
          },
          {
            title: 'Conditional Step',
            when: false,
            schema: { properties: { other: { type: 'string' } } },
          },
        ],
      };

      const { getByText, queryByText } = await renderInTestApp(
        <SecretsContextProvider>
          <Stepper manifest={manifest} extensions={[]} onCreate={jest.fn()} />
        </SecretsContextProvider>,
      );

      expect(getByText('Unconditional Step')).toBeInTheDocument();
      expect(queryByText('Conditional Step')).not.toBeInTheDocument();
    });
  });
});
