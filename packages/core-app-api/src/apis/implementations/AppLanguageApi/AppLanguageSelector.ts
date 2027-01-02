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

// Internal import to avoid code duplication, this will lead to duplication in build output
// eslint-disable-next-line @backstage/no-relative-monorepo-imports
import { AppLanguageApi } from '@backstage/core-plugin-api/alpha';
import { Observable } from '@backstage/types';
import { BehaviorSubject } from '../../../lib';
import { getPseudoLanguage } from '../TranslationApi/pseudoLocalize';

const STORAGE_KEY = 'language';
export const DEFAULT_LANGUAGE = 'en';

/** @alpha */
export interface AppLanguageSelectorOptions {
  defaultLanguage?: string;
  availableLanguages?: string[];
  /**
   * Adds pseudo-localization variants of languages to the available
   * languages, such as `en-XA` for `en` and `de-XA` for `de`. Selecting one
   * renders all translated messages with accented characters, extra length,
   * and surrounding brackets, which makes text that is not yet translatable
   * stand out. Messages that are missing a translation fall back to English
   * and are surrounded by `⟦…⟧` instead. Intended for development and testing.
   *
   * Set to `true` to add a variant for each available language without a
   * region or script, or to a list of languages to add variants for.
   */
  pseudoLocalization?: boolean | string[];
}

function getPseudoLanguages(
  languages: string[],
  pseudoLocalization: boolean | string[] | undefined,
): string[] {
  if (!pseudoLocalization) {
    return [];
  }
  if (pseudoLocalization === true) {
    return languages.flatMap(language => getPseudoLanguage(language) ?? []);
  }
  return pseudoLocalization.map(language => {
    if (!languages.includes(language)) {
      throw new Error(
        `Pseudo-localization languages must be one of the supported languages, got '${language}'`,
      );
    }
    const pseudoLanguage = getPseudoLanguage(language);
    if (!pseudoLanguage) {
      throw new Error(
        `Pseudo-localization is not supported for languages with a region or script, got '${language}'`,
      );
    }
    return pseudoLanguage;
  });
}

/**
 * Exposes the available languages in the app and allows for switching of the active language.
 *
 * @alpha
 */
export class AppLanguageSelector implements AppLanguageApi {
  static create(options?: AppLanguageSelectorOptions) {
    const languages = options?.availableLanguages?.slice() ?? [
      DEFAULT_LANGUAGE,
    ];
    if (languages.length !== new Set(languages).size) {
      throw new Error(
        `Supported languages may not contain duplicates, got '${languages.join(
          "', '",
        )}'`,
      );
    }

    for (const pseudoLanguage of getPseudoLanguages(
      languages,
      options?.pseudoLocalization,
    )) {
      if (!languages.includes(pseudoLanguage)) {
        languages.push(pseudoLanguage);
      }
    }

    const initialLanguage = options?.defaultLanguage ?? DEFAULT_LANGUAGE;

    if (!languages.includes(initialLanguage)) {
      throw new Error(
        `Initial language must be one of the supported languages, got '${initialLanguage}'`,
      );
    }

    return new AppLanguageSelector(languages, initialLanguage);
  }

  static createWithStorage(options?: AppLanguageSelectorOptions) {
    const selector = AppLanguageSelector.create(options);

    if (!window.localStorage) {
      return selector;
    }

    const storedLanguage = window.localStorage.getItem(STORAGE_KEY);
    const { languages } = selector.getAvailableLanguages();
    if (storedLanguage && languages.includes(storedLanguage)) {
      selector.setLanguage(storedLanguage);
    }

    const subscription = selector.language$().subscribe(({ language }) => {
      if (language !== window.localStorage.getItem(STORAGE_KEY)) {
        window.localStorage.setItem(STORAGE_KEY, language);
      }
    });

    const storageListener = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        const language = localStorage.getItem(STORAGE_KEY) ?? undefined;
        if (language) {
          selector.setLanguage(language);
        }
      }
    };
    window.addEventListener('storage', storageListener);

    // Store cleanup references for potential disposal
    selector.#storageSubscription = subscription;
    selector.#storageListener = storageListener;

    return selector;
  }

  #languages: string[];
  #language: string;
  #subject: BehaviorSubject<{ language: string }>;

  // References for cleanup when using createWithStorage
  #storageSubscription?: { unsubscribe(): void };
  #storageListener?: (event: StorageEvent) => void;

  private constructor(languages: string[], initialLanguage: string) {
    this.#languages = languages;
    this.#language = initialLanguage;
    this.#subject = new BehaviorSubject<{ language: string }>({
      language: this.#language,
    });
  }

  getAvailableLanguages(): { languages: string[] } {
    return { languages: this.#languages.slice() };
  }

  setLanguage(language?: string | undefined): void {
    const lng = language ?? DEFAULT_LANGUAGE;
    if (lng === this.#language) {
      return;
    }
    if (lng && !this.#languages.includes(lng)) {
      throw new Error(
        `Failed to change language to '${lng}', available languages are '${this.#languages.join(
          "', '",
        )}'`,
      );
    }
    this.#language = lng;
    this.#subject.next({ language: lng });
  }

  getLanguage(): { language: string } {
    return { language: this.#language };
  }

  language$(): Observable<{ language: string }> {
    return this.#subject;
  }

  /**
   * Cleans up resources created by createWithStorage().
   * Call this method when the selector is no longer needed to prevent memory leaks.
   * This is particularly useful in testing scenarios or when the app is unmounted.
   */
  dispose(): void {
    if (this.#storageSubscription) {
      this.#storageSubscription.unsubscribe();
      this.#storageSubscription = undefined;
    }
    if (this.#storageListener) {
      window.removeEventListener('storage', this.#storageListener);
      this.#storageListener = undefined;
    }
  }
}
