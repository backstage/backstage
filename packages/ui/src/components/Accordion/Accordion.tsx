/*
 * Copyright 2025 The Backstage Authors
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

import { forwardRef, Ref } from 'react';
import {
  Disclosure as RADisclosure,
  Button as RAButton,
  DisclosurePanel as RADisclosurePanel,
  DisclosureGroup as RADisclosureGroup,
  Heading as RAHeading,
} from 'react-aria-components';
import { RiArrowDownSLine } from '@remixicon/react';
import type {
  AccordionProps,
  AccordionTriggerProps,
  AccordionPanelProps,
  AccordionGroupProps,
} from './types';
import { useDefinition } from '../../hooks/useDefinition';
import {
  AccordionDefinition,
  AccordionTriggerDefinition,
  AccordionPanelDefinition,
  AccordionGroupDefinition,
} from './definition';

/**
 * A collapsible section that reveals or hides its content when the trigger is activated.
 *
 * @public
 */
export const Accordion = forwardRef(
  (props: AccordionProps, ref: Ref<React.ElementRef<typeof RADisclosure>>) => {
    const { ownProps, restProps, dataAttributes } = useDefinition(
      AccordionDefinition,
      props,
    );
    const { classes, childrenWithBgProvider } = ownProps;

    return (
      <RADisclosure
        ref={ref}
        className={classes.root}
        {...dataAttributes}
        {...restProps}
      >
        {childrenWithBgProvider}
      </RADisclosure>
    );
  },
);

Accordion.displayName = 'Accordion';

/**
 * The clickable heading that toggles the visibility of an accordion panel.
 *
 * @public
 */
export const AccordionTrigger = forwardRef(
  (
    props: AccordionTriggerProps,
    ref: Ref<React.ElementRef<typeof RAHeading>>,
  ) => {
    const { ownProps, restProps, dataAttributes } = useDefinition(
      AccordionTriggerDefinition,
      props,
    );
    const { classes, icon, title, subtitle, children } = ownProps;
    const hasCustomLabel =
      children != null && typeof children !== 'boolean' && children !== '';

    return (
      <RAHeading
        ref={ref}
        className={classes.root}
        {...dataAttributes}
        {...restProps}
      >
        <RAButton slot="trigger" className={classes.button}>
          {hasCustomLabel ? (
            children
          ) : (
            <span className={classes.label}>
              <span className={classes.title}>
                {icon && (
                  <span className={classes.titleIcon} aria-hidden="true">
                    {icon}
                  </span>
                )}
                {title}
              </span>{' '}
              {subtitle && <span className={classes.subtitle}>{subtitle}</span>}
            </span>
          )}

          <RiArrowDownSLine
            className={classes.icon}
            size={16}
            aria-hidden="true"
          />
        </RAButton>
      </RAHeading>
    );
  },
);

AccordionTrigger.displayName = 'AccordionTrigger';

/**
 * The content area of an accordion that is revealed when the trigger is activated.
 *
 * @public
 */
export const AccordionPanel = forwardRef(
  (
    props: AccordionPanelProps,
    ref: Ref<React.ElementRef<typeof RADisclosurePanel>>,
  ) => {
    const { ownProps, restProps, dataAttributes } = useDefinition(
      AccordionPanelDefinition,
      props,
    );
    const { classes } = ownProps;

    return (
      <RADisclosurePanel
        ref={ref}
        className={classes.root}
        {...dataAttributes}
        {...restProps}
      />
    );
  },
);

AccordionPanel.displayName = 'AccordionPanel';

/**
 * A container that groups multiple Accordion items, optionally allowing several panels to be expanded at once.
 *
 * @public
 */
export const AccordionGroup = forwardRef(
  (
    props: AccordionGroupProps,
    ref: Ref<React.ElementRef<typeof RADisclosureGroup>>,
  ) => {
    const { ownProps, restProps, dataAttributes } = useDefinition(
      AccordionGroupDefinition,
      props,
    );
    const { classes, allowsMultiple } = ownProps;

    return (
      <RADisclosureGroup
        ref={ref}
        allowsMultipleExpanded={allowsMultiple}
        className={classes.root}
        {...dataAttributes}
        {...restProps}
      />
    );
  },
);

AccordionGroup.displayName = 'AccordionGroup';
