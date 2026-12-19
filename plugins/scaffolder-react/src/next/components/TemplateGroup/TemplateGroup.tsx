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
import { TemplateEntityV1beta3 } from '@backstage/plugin-scaffolder-common';
import { ReactNode, ComponentType } from 'react';
import Typography from '@material-ui/core/Typography';
import {
  Content,
  ContentHeader,
  ItemCardGrid,
} from '@backstage/core-components';
import { stringifyEntityRef } from '@backstage/catalog-model';
import { TemplateCardProps, TemplateCard } from '../TemplateCard';
import { AnalyticsContext, IconComponent } from '@backstage/core-plugin-api';

/**
 * The props for the {@link TemplateGroup} component.
 * @alpha
 */
export interface TemplateGroupProps {
  templates: {
    template: TemplateEntityV1beta3;
    additionalLinks?: {
      icon: IconComponent;
      text: string;
      url: string;
    }[];
  }[];
  onSelected: (template: TemplateEntityV1beta3) => void;
  title: ReactNode;
  components?: {
    CardComponent?: ComponentType<TemplateCardProps>;
  };
}

/**
 * The `TemplateGroup` component is used to display a group of templates with a title.
 * @alpha
 */
export const TemplateGroup = (props: TemplateGroupProps) => {
  const {
    templates,
    title,
    components: { CardComponent } = {},
    onSelected,
  } = props;
  // Pass the heading as a component: a plain ContentHeader title also sets
  // the document title, so each group heading would take over the page title.
  const titleComponent =
    typeof title === 'string' ? (
      <ContentHeader
        titleComponent={
          <Typography variant="h4" component="h2">
            {title}
          </Typography>
        }
      />
    ) : (
      title
    );

  if (templates.length === 0) {
    return null;
  }

  return (
    <Content>
      {titleComponent}
      <ItemCardGrid>
        {templates.map(({ template, additionalLinks }) => (
          <AnalyticsContext
            attributes={{
              entityRef: stringifyEntityRef(template),
            }}
            key={stringifyEntityRef(template)}
          >
            {CardComponent ? (
              <CardComponent
                additionalLinks={additionalLinks}
                template={template}
                onSelected={onSelected}
              />
            ) : (
              <TemplateCard
                additionalLinks={additionalLinks}
                template={template}
                onSelected={() => onSelected(template)}
              />
            )}
          </AnalyticsContext>
        ))}
      </ItemCardGrid>
    </Content>
  );
};
