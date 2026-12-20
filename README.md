# Threekit Configurator Template

Configuration history, full snapshots, nested synchronization, camera exports and PDF persistence are documented in [Threekit capabilities](./docs/threekit-capabilities.md). Project settings live in `src/lib/configuratorSettings.ts`.

> by rkr (Ruslan Krasiuk)

A Vite-based React + TypeScript template for building Threekit product configurators as embeddable widgets.

---

Table of contents:

- [Threekit Configurator Template](#threekit-configurator-template)
    - [📦 Stack](#-stack)
    - [🚀 Quick start](#-quick-start)
    - [🤖 Commands](#-commands)
    - [🧶 Structure](#-structure)
        - [Core application structure](#core-application-structure)
        - [Configurator](#configurator)
        - [Threekit Context](#threekit-context)
        - [Services & API layer](#services--api-layer)
        - [Application configuration & utilities](#application-configuration--utilities)
        - [Global application files](#global-application-files)
            - [Build and output directories](#build-and-output-directories)
            - [Configuration files](#configuration-files)
            - [Linting and formatting configuration](#linting-and-formatting-configuration)
            - [Git and development configuration](#git-and-development-configuration)
            - [Editor and environment configurations](#editor-and-environment-configurations)
        - [Icons](#icons)
        - [Contexts](#contexts)
        - [Hooks](#hooks)
            - [Threekit hooks](#threekit-hooks)
            - [Query hooks](#query-hooks)
                - [Query Keys](#query-keys)
            - [Mutation hooks](#mutation-hooks)
        - [Utility functions](#utility-functions)
        - [Constants](#constants)
            - [Schemas](#schemas)
        - [Styles](#styles)
    - [✳️ Icons Usage](#️-icons-usage)
    - [🎮 Threekit Integration](#-threekit-integration)
        - [How it works](#how-it-works)
        - [Initialization flow](#initialization-flow)
        - [Saved configuration](#saved-configuration)
        - [Reading attributes reactively](#reading-attributes-reactively)
        - [Setting attributes](#setting-attributes)
        - [Undo / Redo](#undo--redo)
    - [🔨 Embed build](#-embed-build)
        - [Embedding in a client page](#embedding-in-a-client-page)
    - [Getting Started](#getting-started)

---

## 📦 Stack

- **[Vite](https://vitejs.dev)** - Lightning-fast build tool with HMR;
- **[React](https://react.dev)** - Core framework with compiler optimizations;
- **[TypeScript](https://www.typescriptlang.org)** - Type-safe development with strict mode;
- **[TanStack Query](https://tanstack.com/query/latest)** - Powerful async state management for REST API calls;
- **[TanStack Form](https://tanstack.com/form/latest)** - Type-safe form state management;
- **[Zustand](https://zustand-demo.pmnd.rs)** - Lightweight state management for configurator attributes;
- **[Zundo](https://github.com/charkour/zundo)** - Undo/redo middleware for Zustand;
- **[`@threekit-tools/treble`](https://www.npmjs.com/package/@threekit-tools/treble)** - React provider and hooks for Threekit player initialization;
- **CSS Modules** for component styles and scoped resets.
- **[Ky](https://github.com/sindresorhus/ky)** - Modern HTTP client;
- **[Zod](https://zod.dev)** - TypeScript-first schema validation;
- **[ESLint](https://eslint.org)**, **[Prettier](https://prettier.io)**, **[StyleLint](https://stylelint.io)**, **[Husky](https://typicode.github.io/husky)** - Code quality and formatting;

## 🚀 Quick start

Use Node 24 and npm 11. Run `npm ci`, copy `.env.local.example` to `.env.local`, then run `npm run dev`. Open http://localhost:9777. Without settings the app lists the missing fields and skips player startup.

### Environment variables

| Name | Purpose |
| --- | --- |
| `VITE_TK_ENV` | Threekit subdomain, default `preview`. For `admin-fts`, set the same three fields below to values for that environment. |
| `VITE_TK_PUBLIC_TOKEN` | Public browser token for the allowed host domains. |
| `VITE_TK_ORG_ID` | Organization ID. |
| `VITE_TK_ASSET_ID` | Product asset UUID v4. |
| `VITE_BASE` | Standalone deployment path, default `/`. |
| `VITE_API_URL` | Optional base URL for the separate application API. |
| `VITE_TREBLE_DEBUG`, `VITE_TREBLE_SCRIPTS` | Optional Treble flags, both default to false. |

Vite exposes public settings in the browser. Never put private API tokens in these fields. Restart Vite after edits and rebuild any published files. The player uses WebGL and the draft stage. Review the stage and token domain restrictions before publishing.

## 🤖 Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite and the TypeScript watcher on the local machine. |
| `npm run dev:host` | Expose Vite on the network for device testing. |
| `npm run dev:scan` | Enable React Scan during development. |
| `npm run tsc`, `npm run lint`, `npm test` | Check types, formatting, lint rules and Vitest tests. |
| `npm run build`, `npm run preview` | Build and serve the standalone site. |
| `npm run build:embed` | Build the single script described below. |
| `npm run analyze` | Write the standalone bundle report to `tmp/bundle.html`. |
| `npm run e2e` | Build isolated fixtures in `tmp` and check first start, accessibility and script integration in Chromium. |

Treble 0.0.104 still depends on React Redux 7 and Redux Toolkit 1. Their peer declarations stop at React 18, so npm may warn about React 19. Keep the lockfile and run the browser checks when upgrading.

Install the test browser once with `npx playwright install chromium --only-shell`. The browser tests intercept the player script. Use a real asset to verify WebGL rendering, history, camera exports and PDF uploads.

CI runs for pull requests and before Pages deployment. Set the public Threekit fields in GitHub Actions repository variables. Pages defaults to `/<repository-name>/`. Set `VITE_BASE=/` for a root domain.

## 🧶 Structure

### Core application structure

- `src/components` - contains shared components with business logic. These are reusable components that may include some business logic. Each component should consist of:
    - `index.tsx` - the component file itself;
    - `styles.module.css` - styles of component file. Use CSS Modules for component styles.
    - `types.ts` - types of component file (optional);
    - `hooks` - contains component hooks dir (optional). Should consist of:
        - `<hookName>.ts` - the hook file itself;
    - `constants.ts` - constants of component file (optional);
    - `utils` - utils dir of component file (optional). Should consist of:
        - `<utilName>.ts` - the util file itself;
    - `schemas.ts` - schemas of component file (optional);
    - `regexps.ts` - regexps of component file (optional);
    - `context` - the context dir of component file (optional). Should consist of:
        - `<ContextName>.tsx` - the context file itself;
    - `components` - the components dir of components (optional). Should consist of like `src/components`;

- `src/components/ui` - contains basic UI components without business logic like button, input etc.

### Configurator

- `src/configurator` - the root of the Threekit configurator UI. Contains the top-level layout and all configurator-specific components:
    - `index.tsx` - root configurator component, composes `<Player />` and `<Form />`;
    - `Player/` - wraps the Threekit player div and handles portal mounting via `usePlayerPortal`;
    - `Form/` - the attribute form UI. Reads attributes reactively from Zustand store and dispatches changes via `useSetAttribute`;

### Threekit Context

- `src/context/ThreekitContext/` - global context that provides Threekit API methods to the entire app:
    - `index.tsx` - `ThreekitContextProvider` and `useThreekit` hook;
    - `types.ts` - `ThreekitContextValue` interface;
    - `hooks/` - granular hooks built on top of `useThreekit` and Zustand store:
        - `useAttribute.ts` - reactively reads a single attribute by name from the store;
        - `useAttributes.ts` - reactively reads all attributes from the store;
        - `useSetAttribute.ts` - returns the `setAttribute` method;
        - `useGetTranslation.ts` - returns the `getTranslation` method;
        - `useGetRotation.ts` - returns the `getRotation` method;
        - `usePlayerStatus.ts` - returns `{ isLoaded, isProcessing }`;
        - `useUndoRedo.ts` - returns `{ undo, redo, canUndo, canRedo }`;

### Services & API layer

- `src/services` - contains service layer for API calls and external integrations:
    - `threekit/` - Threekit-specific service layer:
        - `api.ts` - REST API calls to Threekit (e.g. `getSavedConfiguration` for reading saved configuration metadata);
        - `store.ts` - Zustand store with zundo undo/redo for configurator attributes;
        - `queries.ts` - TanStack Query hooks for Threekit REST API;
        - `queryKeys.ts` - query key factories;
        - `types.ts` - Threekit attribute and configuration types;

### Application configuration & utilities

- `src/lib` - contains core application utilities and configurations:
    - `@http.ts` - Ky HTTP client instance;
    - `@queryClient.ts` - TanStack Query client configuration;
    - `constants.ts` - global application constants;
    - `types.ts` - global TypeScript type definitions;

### Global application files

- `src/hooks` - contains global hooks directory:
    - `useThreekitInit.ts` - captures the loaded full configuration as the reset baseline and initializes display attributes/history;
- `src/context` - global React context providers:
    - `ThreekitContext/` - see [Threekit Context](#threekit-context);
- `src/styles` - contains global style files:
    - `index.css` - the main CSS file;
- `src/threekit.d.ts` - global type declarations for `window.threekitPlayer` and `window.threekit`;
- `src/vite-env.d.ts` - Vite environment type definitions. Update this file every time you add new environment variables;
- `src/embed.tsx` - single entry point for the embed bundle;
- `public/` - static files such as images, fonts, favicons, etc.;

#### Build and output directories

- `dist/` - SPA build output (generated after `npm run build`);
- `dist-embed/` - embed bundle output (generated after `npm run build:embed`). Contains a single `threekit-embed.js` file ready for embedding;

#### Configuration files

- `index.html` - HTML template for local dev. Includes the `#threekit-player` mount div;
- `vite.config.ts` - Vite configuration with dual build modes (SPA and embed IIFE);
- `tsconfig.json` - main TypeScript configuration;
- `tsconfig.app.json` - TypeScript configuration for application code;
- `tsconfig.node.json` - TypeScript configuration for Node.js (Vite config);
- `package.json` - project dependencies, scripts, and metadata;

#### Linting and formatting configuration

- `eslint.config.js` - ESLint configuration;
- `prettier.config.js` - Prettier configuration;
- `.prettierignore` - files ignored by Prettier;
- `.stylelintrc` - Stylelint configuration for CSS;

#### Git and development configuration

- `.gitignore` - Git ignore rules;
- `.gitattributes` - Git attributes for line endings;
- `.husky/` - Git hooks for pre-commit and commit-msg validation;
- `commitlint.config.cjs` - commit message linting configuration;

#### Editor and environment configurations

- `.editorconfig` - consistent coding style across editors;
- `.npmrc` - NPM configuration;
- `.env.local.example` - example environment variables file;
- `.env.local` - local environment variables (create manually, never commit);

### Icons

Icons should be located at `src/icons` folder.

Every icon should:

- Have lowercase name with kebab case formatting (example: `profile.svg` or `arrow-left.svg`)

Prerequisites:

- Compress exported SVG with [SVGOMG](https://jakearchibald.github.io/svgomg/) tool

### Contexts

Contexts are optional for the root of the project and components.

No matter where the contexts appear, they should:

- Have a separate `contexts` folder inside the folder where they will be used
    - Global contexts should be located at `src/context/` folder
    - If a context is used inside a single component exclusively, create a `contexts` folder inside the component folder

Each context should:

- Have a pascal case name ending with `Context` (example: `ThreekitContext`)
- The context file name should match the context name inside the file

### Hooks

Hooks are optional for the root of the project and components.

No matter where the hooks appear, they should:

- Have a separate `hooks` folder inside the folder where they will be used
    - Global hooks should be located at `src/hooks/` folder
    - Component-level hooks stay inside the component folder and must not be used outside it

Each hook should:

- Have a camel case name, starting with `use` (example: `useThreekitInit.ts`)
- The hook file name should match the hook name inside the file

#### Threekit hooks

The following hooks are available globally from `src/context/ThreekitContext/hooks/`:

| Hook                  | Description                                                             |
| --------------------- | ----------------------------------------------------------------------- |
| `useAttribute(name)`  | Reactively reads a single attribute value from the store                |
| `useAttributes()`     | Reactively reads all attribute values from the store                    |
| `useSetAttribute()`   | Returns `setAttribute(name, value)` — serialized change + scene evaluation + history |
| `useGetTranslation()` | Returns `getTranslation(nodeId)` — reads node translation from scene    |
| `useGetRotation()`    | Returns `getRotation(nodeId)` — reads node rotation from scene          |
| `usePlayerStatus()`   | Returns `{ isLoaded, isProcessing }`                                    |
| `useUndoRedo()`       | Returns `{ undo, redo, canUndo, canRedo }`                                                |

Or use `useThreekit()` to access all of the above at once:

```ts
const { isLoaded, isProcessing, setAttribute, getTranslation, undo, redo } = useThreekit();
```

#### Query hooks

Query hooks can receive parameters like pagination or search. Pass arguments as a list, not as an object.

```ts
export const useGetSavedConfiguration = (configurationId: string) => {
    return useQuery({
        queryKey: THREEKIT_QUERY_KEYS.savedConfiguration(configurationId),
        queryFn: () => getSavedConfiguration(configurationId),
        enabled: !!configurationId,
    });
};
```

##### Query Keys

```ts
// src/services/threekit/queryKeys.ts

export const THREEKIT_QUERY_KEYS = {
    all: ['threekit'] as const,
    savedConfiguration(configurationId: string) {
        return [...THREEKIT_QUERY_KEYS.all, 'configuration', configurationId] as const;
    },
};
```

#### Mutation hooks

```ts
// src/services/threekit/api.ts
export const saveConfiguration = (config: Record<string, unknown>) => {...}

// src/services/threekit/queries.ts
export const saveConfigurationMutationOptions = () => {
    return mutationOptions({
        mutationFn: saveConfiguration,
    });
};

// somewhere in a component
const { mutate: save } = useMutation(saveConfigurationMutationOptions());
save(currentConfig);
```

### Utility functions

Utility functions are optional for the root of the project and components.

No matter where the utils appear, they should:

- Have a separate `utils` folder inside the folder where they will be used
    - Global utils should be located at `src/utils/` folder
    - Component-level utils must not be used outside their component folder

### Constants

There are 2 types of constants:

- Regular constants (`constants.ts`)
- Schema constants (`schemas/` folder — Zod schemas used across the project)

### Styles

The global styles are located inside `src/styles`:

- `index.css` - root styles (imports other global style files)
- `reset.css` - browser style reset
- `variables.css` - global CSS custom properties (optional)
- `fonts.css` - `@font-face` declarations (optional)

---

## ✳️ Icons Usage

> **Note:** We use `vite-plugin-svgr` to handle icons. This ensures that SVGs are transformed into React components and bundled directly into the JavaScript file, which is essential for **cross-origin** compatibility in embed builds.

1. Place icons in `src/icons/` with kebab-case naming:

```
src/
└── icons/
    ├── arrow-left.svg
    ├── search.svg
    └── arrow-right-circle.svg
```

2. To use an icon, import it with the ?react suffix. This tells Vite to treat the SVG as a React component:

```ts
import ArrowLeftIcon from '@/icons/arrow-left.svg?react';
```

3. Use as JSX:

```tsx
<ArrowLeftIcon className={s.icon} />
```

---

## 🎮 Threekit Integration

### How it works

The template uses `@threekit-tools/treble` (`ThreekitProvider`) to initialize the Threekit player and load the `threekit-player.js` script from the Threekit CDN. On top of that, a custom `ThreekitContextProvider` exposes all API methods via React context and keeps attribute state in a Zustand store.

Provider hierarchy in `embed.tsx`:

```
QueryClientProvider
  └── ThreekitProvider          ← initializes window.threekit via Treble
        └── ThreekitContextProvider   ← exposes useThreekit() and Zustand store
              └── Configurator
                    ├── Player  ← mounts the Threekit player div
                    └── Form    ← reads/writes attributes
```

### Initialization flow

After the Threekit player loads (`useThreekitInitStatus` returns `true`), `useThreekitInit` runs automatically inside `<Player />`:

1. Reads the full configuration, root attributes and registered nested attributes from the initialized Player;
2. Stores independent current and initial snapshots without adding history steps;
3. Clears history and sets `isLoaded = true` so the form renders. Repeated initialization of the same instance preserves the baseline.

Saved configuration restore is not handled here. Treble reads `?tkConfigId=` before player initialization, fetches the saved configuration, and passes it to Threekit as the initial configuration.

### Saved configuration

To open a saved configuration, append `?tkConfigId=<id>` to the page URL:

```
https://your-client-site.com/product-page?tkConfigId=EXIPiBA56
```

`@threekit-tools/treble` detects this parameter before creating the player, fetches the saved configuration, and starts the player with that configuration. After the player is loaded, `useThreekitInit` only syncs the resulting display attributes into the local Zustand store.

`getSavedConfiguration(configurationId)` is still available in `src/services/threekit/api.ts` if a project needs to read saved configuration data manually, for example custom `metadata` fields. Do not use it for post-load attribute restore.

### Reading attributes reactively

```tsx
import { useAttribute } from '@/context/ThreekitContext/hooks/useAttribute';

const ColorPicker = ({ attributeName }: { attributeName: string }) => {
    const attribute = useAttribute(attributeName);

    return (
        <div>
            {(attribute as any)?.values?.map((color: any) => (
                <button
                    key={color.assetId}
                    className={color.assetId === (attribute as any)?.value?.assetId ? 'active' : ''}
                />
            ))}
        </div>
    );
};
```

### Setting attributes

```tsx
import { useSetAttribute } from '@/context/ThreekitContext/hooks/useSetAttribute';

const ColorPicker = ({ attributeName }: { attributeName: string }) => {
    const setAttribute = useSetAttribute();

    const handleChange = (assetId: string) => {
        // Applies to Player, evaluates, then commits synchronized attributes and full history
        setAttribute(attributeName, { assetId });
    };

    return <button onClick={() => handleChange('some-asset-id')} />;
};
```

### Undo / Redo

```tsx
import { useUndoRedo } from '@/context/ThreekitContext/hooks/useUndoRedo';

const Controls = () => {
    const { undo, redo, canUndo, canRedo } = useUndoRedo();

    return (
        <>
            <button disabled={!canUndo} onClick={() => { void undo().catch(() => {}); }}>Undo</button>
            <button disabled={!canRedo} onClick={() => { void redo().catch(() => {}); }}>Redo</button>
        </>
    );
};
```

---

## 🔨 Embed build

The template supports two build modes controlled by the `BUILD_MODE` environment variable:

| Command               | Output                         | Format             | Use case                       |
| --------------------- | ------------------------------ | ------------------ | ------------------------------ |
| `npm run build`       | `dist/`                        | SPA                | Local dev / standalone hosting |
| `npm run build:embed` | `dist-embed/threekit-embed.js` | IIFE (single file) | Embedding in client pages      |

The embed script injects its CSS into the document head and includes local fonts and icons. The page still needs network access to the Threekit player, assets and APIs. Allow the script and injected styles in the host content security policy.

### Embedding in a client page

Add a mount div and load the embed script on the client's page:

```html
<!-- Mount container -->
<div id="threekit-player" style="width: 100%; height: 600px;"></div>

<!-- Embed script (host it on your CDN or Threekit Launchpad) -->
<script src="https://your-cdn.com/threekit-embed.js"></script>
```

To open a saved configuration, append `?tkConfigId=<id>` to the page URL.
