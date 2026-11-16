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

import { Status } from '@backstage/ui-devx';
import { renderInTestApp } from '@backstage/test-utils';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ResourceAccordion } from '.';

describe('ResourceAccordion', () => {
  it('expands from the trigger, but not from the buttons at the start', async () => {
    const onOpenDrawer = jest.fn();
    await renderInTestApp(
      <ResourceAccordion
        label="dice-roller"
        kind="Deployment"
        start={<button onClick={onOpenDrawer}>dice-roller</button>}
        status={<Status status="danger">1 pod with errors</Status>}
      >
        <p>details</p>
      </ResourceAccordion>,
    );

    const trigger = screen.getByRole('button', {
      name: 'dice-roller Deployment, 1 pod with errors',
    });
    const drawerButton = screen.getByRole('button', { name: 'dice-roller' });
    expect(trigger).not.toContainElement(drawerButton);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('details')).not.toBeInTheDocument();

    await userEvent.click(drawerButton);
    expect(onOpenDrawer).toHaveBeenCalledTimes(1);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('details')).toBeInTheDocument();

    await userEvent.click(trigger);
    expect(screen.queryByText('details')).not.toBeInTheDocument();
    expect(onOpenDrawer).toHaveBeenCalledTimes(1);
  });

  it('can start expanded', async () => {
    await renderInTestApp(
      <ResourceAccordion label="dice-roller" defaultExpanded>
        <p>details</p>
      </ResourceAccordion>,
    );
    expect(screen.getByText('details')).toBeInTheDocument();
  });
});
