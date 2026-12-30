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

import type { AppLanguageApi, ErrorApi, TranslationApi } from '../apis';
import type { TranslationRef, TranslationRefTuple } from './TranslationRef';

const reportedErrors = new WeakSet<Error>();

// Backstage 1.58 blueprints stored the English override as configuredTitle.
// Plugins using those blueprints can still be installed in newer apps.
function getDefaultLanguageOverride(
  tuple?: TranslationRefTuple<undefined> & { configuredTitle?: string },
) {
  return tuple?.defaultLanguageOverride ?? tuple?.configuredTitle;
}

function sameSelection(
  a?: TranslationRefTuple<undefined>,
  b?: TranslationRefTuple<undefined>,
) {
  return (
    a?.ref === b?.ref &&
    a?.key === b?.key &&
    getDefaultLanguageOverride(a) === getDefaultLanguageOverride(b)
  );
}

interface RetainedTranslations {
  translationApi: TranslationApi;
  languageApi: AppLanguageApi;
  language: string;
  refs: ReadonlySet<TranslationRef>;
  values: readonly {
    selection: TranslationRefTuple<undefined>;
    value: string;
  }[];
}

/** Collects ready translations as a single snapshot, batching notifications within a microtask. @internal */
export function createTranslatedMessagesSource(
  options: {
    translationApi: TranslationApi;
    languageApi: AppLanguageApi;
    errorApi: ErrorApi;
    selections: readonly (TranslationRefTuple<undefined> | undefined)[];
  },
  previousState?: RetainedTranslations,
) {
  const { translationApi: api, languageApi, errorApi, selections } = options;
  const refs = [...new Set(selections.flatMap(s => (s ? [s.ref] : [])))];
  const retainedState =
    previousState?.translationApi === api &&
    previousState.languageApi === languageApi &&
    previousState.language === languageApi.getLanguage().language
      ? previousState
      : undefined;
  let failure =
    retainedState && refs.some(ref => retainedState.refs.has(ref))
      ? retainedState
      : undefined;
  const read = () => {
    const language = languageApi.getLanguage().language;
    const retained = failure?.language === language ? failure : undefined;
    const translations = new Map(
      refs.map(ref => [ref, api.getTranslation<Record<string, string>>(ref)]),
    );
    if (
      !retained &&
      [...translations.values()].some(translation => !translation.ready)
    ) {
      return undefined;
    }
    return selections.map(selection => {
      if (!selection) {
        return undefined;
      }
      const defaultLanguageOverride = getDefaultLanguageOverride(selection);
      if (language === 'en' && defaultLanguageOverride !== undefined) {
        return defaultLanguageOverride;
      }
      return (
        retained?.values.find(value =>
          sameSelection(value.selection, selection),
        )?.value ?? translations.get(selection.ref)!.t(selection.key)
      );
    });
  };
  let snapshot = read();
  const retainedValues = () =>
    snapshot
      ? selections.flatMap((selection, index) => {
          const value = snapshot![index];
          return selection && value !== undefined ? [{ selection, value }] : [];
        })
      : retainedState?.values ?? [];

  return {
    getRetainedState: (): RetainedTranslations => ({
      translationApi: api,
      languageApi,
      language: languageApi.getLanguage().language,
      refs: failure?.refs ?? new Set(),
      values: failure?.values ?? retainedValues(),
    }),
    matches(next: typeof options): boolean {
      return (
        api === next.translationApi &&
        languageApi === next.languageApi &&
        errorApi === next.errorApi &&
        selections.length === next.selections.length &&
        selections.every((selection, index) =>
          sameSelection(selection, next.selections[index]),
        )
      );
    },
    getSnapshot: (): readonly (string | undefined)[] | undefined => snapshot,
    subscribe(onChange: () => void): () => void {
      if (refs.length === 0) {
        return () => {};
      }
      let active = true;
      let queued = false;
      let reconnect = false;
      let language = languageApi.getLanguage().language;
      const update = () => {
        if (queued) return;
        queued = true;
        queueMicrotask(() => {
          queued = false;
          if (!active) return;
          const next = read();
          if (next) {
            if (
              !snapshot ||
              next.some((value, index) => value !== snapshot![index])
            ) {
              snapshot = next;
            }
          }
          onChange();
        });
      };
      const subscribe = () =>
        refs.map(ref =>
          api.translation$(ref).subscribe({
            next: update,
            error: cause => {
              const currentLanguage = languageApi.getLanguage().language;
              const previous =
                failure?.language === currentLanguage ? failure : undefined;
              failure = {
                translationApi: api,
                languageApi,
                language: currentLanguage,
                refs: new Set([...(previous?.refs ?? []), ref]),
                values: previous?.values ?? retainedValues(),
              };
              reconnect = true;
              if (
                typeof cause !== 'object' ||
                cause === null ||
                !reportedErrors.has(cause)
              ) {
                if (typeof cause === 'object' && cause !== null) {
                  reportedErrors.add(cause);
                }
                errorApi.post(
                  new Error(`Failed to load translations for '${ref.id}'`, {
                    cause,
                  }),
                  { hidden: true },
                );
              }
              update();
            },
          }),
        );
      let subscriptions = subscribe();
      const languageSubscription = languageApi
        .language$()
        .subscribe(({ language: nextLanguage }) => {
          if (nextLanguage === language) return;
          language = nextLanguage;
          if (failure?.language !== nextLanguage) {
            failure = undefined;
          }
          if (reconnect) {
            reconnect = false;
            subscriptions.forEach(subscription => subscription.unsubscribe());
            subscriptions = subscribe();
          }
          update();
        });
      update();
      return () => {
        active = false;
        subscriptions.forEach(subscription => subscription.unsubscribe());
        languageSubscription.unsubscribe();
      };
    },
  };
}
