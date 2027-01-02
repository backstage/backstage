'use client';

/**
 * Client-side re-export of UI component definitions.
 *
 * The 'use client' directive here creates a boundary that prevents Next.js
 * from analyzing the transitive dependencies (hooks) during SSR/SSG.
 *
 * This allows the UI package to remain pure and free of Next.js-specific
 * directives while still working correctly in the Next.js App Router.
 */
export * from '../../../packages/ui/src/definitions';
export { EmptyStateDefinition } from '../../../packages/ui-devx/src/components/EmptyState/definition';
export { ErrorPanelDefinition } from '../../../packages/ui-devx/src/components/ErrorPanel/definition';
export { LogViewerDefinition } from '../../../packages/ui-log-viewer/src/components/LogViewer/definition';
export { StatusDefinition } from '../../../packages/ui-devx/src/components/Status/definition';
