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

import type { CSSProperties } from 'react';

/**
 * The texts of the {@link LogViewer}, for translating them.
 *
 * @public
 */
export interface LogViewerLabels {
  search: string;
  previousResult: string;
  nextResult: string;
  filter: string;
  copyLog: string;
  copyLines: string;
  downloadLog: string;
  copied: string;
  copyFailed: string;
}

/**
 * Props for the {@link LogViewer}.
 *
 * @public
 */
export interface LogViewerProps {
  /**
   * The log to display, which can contain ANSI color codes. Appending to the
   * end of the text is fast, also for large logs.
   */
  text: string;
  /** Wraps long lines instead of scrolling sideways. */
  textWrap?: boolean;
  /**
   * Shows a copy button that calls this function. The viewer then shows that
   * the log was copied, or that copying failed if the function throws or
   * returns a promise that rejects.
   */
  onCopyLog?: () => void | Promise<void>;
  /** Shows a download button that calls this function. */
  onDownloadLog?: () => void;
  /** Replaces the default English texts. */
  labels?: Partial<LogViewerLabels>;
  className?: string;
  style?: CSSProperties;
}
