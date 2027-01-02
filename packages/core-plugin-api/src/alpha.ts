/*
 * Copyright 2023 The Backstage Authors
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

import * as frontend from '@backstage/frontend-plugin-api';

/**
 * @alpha
 * @deprecated Use `TranslationMessages` from `@backstage/frontend-plugin-api` instead.
 */
export type TranslationMessages<
  TId extends string = string,
  TMessages extends Record<string, string> = Record<string, string>,
  TFull extends boolean = boolean,
> = frontend.TranslationMessages<TId, TMessages, TFull>;

/**
 * @alpha
 * @deprecated Use `TranslationMessagesOptions` from `@backstage/frontend-plugin-api` instead.
 */
export type TranslationMessagesOptions<
  TId extends string,
  TMessages extends Record<string, string>,
  TFull extends boolean,
> = frontend.TranslationMessagesOptions<TId, TMessages, TFull>;

/**
 * @alpha
 * @deprecated Use `createTranslationMessages` from `@backstage/frontend-plugin-api` instead.
 */
export const createTranslationMessages: typeof frontend.createTranslationMessages =
  frontend.createTranslationMessages;

/**
 * @alpha
 * @deprecated Use `TranslationResource` from `@backstage/frontend-plugin-api` instead.
 */
export type TranslationResource<TId extends string = string> =
  frontend.TranslationResource<TId>;

/**
 * @alpha
 * @deprecated Use `TranslationResourceOptions` from `@backstage/frontend-plugin-api` instead.
 */
export type TranslationResourceOptions<
  TId extends string,
  TMessages extends Record<string, string>,
  TTranslations extends Record<
    string,
    () => Promise<{
      default:
        | frontend.TranslationMessages<TId>
        | { [key in keyof TMessages]: string | null };
    }>
  >,
> = frontend.TranslationResourceOptions<TId, TMessages, TTranslations>;

/**
 * @alpha
 * @deprecated Use `createTranslationResource` from `@backstage/frontend-plugin-api` instead.
 */
export const createTranslationResource: typeof frontend.createTranslationResource =
  frontend.createTranslationResource;

/**
 * @alpha
 * @deprecated Use `TranslationRef` from `@backstage/frontend-plugin-api` instead.
 */
export type TranslationRef<
  TId extends string = string,
  TMessages extends Record<string, string> = Record<string, string>,
> = frontend.TranslationRef<TId, TMessages>;

/**
 * @alpha
 * @deprecated Use `TranslationRefTuple` from `@backstage/frontend-plugin-api` instead.
 */
export type TranslationRefTuple<TOptions = unknown> =
  frontend.TranslationRefTuple<TOptions>;

/**
 * @alpha
 * @deprecated Use `TranslationRefOptions` from `@backstage/frontend-plugin-api` instead.
 */
export type TranslationRefOptions<
  TId extends string,
  TNestedMessages extends Parameters<
    typeof frontend.createTranslationRef
  >[0]['messages'],
  TTranslations extends Record<
    string,
    () => Promise<{
      default: {
        [key in keyof ReturnType<
          typeof frontend.createTranslationRef<TId, TNestedMessages, never>
        >['T']]: string | null;
      };
    }>
  >,
> = frontend.TranslationRefOptions<TId, TNestedMessages, TTranslations>;

/**
 * @alpha
 * @deprecated Use `createTranslationRef` from `@backstage/frontend-plugin-api` instead.
 */
export const createTranslationRef: typeof frontend.createTranslationRef =
  frontend.createTranslationRef;

/**
 * @alpha
 * @deprecated Use `useTranslationRef` from `@backstage/frontend-plugin-api` instead.
 */
export const useTranslationRef: typeof frontend.useTranslationRef =
  frontend.useTranslationRef;

/**
 * @alpha
 * @deprecated Use `coreApis.appLanguage` from `@backstage/frontend-plugin-api` instead.
 */
export const appLanguageApiRef: typeof frontend.appLanguageApiRef =
  frontend.appLanguageApiRef;

/**
 * @alpha
 * @deprecated Use `AppLanguageApi` from `@backstage/frontend-plugin-api` instead.
 */
export type AppLanguageApi = frontend.AppLanguageApi;

/**
 * @alpha
 * @deprecated Use `coreApis.translation` from `@backstage/frontend-plugin-api` instead.
 */
export const translationApiRef: typeof frontend.translationApiRef =
  frontend.translationApiRef;

/**
 * @alpha
 * @deprecated Use `TranslationApi` from `@backstage/frontend-plugin-api` instead.
 */
export type TranslationApi = frontend.TranslationApi;

/**
 * @alpha
 * @deprecated Use `TranslationFunction` from `@backstage/frontend-plugin-api` instead.
 */
export type TranslationFunction<TMessages extends Record<string, string>> =
  frontend.TranslationFunction<TMessages>;

/**
 * @alpha
 * @deprecated Use `TranslationSnapshot` from `@backstage/frontend-plugin-api` instead.
 */
export type TranslationSnapshot<TMessages extends Record<string, string>> =
  frontend.TranslationSnapshot<TMessages>;
