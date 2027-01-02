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

import ListItem from '@material-ui/core/ListItem';
import ListItemText from '@material-ui/core/ListItemText';
import ListItemIcon from '@material-ui/core/ListItemIcon';
import Switch from '@material-ui/core/Switch';
import Tooltip from '@material-ui/core/Tooltip';
import { FeatureFlag } from '@backstage/core-plugin-api';
import { useEffect, useState } from 'react';
import {
  translationApiRef,
  useApi,
  useTranslationRef,
} from '@backstage/frontend-plugin-api';
import { userSettingsTranslationRef } from '../../translation';
import { TranslationFunction } from '@backstage/core-plugin-api/alpha';

type Props = {
  flag: FeatureFlag;
  enabled: boolean;
  toggleHandler: Function;
};

/**
 * Resolves the translated description of a feature flag, following language
 * changes. The plain description is used until the translation is loaded, and
 * for flags that do not have a translated description.
 */
const useFlagDescription = (flag: FeatureFlag): string | undefined => {
  const translationApi = useApi(translationApiRef);
  const selection = flag.descriptionTranslation;
  const ref = selection?.ref;
  const key = selection?.key;

  const [translated, setTranslated] = useState<string | undefined>(() => {
    if (!ref || !key) {
      return undefined;
    }
    const snapshot = translationApi.getTranslation<Record<string, string>>(ref);
    return snapshot.ready ? snapshot.t(key) : undefined;
  });

  useEffect(() => {
    if (!ref || !key) {
      setTranslated(undefined);
      return undefined;
    }
    const subscription = translationApi
      .translation$<Record<string, string>>(ref)
      .subscribe({
        next: snapshot => {
          if (snapshot.ready) {
            setTranslated(snapshot.t(key));
          }
        },
        // Keep showing the last known description if loading fails
        error: () => {},
      });
    return () => subscription.unsubscribe();
  }, [translationApi, ref, key]);

  return translated ?? flag.description;
};

const getSecondaryText = (
  flag: FeatureFlag,
  description: string | undefined,
  t: TranslationFunction<typeof userSettingsTranslationRef.T>,
) => {
  if (description) {
    return description;
  }
  return flag.pluginId
    ? t('featureFlags.flagItem.subtitle.registeredInPlugin', {
        pluginId: flag.pluginId,
      })
    : t('featureFlags.flagItem.subtitle.registeredInApplication');
};

export const FlagItem = ({ flag, enabled, toggleHandler }: Props) => {
  const { t } = useTranslationRef(userSettingsTranslationRef);
  const description = useFlagDescription(flag);

  return (
    <ListItem divider button onClick={() => toggleHandler(flag.name)}>
      <ListItemIcon>
        <Tooltip
          placement="top"
          arrow
          title={
            enabled
              ? t('featureFlags.flagItem.title.disable')
              : t('featureFlags.flagItem.title.enable')
          }
        >
          <Switch color="primary" checked={enabled} name={flag.name} />
        </Tooltip>
      </ListItemIcon>
      <ListItemText
        primary={flag.name}
        secondary={getSecondaryText(flag, description, t)}
      />
    </ListItem>
  );
};
