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

// `?inline` gives us the stylesheet as a string. A regular import would add it to the CSS
// bundle of the whole site, and with that restyle the blog itself.
import styles from '@backstage/ui/css/styles.css?inline';

/** Marks the root element of an embedded Backstage app. */
export const EMBEDDED_APP_ATTRIBUTE = 'data-backstage-app';

/** Marks the root element of an example with components of Backstage UI, without an app. */
export const UI_EXAMPLE_ATTRIBUTE = 'data-backstage-ui';

const STYLE_ELEMENT_ID = 'backstage-ui-styles';

/**
 * Backstage UI expects to own the page and styles `html` and `body` (font, text color,
 * background). Point these rules to the root elements of the embedded apps and of the
 * examples instead, so that they don't leak into the page around them.
 */
function scopeDocumentRules(rules: CSSRuleList) {
  for (const rule of Array.from(rules)) {
    if (rule instanceof CSSStyleRule && ['html', 'body'].includes(rule.selectorText)) {
      rule.selectorText = `[${EMBEDDED_APP_ATTRIBUTE}], [${UI_EXAMPLE_ATTRIBUTE}]`;
    }
    if ('cssRules' in rule) {
      scopeDocumentRules(rule.cssRules as CSSRuleList);
    }
  }
}

/** Adds the global Backstage UI styles (design tokens, utility classes) to the page, once. */
export function installBackstageUiStyles() {
  if (document.getElementById(STYLE_ELEMENT_ID)) {
    return;
  }
  const element = document.createElement('style');
  element.id = STYLE_ELEMENT_ID;
  element.textContent = styles;
  document.head.append(element);
  if (element.sheet) {
    scopeDocumentRules(element.sheet.cssRules);
  }
}
