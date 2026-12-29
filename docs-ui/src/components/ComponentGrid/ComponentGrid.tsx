'use client';

import { useState } from 'react';
import { RiSearchLine } from '@remixicon/react';
import Link from 'next/link';
import { components } from '@/utils/data';
import badgeStyles from '@/components/ComponentGrid/DevXBadge.module.css';
import styles from './ComponentGrid.module.css';

const catalog = components
  .map(item => ({ ...item, packageName: item.packageName ?? '@backstage/ui' }))
  .sort((a, b) => a.title.localeCompare(b.title));
const packages = [
  'All',
  ...Array.from(new Set(catalog.map(item => item.packageName))),
];

export const ComponentGrid = () => {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState('All');
  const search = query.trim().toLowerCase();
  const matches = catalog.filter(
    item =>
      item.title.toLowerCase().includes(search) ||
      item.packageName.includes(search),
  );
  const visible = matches.filter(
    item => selected === 'All' || selected === item.packageName,
  );

  return (
    <>
      <label className={styles.search}>
        <RiSearchLine size={18} aria-hidden />
        <input
          type="search"
          aria-label="Find a component or package"
          placeholder="Find a component or package"
          value={query}
          onChange={event => setQuery(event.target.value)}
        />
      </label>
      <div
        className={styles.filters}
        role="group"
        aria-label="Filter by package"
      >
        {packages.map(name => (
          <button
            key={name}
            type="button"
            aria-pressed={selected === name}
            onClick={() => setSelected(name)}
          >
            {name}
            <span>
              {name === 'All'
                ? matches.length
                : matches.filter(item => item.packageName === name).length}
            </span>
          </button>
        ))}
      </div>
      {visible.length ? (
        <div className={styles.grid}>
          {visible.map(item => (
            <Link
              key={item.slug}
              href={`/components/${item.slug}`}
              className={styles.item}
            >
              {item.title}
              {item.packageName === '@backstage/ui-devx' && (
                <span className={badgeStyles.badge}>DevX</span>
              )}
            </Link>
          ))}
        </div>
      ) : (
        <p role="status">
          No matching components.{' '}
          <button
            type="button"
            className={styles.clear}
            onClick={() => {
              setQuery('');
              setSelected('All');
            }}
          >
            Clear filters
          </button>
        </p>
      )}
    </>
  );
};
