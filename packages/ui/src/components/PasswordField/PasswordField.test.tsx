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

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PasswordField } from './PasswordField';

describe('PasswordField', () => {
  it('connects the visibility button to its input', async () => {
    render(
      <>
        <PasswordField label="Password" />
        <PasswordField label="Token" id="token" />
      </>,
    );
    const password = screen.getByLabelText('Password');
    const token = screen.getByLabelText('Token');
    const [showPassword, showToken] = screen.getAllByRole('button', {
      name: 'Show value',
    });

    expect(password.id).not.toBe('');
    expect(showPassword).toHaveAttribute('aria-controls', password.id);
    expect(token).toHaveAttribute('id', 'token');
    expect(showToken).toHaveAttribute('aria-controls', 'token');

    await userEvent.click(showPassword);
    expect(password).toHaveAttribute('type', 'text');
    expect(token).toHaveAttribute('type', 'password');
    expect(screen.getByRole('button', { name: 'Hide value' })).toHaveAttribute(
      'aria-controls',
      password.id,
    );
  });
});
