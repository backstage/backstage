# @backstage/core-components

This package provides the core components used by Backstage plugins and apps

## Installation

Install the package via Yarn:

```sh
cd <package-dir> # if within a monorepo
yarn add @backstage/core-components
```

## Documentation

- [Backstage Readme](https://github.com/backstage/backstage/blob/master/README.md)
- [Backstage Documentation](https://backstage.io/docs)

## Code snippets

`CodeSnippet` syntax-highlights snippets of any size for most languages. For
the `bash`, `livescript`, `scilab`, `stan`, `csharp`, and `perl` grammars
(including their highlight.js aliases), and for the `shell`, `dockerfile`,
`mojolicious`, `pgsql`, and `http` grammars that embed one of them, snippets
longer than 4,096 UTF-16 code units are displayed in full without syntax
highlighting, line numbers or `highlightedNumbers` line highlights, to avoid
excessive processing of untrusted input.
Long snippets in other supported languages are also displayed this way until
their own grammar has loaded, since highlighting before that falls back to
auto-detection with every loaded grammar. Languages without a grammar, such as
`text`, are not affected and keep their line numbers. Snippets displayed without
highlighting retain the selected theme, and the copy button, when enabled,
still copies the entire snippet.
