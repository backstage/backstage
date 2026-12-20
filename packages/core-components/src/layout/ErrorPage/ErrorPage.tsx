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

import Grid from '@material-ui/core/Grid';
import { makeStyles } from '@material-ui/core/styles';
import Typography from '@material-ui/core/Typography';
import { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Link } from '../../components/Link';
import { useSupportConfig } from '../../hooks';
import { MicDrop } from './MicDrop';
import { StackDetails } from './StackDetails';
import { coreComponentsTranslationRef } from '../../translation';
import { useTranslationRef } from '@backstage/core-plugin-api/alpha';

interface IErrorPageProps {
  status?: string;
  statusMessage: string;
  additionalInfo?: ReactNode;
  supportUrl?: string;
  stack?: string;
}

/**
 * @public
 * @deprecated Legacy ErrorPage styling. See {@link ErrorPage} for migration guidance.
 */
export type ErrorPageClassKey = 'container' | 'title' | 'subtitle';

const useStyles = makeStyles(
  theme => ({
    container: {
      padding: theme.spacing(8),
      [theme.breakpoints.down('xs')]: {
        padding: theme.spacing(2),
      },
    },
    title: {
      paddingBottom: theme.spacing(5),
      [theme.breakpoints.down('xs')]: {
        paddingBottom: theme.spacing(4),
        fontSize: theme.typography.h3.fontSize,
      },
    },
    subtitle: {
      color: theme.palette.textSubtle,
    },
  }),
  { name: 'BackstageErrorPage' },
);

/**
 * Error page with status and description
 *
 * @public
 * @deprecated In the new frontend system, use `NotFoundErrorPage` from
 * `@backstage/frontend-plugin-api` for missing pages or `ErrorDisplay` from
 * the same package for retryable plugin errors. Pass the plugin,
 * error, and reset callback to `ErrorDisplay`. For other status pages,
 * compose your own page using `@backstage/ui`.
 */
export function ErrorPage(props: IErrorPageProps) {
  const {
    status = '',
    statusMessage,
    additionalInfo,
    supportUrl,
    stack,
  } = props;
  const classes = useStyles();
  const navigate = useNavigate();
  const support = useSupportConfig();
  const { t } = useTranslationRef(coreComponentsTranslationRef);

  return (
    <Grid container className={classes.container}>
      <Grid item xs={12} sm={8} md={4}>
        <Typography
          data-testid="error"
          variant="body1"
          className={classes.subtitle}
        >
          {t('errorPage.subtitle', { status, statusMessage })}
        </Typography>
        <Typography variant="body1" className={classes.subtitle}>
          {additionalInfo}
        </Typography>
        <Typography variant="h2" className={classes.title}>
          {t('errorPage.title')}
        </Typography>
        <Typography variant="h6" className={classes.title}>
          <Link to="#" data-testid="go-back-link" onClick={() => navigate(-1)}>
            {t('errorPage.goBack')}
          </Link>
          ... or please{' '}
          <Link to={supportUrl || support.url}>contact support</Link> if you
          think this is a bug.
        </Typography>
        {stack && <StackDetails stack={stack} />}
      </Grid>
      <MicDrop />
    </Grid>
  );
}
