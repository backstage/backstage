/*
 * Copyright 2021 The Backstage Authors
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

import { KeyboardEvent } from 'react';
import { useTranslationRef } from '@backstage/core-plugin-api/alpha';
import IconButton from '@material-ui/core/IconButton';
import TextField from '@material-ui/core/TextField';
import Typography from '@material-ui/core/Typography';
import ChevronLeftIcon from '@material-ui/icons/ChevronLeft';
import ChevronRightIcon from '@material-ui/icons/ChevronRight';
import FilterListIcon from '@material-ui/icons/FilterList';
import GetApp from '@material-ui/icons/GetApp';
import FileCopyIcon from '@material-ui/icons/FileCopy';
import ToolTip from '@material-ui/core/Tooltip';
import { coreComponentsTranslationRef } from '../../translation';
import { LogViewerSearch } from './useLogViewerSearch';

export interface LogViewerControlsProps extends LogViewerSearch {
  onDownloadLog?: () => void;
  onCopyLog?: () => void;
}

export function LogViewerControls(props: LogViewerControlsProps) {
  const { t } = useTranslationRef(coreComponentsTranslationRef);
  const { resultCount, resultIndexStep, toggleShouldFilter } = props;
  const resultIndex = props.resultIndex ?? 0;

  const handleKeyPress = (event: KeyboardEvent<HTMLInputElement>) => {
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
          <IconButton
            aria-label={t('logViewer.previousResultBtn.tooltip')}
            size="small"
            onClick={() => resultIndexStep(true)}
          >
            <ChevronLeftIcon />
          </IconButton>
          <Typography>
            {Math.min(resultIndex + 1, resultCount)}/{resultCount}
          </Typography>
          <IconButton
            aria-label={t('logViewer.nextResultBtn.tooltip')}
            size="small"
            onClick={() => resultIndexStep()}
          >
            <ChevronRightIcon />
          </IconButton>
        </>
      )}
      <TextField
        size="small"
        variant="standard"
        placeholder={t('logViewer.searchField.placeholder')}
        value={props.searchInput}
        onKeyPress={handleKeyPress}
        onChange={e => props.setSearchInput(e.target.value)}
      />
      <IconButton
        aria-label={t('logViewer.filterBtn.tooltip')}
        size="small"
        onClick={toggleShouldFilter}
      >
        {props.shouldFilter ? (
          <FilterListIcon color="primary" />
        ) : (
          <FilterListIcon color="disabled" />
        )}
      </IconButton>
      {Boolean(props?.onCopyLog) ? (
        <ToolTip title={t('logViewer.copyBtn.tooltip')}>
          <IconButton
            aria-label={t('logViewer.copyBtn.tooltip')}
            size="small"
            onClick={props.onCopyLog}
          >
            <FileCopyIcon />
          </IconButton>
        </ToolTip>
      ) : null}
      {Boolean(props?.onDownloadLog) ? (
        <ToolTip title={t('logViewer.downloadBtn.tooltip')}>
          <IconButton
            aria-label={t('logViewer.downloadBtn.tooltip')}
            size="small"
            onClick={props.onDownloadLog}
          >
            <GetApp />
          </IconButton>
        </ToolTip>
      ) : null}
    </>
  );
}
