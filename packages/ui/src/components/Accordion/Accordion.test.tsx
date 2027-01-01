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

import type { ReactNode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { Accordion, AccordionPanel, AccordionTrigger } from './Accordion';

describe('Accordion', () => {
  it('keeps the icon decorative and reveals the panel on activation', () => {
    render(
      <Accordion>
        <AccordionTrigger
          icon={<span>!</span>}
          title="Deployment failed"
          subtitle="Production"
        />
        <AccordionPanel>Build timed out</AccordionPanel>
      </Accordion>,
    );

    const trigger = screen.getByRole('button', {
      name: 'Deployment failed Production',
    });
    expect(screen.getByText('!')).toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Build timed out')).toBeVisible();
  });

  it('uses custom trigger content in place of the standard label', () => {
    render(
      <Accordion defaultExpanded isDisabled>
        <AccordionTrigger
          icon={<span>!</span>}
          title="Title"
          subtitle="Subtitle"
        >
          Custom label
        </AccordionTrigger>
        <AccordionPanel>Details</AccordionPanel>
      </Accordion>,
    );

    expect(screen.getByRole('button', { name: 'Custom label' })).toBeDisabled();
    expect(screen.queryByText('!')).not.toBeInTheDocument();
  });

  it('renders zero as custom content and falls back for empty or boolean children', () => {
    const trigger = (children: ReactNode) => (
      <Accordion>
        <AccordionTrigger
          icon={<span>!</span>}
          title="Title"
          subtitle="Subtitle"
        >
          {children}
        </AccordionTrigger>
        <AccordionPanel>Details</AccordionPanel>
      </Accordion>
    );

    const { rerender } = render(trigger(0));
    expect(screen.getByRole('button')).toHaveAccessibleName('0');
    expect(screen.queryByText('!')).not.toBeInTheDocument();

    for (const child of [false, true, '', null, undefined]) {
      rerender(trigger(child));
      expect(screen.getByRole('button')).toHaveAccessibleName('Title Subtitle');
      expect(screen.getByText('!')).toBeInTheDocument();
    }
  });
});
