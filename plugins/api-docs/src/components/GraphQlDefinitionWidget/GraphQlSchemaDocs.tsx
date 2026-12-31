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

// The react/forbid-elements rule predates the move to Backstage UI
/* eslint-disable react/forbid-elements */
import { MarkdownContent } from '@backstage/core-components';
import { useTranslationRef } from '@backstage/frontend-plugin-api';
import {
  Button,
  SearchAutocomplete,
  SearchAutocompleteItem,
  Text,
} from '@backstage/ui';
import { RiArrowLeftLine } from '@remixicon/react';
import {
  ConstDirectiveNode,
  GraphQLArgument,
  GraphQLEnumValue,
  GraphQLField,
  GraphQLInputField,
  GraphQLNamedType,
  GraphQLSchema,
  GraphQLType,
  isAbstractType,
  isEnumType,
  isInputObjectType,
  isInterfaceType,
  isListType,
  isNonNullType,
  isObjectType,
  print,
} from 'graphql';
import { ReactNode, Ref, useEffect, useMemo, useRef, useState } from 'react';
import { apiDocsTranslationRef } from '../../translation';
import styles from './GraphQlSchemaDocs.module.css';

const MAX_SEARCH_RESULTS = 100;

type OnSelectType = (name: string, memberName?: string) => void;

type SelectedMember = { name?: string; ref: Ref<HTMLLIElement> };

type Member =
  | GraphQLField<unknown, unknown>
  | GraphQLInputField
  | GraphQLArgument
  | GraphQLEnumValue;

function getFields(type: GraphQLNamedType) {
  return isObjectType(type) || isInterfaceType(type) || isInputObjectType(type)
    ? Object.values(type.getFields())
    : [];
}

function getTypes(schema: GraphQLSchema) {
  return Object.values(schema.getTypeMap()).filter(
    type => !type.name.startsWith('__'),
  );
}

function TypeLink(props: { type: GraphQLType; onSelectType: OnSelectType }) {
  const { type, onSelectType } = props;
  if (isNonNullType(type)) {
    return (
      <>
        <TypeLink type={type.ofType} onSelectType={onSelectType} />!
      </>
    );
  }
  if (isListType(type)) {
    return (
      <>
        [<TypeLink type={type.ofType} onSelectType={onSelectType} />]
      </>
    );
  }
  return (
    <button
      type="button"
      className={styles.typeLink}
      onClick={() => onSelectType(type.name)}
    >
      {type.name}
    </button>
  );
}

function Section(props: { title: string; children: ReactNode }) {
  return (
    <section>
      <Text as="h3" variant="title-x-small">
        {props.title}
      </Text>
      {props.children}
    </section>
  );
}

function TypeList(props: {
  types: readonly GraphQLNamedType[];
  onSelectType: OnSelectType;
}) {
  return (
    <ul className={styles.types}>
      {props.types.map(type => (
        <li key={type.name} className={styles.code}>
          <TypeLink type={type} onSelectType={props.onSelectType} />
        </li>
      ))}
    </ul>
  );
}

function getDefaultValue(member: Member) {
  const node = member.astNode;
  return node && 'defaultValue' in node && node.defaultValue
    ? print(node.defaultValue)
    : undefined;
}

function MemberList(props: {
  members: readonly Member[];
  onSelectType: OnSelectType;
  selected?: SelectedMember;
}) {
  const { members, onSelectType, selected } = props;
  const { t } = useTranslationRef(apiDocsTranslationRef);

  return (
    <ul className={styles.list}>
      {members.map(member => {
        const defaultValue = getDefaultValue(member);
        const directives = (
          (member.astNode?.directives ?? []) as readonly ConstDirectiveNode[]
        ).filter(directive => directive.name.value !== 'deprecated');

        return (
          <li
            key={member.name}
            className={styles.member}
            {...(selected?.name === member.name && {
              ref: selected.ref,
              tabIndex: -1,
            })}
          >
            <div className={styles.code}>
              {member.name}
              {'type' in member && (
                <>
                  : <TypeLink type={member.type} onSelectType={onSelectType} />
                </>
              )}
              {defaultValue !== undefined && ` = ${defaultValue}`}
              {directives.length > 0 && (
                <span className={styles.secondary}>
                  {' '}
                  {directives.map(print).join(' ')}
                </span>
              )}
            </div>
            {member.description && (
              <MarkdownContent content={member.description} />
            )}
            {typeof member.deprecationReason === 'string' && (
              <MarkdownContent
                className={styles.deprecated}
                content={t('graphQlDefinition.deprecated', {
                  reason: member.deprecationReason,
                })}
              />
            )}
            {'args' in member && member.args.length > 0 && (
              <MemberList members={member.args} onSelectType={onSelectType} />
            )}
          </li>
        );
      })}
    </ul>
  );
}

function SchemaOverview(props: {
  schema: GraphQLSchema;
  onSelectType: OnSelectType;
}) {
  const { schema, onSelectType } = props;
  const { t } = useTranslationRef(apiDocsTranslationRef);
  const rootTypes = [
    { operation: 'query', type: schema.getQueryType() },
    { operation: 'mutation', type: schema.getMutationType() },
    { operation: 'subscription', type: schema.getSubscriptionType() },
  ].filter(root => root.type);

  return (
    <>
      {schema.description && <MarkdownContent content={schema.description} />}
      {rootTypes.length > 0 && (
        <Section title={t('graphQlDefinition.rootTypesTitle')}>
          <ul className={styles.types}>
            {rootTypes.map(
              ({ operation, type }) =>
                type && (
                  <li key={operation} className={styles.code}>
                    {operation}:{' '}
                    <TypeLink type={type} onSelectType={onSelectType} />
                  </li>
                ),
            )}
          </ul>
        </Section>
      )}
      <Section title={t('graphQlDefinition.allTypesTitle')}>
        <TypeList
          types={getTypes(schema).filter(
            type => !rootTypes.some(root => root.type === type),
          )}
          onSelectType={onSelectType}
        />
      </Section>
    </>
  );
}

