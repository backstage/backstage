# Backstage UI Changelog Synchronization

## Overview

The Sync BUI Changelog workflow automates the synchronization
of the Backstage UI changelog using GitHub Actions.

Related issue: backstage/backstage#35228.

## Workflow trigger

The workflow runs when changes to packages/ui/CHANGELOG.md
are pushed to the master branch.

## Synchronization process

1. Checkout the repository.
2. Configure Node.js and Yarn.
3. Install the required dependencies.
4. Execute the changelog synchronization script.
5. Run the docs-ui linter.
6. Detect changes in the generated changelog files.
7. Commit and publish only the relevant files.
8. Generate a workflow execution summary.

## Change detection

The publication step checks staged changes only in:

- docs-ui/src/utils/changelogs/
- docs-ui/src/utils/changelog.ts

If no relevant changes exist, the workflow skips the commit
and reports that no files were published.

Unrelated repository changes are excluded from the commit.

## Execution summary

The GitHub Actions job summary displays:

- Job status.
- Number of changed changelog files.
- Publication status.
- Branch name.
- Workflow run number.

The summary is generated even when a previous step fails.

## Local regression tests

From the repository root, run:

    node --test docs-ui/scripts/sync-changelog-workflow.test.mjs

The tests cover:

- No generated changes.
- Unrelated repository changes.
- Publication of generated changelog files only.

Tests use temporary local Git repositories and do not push
changes to GitHub.

## Dry-run synchronization

After installing the project dependencies, run:

    cd docs-ui
    yarn sync:changelog:dry-run --skip-prs

This simulates changelog synchronization without writing
generated files or looking up pull request numbers.

## Security considerations

The production workflow uses a repository-managed service
account token. Credentials must not be stored in source files
or included in execution summaries.
