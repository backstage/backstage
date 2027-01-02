/*
 * Copyright 2027 The Backstage Authors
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

export async function copyText(text: string): Promise<boolean> {
  try {
    if (typeof window.navigator.clipboard?.writeText === 'function') {
      await window.navigator.clipboard.writeText(text);
      return true;
    }

    // Older browsers and insecure contexts may lack the Clipboard API.
    if (!document.execCommand) {
      return false;
    }

    const focused = document.activeElement;
    const selection = document.getSelection();
    const ranges = selection
      ? Array.from({ length: selection.rangeCount }, (_, i) =>
          selection.getRangeAt(i),
        )
      : [];

    const field = document.createElement('textarea');
    field.readOnly = true;
    field.value = text;
    field.style.cssText = 'position: fixed; top: 0; left: -9999px';
    document.body.appendChild(field);
    try {
      field.focus({ preventScroll: true });
      field.select();
      return document.execCommand('copy');
    } finally {
      field.remove();
      if (focused instanceof HTMLElement) {
        focused.focus({ preventScroll: true });
      }
      selection?.removeAllRanges();
      ranges.forEach(range => selection?.addRange(range));
    }
  } catch {
    return false;
  }
}
