# @freshworks/dew-components

> This repo contains the common React components for the Freshworks Dew 2.0 Design System

## Dependencies

[![dew-styles](https://img.shields.io/badge/@freshworks/dew--styles-0.0.1--nx--beta.1-green)](https://github.com/freshworks/fw-dew/tree/main/packages/dew-styles)

### Dev Dependencies

[![TailwindCSS](https://img.shields.io/badge/tailwindcss-3.4.15-blue)](https://tailwindcss.com/)
[![PostCSS RTLCSS](https://img.shields.io/badge/postcss--rtlcss-5.7.0-blue)](https://www.npmjs.com/package/postcss-rtlcss)
[![Vite TS Config Paths](https://img.shields.io/badge/vite--tsconfig--paths-5.1.4-blue)](https://www.npmjs.com/package/vite-tsconfig-paths)
[![Vite Plugin Compression](https://img.shields.io/badge/vite--plugin--compression2-1.3.3-blue)](https://www.npmjs.com/package/vite-plugin-compression2)

## 📋 Overview

This package provides the foundational React components for the Freshworks Dew 2.0 Design System, including buttons, inputs, and other UI elements.
These components are designed to be reusable and customizable, ensuring a consistent look and feel across applications.

## 🚀 Getting Started

> **📖 Full installation guide** — registry setup, stylesheet imports, theming, and troubleshooting:
> **[docs/GETTING_STARTED.md](../../docs/GETTING_STARTED.md)**

### Installation

```bash
pnpm add @freshworks/dew-components
```

or

```bash
npm install @freshworks/dew-components
```

or

```bash
yarn add @freshworks/dew-components
```

## 🔧 Development Commands

| Command                    | Description              |
| -------------------------- | ------------------------ |
| `nx build dew-components`  | Build the library        |
| `nx lint dew-components`   | Lint the library files   |
| `nx format dew-components` | Format the library files |

## 📚 Contents

### Components

- Browse all DEW components in Storybook: [https://dew.freshworkscorp.com/dew-3.0/](https://dew.freshworkscorp.com/dew-3.0/)

## Build

Run `nx build dew-components` to build the library.

## Running unit tests

Run `nx test dew-components` to execute the unit tests via [Vitest](https://vitest.dev/).
Run `pnpm test:unit:ci` to run unit tests in CI mode and generate coverage.

## 📝 Publishing

https://nx.dev/recipes/nx-release/automate-github-releases

To publish this package to the GitHub package registry:

1. Ensure you have the GitHub Personal Access Token set up in your `.zshrc` file:

   ```bash
   export GITHUB_TOKEN="xxx" or
   export GH_TOKEN="xxx"
   ```

   _Note: This token needs write access to the repository._

2. Run the release command in **dry-run** mode to check for any issues:

   ```
   npx nx release --projects=dew-components --dry-run
   ```

   This will simulate the release process without actually publishing anything.

   View the sample output from the dry-run command : [here](../../docs/logs/nx-release-components-pkg-output.txt)

3. If everything looks good, run the release command to publish the package:

   ```
   npx nx release --projects=dew-components
   ```

4. After the release, verify the published package on GitHub Packages
   https://github.com/freshworks/fw-dew/pkgs/npm/dew-components
