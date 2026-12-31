'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';
import {
  RiCodeSSlashLine,
  RiFileHistoryLine,
  RiHazeLine,
  RiPaletteLine,
  RiServiceLine,
  RiStackLine,
} from '@remixicon/react';
import { components, hooks } from '@/utils/data';
import badgeStyles from '@/components/ComponentGrid/DevXBadge.module.css';
import styles from './Navigation.module.css';

interface NavigationProps {
  onLinkClick?: () => void;
}

export const Navigation = ({ onLinkClick }: NavigationProps) => {
  const pathname = usePathname();

  return (
    <>
      <nav className={styles.topNav}>
        <ul>
          <li>
            <Link href="/" data-active={pathname === '/'} onClick={onLinkClick}>
              <RiHazeLine size={20} />
              Get Started
            </Link>
          </li>
          <li>
            <Link
              href="/tokens"
              data-active={pathname === '/tokens'}
              onClick={onLinkClick}
            >
              <RiPaletteLine size={20} />
              Tokens
            </Link>
          </li>
          <li>
            <div data-disabled={true}>
              <RiStackLine size={20} />
              Recipes (Soon)
            </div>
          </li>
          <li>
            <div data-disabled={true}>
              <RiServiceLine size={20} />
              Guides (Soon)
            </div>
          </li>
          <li>
            <Link
              href="/changelog"
              data-active={pathname === '/changelog'}
              onClick={onLinkClick}
            >
              <RiFileHistoryLine size={20} />
              Changelog
            </Link>
          </li>
        </ul>
      </nav>
      <Link
        href="/components"
        className={styles.sectionTitle}
        onClick={onLinkClick}
      >
        <RiCodeSSlashLine size={20} />
        <span>Components</span>
      </Link>
      {components.map(item => {
        const isActive = pathname === `/components/${item.slug}`;

        return (
          <Link
            href={`/components/${item.slug}`}
            key={item.slug}
            className={clsx(styles.line, {
              [styles.active]: isActive,
            })}
            onClick={onLinkClick}
          >
            <div className={styles.lineTitle}>{item.title}</div>
            {item.packageName === '@backstage/ui-devx' && (
              <span className={badgeStyles.badge}>DevX</span>
            )}
            <div className={styles.lineStatus}>
              {item.status === 'alpha' && 'Alpha'}
              {item.status === 'beta' && 'Beta'}
              {item.status === 'inProgress' && 'In Progress'}
              {item.status === 'stable' && 'Stable'}
              {item.status === 'deprecated' && 'Deprecated'}
            </div>
          </Link>
        );
      })}
      <div className={styles.sectionTitle}>
        <RiCodeSSlashLine size={20} /> <span>Hooks</span>
      </div>
      {hooks.map(item => {
        const isActive = pathname === `/hooks/${item.slug}`;
        return (
          <Link
            href={`/hooks/${item.slug}`}
            key={item.slug}
            className={clsx(styles.line, { [styles.active]: isActive })}
            onClick={onLinkClick}
          >
            <div className={styles.lineTitle}>{item.title}</div>
            <div className={styles.lineStatus}>
              {item.status === 'alpha' && 'Alpha'}
              {item.status === 'beta' && 'Beta'}
              {item.status === 'inProgress' && 'In Progress'}
              {item.status === 'stable' && 'Stable'}
              {item.status === 'deprecated' && 'Deprecated'}
            </div>
          </Link>
        );
      })}
    </>
  );
};
