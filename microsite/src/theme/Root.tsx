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

const visuallyHidden = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  padding: 0,
  margin: '-1px',
  overflow: 'hidden',
  clip: 'rect(0, 0, 0, 0)',
  clipPath: 'inset(50%)',
  border: 0,
  whiteSpace: 'nowrap',
} as const;

// Server-rendered, visually hidden directive that points agents fetching the
// HTML pages at the documentation index. Must survive HTML-to-markdown
// conversion, so it stays in the DOM near the top of the body.
export default function Root({ children }: { children: ReactNode }) {
  return (
    <>
      <div style={visuallyHidden}>
        For the complete documentation index, see{' '}
        <a href="/llms.txt">llms.txt</a>. Markdown versions of these pages are
        available by appending <code>.md</code> to the page URL.
      </div>
      {children}
    </>
  );
}
