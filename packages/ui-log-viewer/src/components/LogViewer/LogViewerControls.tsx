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

import type { KeyboardEvent } from 'react';
import {
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiDownloadLine,
  RiFileCopyLine,
  RiFilterLine,
} from '@remixicon/react';
import {
  ButtonIcon,
  SearchField,
  Text,
  ToggleButton,
  Tooltip,
  TooltipTrigger,
} from '@backstage/ui';
import type { LogViewerLabels } from './types';
import type { LogViewerSearch } from './useLogViewerSearch';

interface LogViewerControlsProps {
  search: LogViewerSearch;
  labels: LogViewerLabels;
  onCopyLog?: () => void;
  onDownloadLog?: () => void;
}

export function LogViewerControls(props: LogViewerControlsProps) {
  const { search, labels, onCopyLog, onDownloadLog } = props;
  const { resultCount, resultIndexStep, toggleShouldFilter } = search;
  const resultIndex = search.resultIndex ?? 0;

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter') {
      if (event.metaKey || event.ctrlKey || event.altKey) {
        toggleShouldFilter();
      } else {
        resultIndexStep(event.shiftKey);
      }
    }
  };

  return (
    <>
      {resultCount !== undefined && (
        <>
          <ButtonIcon
            size="small"
            variant="tertiary"
            aria-label={labels.previousResult}
            icon={<RiArrowLeftSLine />}
            onPress={() => resultIndexStep(true)}
          />
          <Text role="status">
            {Math.min(resultIndex + 1, resultCount)}/{resultCount}
          </Text>
          <ButtonIcon
            size="small"
            variant="tertiary"
            aria-label={labels.nextResult}
            icon={<RiArrowRightSLine />}
            onPress={() => resultIndexStep()}
          />
        </>
      )}
      <SearchField
        size="small"
        aria-label={labels.search}
        placeholder={labels.search}
        value={search.searchInput}
        onChange={search.setSearchInput}
        onKeyDown={handleKeyDown}
      />
      <TooltipTrigger>
        <ToggleButton
          size="small"
          aria-label={labels.filter}
          iconStart={<RiFilterLine />}
          isSelected={search.shouldFilter}
          onChange={toggleShouldFilter}
        />
        <Tooltip>{labels.filter}</Tooltip>
      </TooltipTrigger>
      {onCopyLog && (
        <TooltipTrigger>
          <ButtonIcon
            size="small"
            variant="tertiary"
            aria-label={labels.copyLog}
            icon={<RiFileCopyLine />}
            onPress={onCopyLog}
          />
          <Tooltip>{labels.copyLog}</Tooltip>
        </TooltipTrigger>
      )}
      {onDownloadLog && (
        <TooltipTrigger>
          <ButtonIcon
            size="small"
            variant="tertiary"
            aria-label={labels.downloadLog}
            icon={<RiDownloadLine />}
            onPress={onDownloadLog}
          />
          <Tooltip>{labels.downloadLog}</Tooltip>
        </TooltipTrigger>
      )}
    </>
  );
}