function TypeDetails(props: {
  schema: GraphQLSchema;
  type: GraphQLNamedType;
  onSelectType: OnSelectType;
  selected: SelectedMember;
}) {
  const { schema, type, onSelectType, selected } = props;
  const { t } = useTranslationRef(apiDocsTranslationRef);
  const interfaces =
    isObjectType(type) || isInterfaceType(type) ? type.getInterfaces() : [];
  const fields = getFields(type);
  const possibleTypes = isAbstractType(type)
    ? schema.getPossibleTypes(type)
    : [];

  return (
    <>
      {type.description && <MarkdownContent content={type.description} />}
      {interfaces.length > 0 && (
        <Section title={t('graphQlDefinition.implementsTitle')}>
          <TypeList types={interfaces} onSelectType={onSelectType} />
        </Section>
      )}
      {fields.length > 0 && (
        <Section title={t('graphQlDefinition.fieldsTitle')}>
          <MemberList
            members={fields}
            onSelectType={onSelectType}
            selected={selected}
          />
        </Section>
      )}
      {isEnumType(type) && (
        <Section title={t('graphQlDefinition.enumValuesTitle')}>
          <MemberList members={type.getValues()} onSelectType={onSelectType} />
        </Section>
      )}
      {possibleTypes.length > 0 && (
        <Section title={t('graphQlDefinition.possibleTypesTitle')}>
          <TypeList types={possibleTypes} onSelectType={onSelectType} />
        </Section>
      )}
    </>
  );
}

function SchemaSearch(props: {
  schema: GraphQLSchema;
  onSelectType: OnSelectType;
}) {
  const { schema, onSelectType } = props;
  const { t } = useTranslationRef(apiDocsTranslationRef);
  const [query, setQuery] = useState('');

  const entries = useMemo(() => {
    const types = getTypes(schema);
    return [
      ...types.map(type => ({
        label: type.name,
        type: type.name,
        field: undefined,
      })),
      ...types.flatMap(type =>
        getFields(type).map(field => ({
          label: `${type.name}.${field.name}`,
          type: type.name,
          field: field.name,
        })),
      ),
    ];
  }, [schema]);

  const search = query.trim().toLocaleLowerCase('en-US');
  const results = search
    ? entries
        .filter(entry =>
          entry.label.toLocaleLowerCase('en-US').includes(search),
        )
        // Shortest first, so that an exact match is never cut off
        .sort((a, b) => a.label.length - b.label.length)
        .slice(0, MAX_SEARCH_RESULTS)
    : [];

  return (
    <SearchAutocomplete
      aria-label={t('graphQlDefinition.searchLabel')}
      placeholder={t('graphQlDefinition.searchLabel')}
      inputValue={query}
      onInputChange={setQuery}
    >
      {results.map(({ label, type, field }) => (
        <SearchAutocompleteItem
          key={label}
          id={label}
          textValue={label}
          onAction={() => {
            setQuery('');
            onSelectType(type, field);
          }}
        >
          {label}
        </SearchAutocompleteItem>
      ))}
    </SearchAutocomplete>
  );
}

export function GraphQlSchemaDocs(props: { schema: GraphQLSchema }) {
  const { schema } = props;
  const { t } = useTranslationRef(apiDocsTranslationRef);
  const [history, setHistory] = useState<{ type: string; member?: string }[]>(
    [],
  );
  const titleRef = useRef<HTMLHeadingElement>(null);
  const memberRef = useRef<HTMLLIElement>(null);
  const previousHistory = useRef(history);

  // The link that was used is gone after navigating, so move focus to the new content
  useEffect(() => {
    if (previousHistory.current !== history) {
      previousHistory.current = history;
      (memberRef.current ?? titleRef.current)?.focus();
    }
  }, [history]);

  const current = history.at(-1);
  const type = current && schema.getType(current.type);
  const onSelectType: OnSelectType = (name, member) => {
    // Moving within the same type doesn't add a step to go back to
    const previous = current?.type === name ? history.slice(0, -1) : history;
    setHistory([...previous, { type: name, member }]);
  };

  return (
    <div className={styles.root}>
      <div className={styles.header}>
        {type && (
          <Button
            variant="secondary"
            iconStart={<RiArrowLeftLine />}
            onPress={() => setHistory(history.slice(0, -1))}
          >
            {t('graphQlDefinition.backButtonTitle')}
          </Button>
        )}
        <Text
          as="h2"
          variant="title-small"
          className={styles.title}
          ref={titleRef}
          tabIndex={-1}
        >
          {type?.name ?? t('graphQlDefinition.title')}
        </Text>
        <SchemaSearch schema={schema} onSelectType={onSelectType} />
      </div>
      {type ? (
        <TypeDetails
          schema={schema}
          type={type}
          onSelectType={onSelectType}
          selected={{ name: current?.member, ref: memberRef }}
        />
      ) : (
        <SchemaOverview schema={schema} onSelectType={onSelectType} />
      )}
    </div>
  );
}
