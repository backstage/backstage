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

import { JSX } from 'react';
import AsyncApi from '@asyncapi/react-component';
import '@asyncapi/react-component/styles/default.css';
import { makeStyles, alpha, darken } from '@material-ui/core/styles';
import { useTheme } from '@material-ui/core/styles';

/** @public */
export type AsyncApiResolver = {
  schema: string;
  order: number;
  canRead: boolean;
  read(uri: any): Promise<string>;
};

const useStyles = makeStyles(theme => ({
  root: {
    fontFamily: 'inherit',
    '& .bg-white': {
      background: 'none',
    },
    '& .text-4xl': {
      ...theme.typography.h3,
    },
    ' & h2': {
      ...theme.typography.h4,
    },
    '& .border': {
      borderColor: alpha(theme.palette.border, 0.1),
    },
    '& .min-w-min': {
      minWidth: 'fit-content',
    },
    '& .examples': {
      padding: '1rem',
    },
    '& .bg-teal-500': {
      backgroundColor: theme.palette.status.ok,
    },
    '& .bg-blue-500': {
      backgroundColor: theme.palette.info.main,
    },
    '& .bg-blue-400': {
      backgroundColor: theme.palette.info.light,
    },
    '& .bg-indigo-400': {
      backgroundColor: theme.palette.warning.main,
    },
    '& .text-teal-50': {
      color: theme.palette.status.ok,
    },
    '& .text-red-600': {
      color: theme.palette.error.main,
    },
    '& .text-orange-600': {
      color: theme.palette.warning.main,
    },
    '& .text-teal-500': {
      color: theme.palette.status.ok,
    },
    '& .text-blue-500': {
      color: theme.palette.info.main,
    },
    '& .-rotate-90': {
      '--tw-rotate': '0deg',
    },
    '& button': {
      ...theme.typography.button,
      borderRadius: theme.shape.borderRadius,
      color: theme.palette.primary.main,
      // override whatever may be in the theme's typography to ensure consistency with asyncapi
      textTransform: 'inherit',
    },
    '& a': {
      color: theme.palette.link,
    },
    '& a.no-underline': {
      ...theme.typography.button,
      background: 'none',
      boxSizing: 'border-box',
      minWidth: 64,
      borderRadius: theme.shape.borderRadius,
      transition: theme.transitions.create(
        ['background-color', 'box-shadow', 'border'],
        {
          duration: theme.transitions.duration.short,
        },
      ),
      padding: '5px 15px',
      color: theme.palette.primary.main,
      border: `1px solid ${alpha(theme.palette.primary.main, 0.5)}`,
      '&:hover': {
        textDecoration: 'none',
        border: `1px solid ${theme.palette.primary.main}`,
        backgroundColor: alpha(
          theme.palette.primary.main,
          theme.palette.action.hoverOpacity,
        ),
      },
    },
    '& li.no-underline': {
      '& a': {
        textDecoration: 'none',
        color: theme.palette.getContrastText(theme.palette.primary.main),
      },
    },
  },
  dark: {
    '& svg': {
      fill: theme.palette.text.primary,
    },
    '& .prose': {
      color: theme.palette.text.secondary,
      '& h3, code': {
        color: theme.palette.text.primary,
      },
      '& a': {
        color: theme.palette.link,
      },
    },
    '& .bg-gray-100, .bg-gray-200': {
      backgroundColor: theme.palette.background.default,
    },
    '& .text-gray-600': {
      color: theme.palette.grey['50'],
    },
    '& .text-gray-700': {
      color: theme.palette.grey['100'],
    },
    '& .panel--right': {
      background: darken(theme.palette.navigation.background, 0.1),
    },
    '& .examples': {
      backgroundColor: darken(theme.palette.navigation.background, 0.1),
      '& pre': {
        backgroundColor: darken(theme.palette.background.default, 0.2),
      },
    },
  },
}));

// Definition content comes from catalog entities whose origin isn't necessarily
// trusted, so external references are not resolved by default. Resolving the
// reference to a small valid document (rather than throwing or declining)
// keeps the parser from falling back to its built-in http/https readers, which
// would fetch the reference from the viewer's browser, while letting the rest
// of the definition render with a visible placeholder at the unresolved spot.
// Use the `resolvers` prop to opt in to external reference resolution.
const createExternalRefResolver = (schema: string): AsyncApiResolver => ({
  schema,
  order: 1,
  canRead: true,
  async read(uri: any) {
    return JSON.stringify({
      description: `External reference not resolved: ${uri.toString()}`,
    });
  },
});

type Props = {
  definition: string;
  resolvers?: AsyncApiResolver[];
};

export const AsyncApiDefinition = ({
  definition,
  resolvers,
}: Props): JSX.Element => {
  const classes = useStyles();
  const theme = useTheme();
  const classNames = `${classes.root} ${
    theme.palette.type === 'dark' ? classes.dark : ''
  }`;

  const config = {
    parserOptions: {
      __unstable: {
        resolver: {
          resolvers: [
            createExternalRefResolver('https'),
            createExternalRefResolver('http'),
          ],
        },
      },
    },
  };

  // Overwrite default resolvers if custom ones are set
  if (resolvers) {
    config.parserOptions.__unstable.resolver.resolvers = resolvers;
  }

  return (
    <div className={classNames}>
      <AsyncApi schema={definition} config={config} />
    </div>
  );
};
