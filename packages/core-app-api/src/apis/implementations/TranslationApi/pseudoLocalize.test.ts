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

import {
  getPseudoLanguage,
  getPseudoLanguageBase,
  pseudoLocalize,
} from './pseudoLocalize';

describe('pseudoLocalize', () => {
  it('should accent, expand, and bracket messages while keeping tokens intact', () => {
    expect(pseudoLocalize('')).toBe('');
    expect(pseudoLocalize('Create Component')).toBe(
      '[Çŕéåţé Çöɱþöñéñţ ~~~~~~]',
    );
    expect(pseudoLocalize('Hello {{name}}')).toBe('[Ĥéļļö {{name}} ~~~]');
    expect(pseudoLocalize('{{count, number}} items')).toBe(
      '[{{count, number}} îţéɱš ~~~]',
    );
    expect(pseudoLocalize('See $t(other.key) and {{- raw}}')).toBe(
      '[Šéé $t(other.key) åñð {{- raw}} ~~~~]',
    );
    expect(pseudoLocalize('123 !?')).toBe('[123 !? ~~~]');
    expect(pseudoLocalize('Hello {{name}}', { fallback: true })).toBe(
      '⟦Ĥéļļö {{name}} ~~~⟧',
    );
    expect(pseudoLocalize('', { fallback: true })).toBe('');
  });

  it('should map between languages and their pseudo-localization variants', () => {
    expect(getPseudoLanguage('en')).toBe('en-XA');
    expect(getPseudoLanguage('fil')).toBe('fil-XA');
    expect(getPseudoLanguage('pt-BR')).toBeUndefined();
    expect(getPseudoLanguage('en-XA')).toBeUndefined();

    expect(getPseudoLanguageBase('en-XA')).toBe('en');
    expect(getPseudoLanguageBase('fil-XA')).toBe('fil');
    expect(getPseudoLanguageBase('en')).toBeUndefined();
    expect(getPseudoLanguageBase('pt-BR')).toBeUndefined();
  });
});
