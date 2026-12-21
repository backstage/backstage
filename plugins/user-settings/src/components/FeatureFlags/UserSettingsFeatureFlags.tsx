/*
 * Copyright 2020 The Backstage Authors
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

import { useRef, useCallback, useMemo, useState } from 'react';
import List from '@material-ui/core/List';
import TextField from '@material-ui/core/TextField';
import IconButton from '@material-ui/core/IconButton';
import Grid from '@material-ui/core/Grid';
import Typography from '@material-ui/core/Typography';
import { EmptyFlags } from './EmptyFlags';
import { FlagItem } from './FeatureFlagsItem';
import {
  FeatureFlag,
  FeatureFlagsApi,
  featureFlagsApiRef,
  FeatureFlagState,
  useApi,
} from '@backstage/core-plugin-api';
import { InfoCard } from '@backstage/core-components';
import ClearIcon from '@material-ui/icons/Clear';
import {
  appLanguageApiRef,
  errorApiRef,
  translationApiRef,
  useTranslationRef,
} from '@backstage/frontend-plugin-api';
import { useTranslatedTitles } from '@internal/frontend';
import { userSettingsTranslationRef } from '../../translation';

export const sortFlags = (
  flags: FeatureFlag[],
  featureFlagsApi: FeatureFlagsApi,
): FeatureFlag[] => {
  const activeFlags = flags.filter(flag => featureFlagsApi.isActive(flag.name));
  const idleFlags = flags.filter(flag => !featureFlagsApi.isActive(flag.name));
  return [...activeFlags, ...idleFlags];
};

/** @public */
export const UserSettingsFeatureFlags = () => {
  const featureFlagsApi = useApi(featureFlagsApiRef);
  const inputRef = useRef<HTMLElement>();

  const initialFeatureFlags = featureFlagsApi.getRegisteredFlags();
  const initialFeatureFlagsSorted = sortFlags(
    initialFeatureFlags,
    featureFlagsApi,
  );
  const [featureFlags] = useState(initialFeatureFlagsSorted);

  const initialFlagState = Object.fromEntries(
    featureFlags.map(({ name }) => [name, featureFlagsApi.isActive(name)]),
  );

  const [state, setState] = useState<Record<string, boolean>>(initialFlagState);
  const [filterInput, setFilterInput] = useState<string>('');
  const { t } = useTranslationRef(userSettingsTranslationRef);

  const descriptionSelections = useMemo(
    () => featureFlags.map(flag => flag.descriptionTranslation),
    [featureFlags],
  );
  const translatedDescriptions = useTranslatedTitles({
    translationApi: useApi(translationApiRef),
    languageApi: useApi(appLanguageApiRef),
    errorApi: useApi(errorApiRef),
    selections: descriptionSelections,
  });

  const toggleFlag = useCallback(
    (flagName: string) => {
      const newState = featureFlagsApi.isActive(flagName)
        ? FeatureFlagState.None
        : FeatureFlagState.Active;

      featureFlagsApi.save({
        states: { [flagName]: newState },
        merge: true,
      });

      setState(prevState => ({
        ...prevState,
        [flagName]: newState === FeatureFlagState.Active,
      }));
    },
    [featureFlagsApi],
  );

  if (!featureFlags.length) {
    return <EmptyFlags />;
  }

  const clearFilterInput = () => {
    setFilterInput('');
    inputRef?.current?.focus();
  };

  const filteredFeatureFlags = featureFlags
    .map((featureFlag, index) => ({
      ...featureFlag,
      // Falls back to the plain description until the translation is loaded
      description: translatedDescriptions?.[index] ?? featureFlag.description,
    }))
    .filter(featureFlag => {
      const featureFlagName = featureFlag.name.toLowerCase();
      return featureFlagName.includes(filterInput.toLowerCase());
    });

  const Header = () => (
    <Grid container style={{ justifyContent: 'space-between' }}>
      <Grid item xs={6} md={8}>
        <Typography variant="h5">{t('featureFlags.title')}</Typography>
        <Typography variant="subtitle1">
          {t('featureFlags.description')}
        </Typography>
      </Grid>
      {featureFlags.length >= 10 && (
        <Grid item xs={6} md={4}>
          <TextField
            label={t('featureFlags.filterTitle')}
            style={{ display: 'flex', justifyContent: 'flex-end' }}
            inputRef={ref => ref && ref.focus()}
            InputProps={{
              ...(filterInput.length && {
                endAdornment: (
                  <IconButton
                    aria-label={t('featureFlags.clearFilter')}
                    onClick={clearFilterInput}
                    edge="end"
                  >
                    <ClearIcon />
                  </IconButton>
                ),
              }),
            }}
            onChange={e => setFilterInput(e.target.value)}
            value={filterInput}
          />
        </Grid>
      )}
    </Grid>
  );

  return (
    <InfoCard title={<Header />}>
      <List dense>
        {filteredFeatureFlags.map(featureFlag => {
          const enabled = Boolean(state[featureFlag.name]);

          return (
            <FlagItem
              key={featureFlag.name}
              flag={featureFlag}
              enabled={enabled}
              toggleHandler={toggleFlag}
            />
          );
        })}
      </List>
    </InfoCard>
  );
};
