import {
  childrenPropDefs,
  classNamePropDefs,
  stylePropDefs,
  type PropDef,
} from '@/utils/propDefs';
import { Chip } from '@/components/Chip';

export const linkPropDefs: Record<string, PropDef> = {
  href: {
    type: 'string',
    description:
      'URL the link navigates to. Supports internal and external URLs.',
  },
  target: {
    type: 'enum | string',
    values: ['_self', '_blank', '_parent', '_top'],
    description: (
      <>
        Where to open the link. Opening links in a new tab with{' '}
        <Chip>_blank</Chip> is not recommended, including for external links,
        see{' '}
        <a href="https://www.w3.org/WAI/WCAG22/Techniques/general/G200">
          WCAG technique G200
        </a>
        .
      </>
    ),
  },
  external: {
    type: 'enum',
    values: ['auto', 'always', 'no', 'true', 'false'],
    default: 'auto',
    description: (
      <>
        Whether the link leads outside of the application. External links get{' '}
        <Chip>rel="noreferrer noopener"</Chip> and show an external link icon
        that opens the destination in a new tab. <Chip>auto</Chip> treats{' '}
        <Chip>http://</Chip> and <Chip>https://</Chip> destinations as external.{' '}
        <Chip>always</Chip> (or <Chip>true</Chip>) forces it and <Chip>no</Chip>{' '}
        (or <Chip>false</Chip>) disables it.
      </>
    ),
  },
  rel: {
    type: 'string',
    description: (
      <>
        Relationship to the linked page. Replaces the{' '}
        <Chip>noreferrer noopener</Chip> default of external links.
      </>
    ),
  },
  title: {
    type: 'string',
    description: 'Tooltip text shown on hover. Useful for accessibility.',
  },
  variant: {
    type: 'enum',
    values: [
      'title-large',
      'title-medium',
      'title-small',
      'title-x-small',
      'body-large',
      'body-medium',
      'body-small',
      'body-x-small',
    ],
    default: 'body-medium',
    responsive: true,
    description:
      'Typography style. Title variants for headings, body for paragraph text.',
  },
  weight: {
    type: 'enum',
    values: ['regular', 'bold'],
    default: 'regular',
    responsive: true,
    description: (
      <>
        Font weight. Use <Chip>bold</Chip> for emphasis.
      </>
    ),
  },
  color: {
    type: 'enum',
    values: ['primary', 'secondary', 'danger', 'warning', 'success', 'info'],
    default: 'primary',
    responsive: true,
    description:
      'Text color. Status colors (danger, warning, success) for contextual links.',
  },
  truncate: {
    type: 'boolean',
    description:
      'Truncates text with ellipsis when it overflows its container.',
    default: 'false',
  },
  noTrack: {
    type: 'boolean',
    description:
      'Suppresses the automatic analytics click event, e.g. if you already have custom tracking.',
  },
  standalone: {
    type: 'boolean',
    description: 'Removes underline by default. Underline appears on hover.',
    default: 'false',
  },
  ...childrenPropDefs,
  ...classNamePropDefs,
  ...stylePropDefs,
};
