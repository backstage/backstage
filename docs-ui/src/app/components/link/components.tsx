'use client';

import { Link } from '../../../../../packages/ui/src/components/Link/Link';
import { Flex } from '../../../../../packages/ui/src/components/Flex/Flex';
import { MemoryRouter } from 'react-router-dom';

export const Default = () => {
  return (
    <MemoryRouter>
      <Link href="/" variant="body-large">
        Sign up for Backstage
      </Link>
    </MemoryRouter>
  );
};

export const ExternalLink = () => {
  return (
    <MemoryRouter>
      <Flex gap="4" direction="column" align="start">
        <Link href="https://backstage.io" variant="body-large">
          https: link
        </Link>
        <Link href="http://backstage.io" variant="body-large">
          http: link
        </Link>
        <Link href="mailto:hello@backstage.io" variant="body-large">
          mailto: link
        </Link>
        <Link href="tel:+123456789" variant="body-large">
          tel: link
        </Link>
        <Link href="/" external="always" variant="body-large">
          Always external
        </Link>
        <Link href="https://backstage.io" external="no" variant="body-large">
          Never external
        </Link>
      </Flex>
    </MemoryRouter>
  );
};

export const NewTab = () => {
  return (
    <MemoryRouter>
      <Link href="https://backstage.io" target="_blank" variant="body-large">
        Opens in a new tab
      </Link>
    </MemoryRouter>
  );
};

export const AllVariants = () => {
  return (
    <MemoryRouter>
      <Flex gap="4" direction="column">
        <Link href="#" variant="title-large">
          title-large
        </Link>
        <Link href="#" variant="title-medium">
          title-medium
        </Link>
        <Link href="#" variant="title-small">
          title-small
        </Link>
        <Link href="#" variant="title-x-small">
          title-x-small
        </Link>
        <Link href="#" variant="body-large">
          body-large
        </Link>
        <Link href="#" variant="body-medium">
          body-medium
        </Link>
        <Link href="#" variant="body-small">
          body-small
        </Link>
        <Link href="#" variant="body-x-small">
          body-x-small
        </Link>
      </Flex>
    </MemoryRouter>
  );
};

export const AllColors = () => {
  return (
    <MemoryRouter>
      <Flex gap="2" direction="column">
        <Link href="#" color="primary" variant="body-large">
          Primary
        </Link>
        <Link href="#" color="secondary" variant="body-large">
          Secondary
        </Link>
        <Link href="#" color="danger" variant="body-large">
          Danger
        </Link>
        <Link href="#" color="warning" variant="body-large">
          Warning
        </Link>
        <Link href="#" color="success" variant="body-large">
          Success
        </Link>
        <Link href="#" color="info" variant="body-large">
          Info
        </Link>
      </Flex>
    </MemoryRouter>
  );
};

export const Weight = () => {
  return (
    <MemoryRouter>
      <Flex gap="4">
        <Link href="#" weight="regular" variant="body-large">
          Regular
        </Link>
        <Link href="#" weight="bold" variant="body-large">
          Bold
        </Link>
      </Flex>
    </MemoryRouter>
  );
};

export const Standalone = () => {
  return (
    <MemoryRouter>
      <Flex gap="4">
        <Link href="#" variant="body-large">
          Default link
        </Link>
        <Link href="#" variant="body-large" standalone>
          Standalone link
        </Link>
      </Flex>
    </MemoryRouter>
  );
};
