# README - **_`@arpadroid/resources`_**

![version](https://img.shields.io/badge/version-1.1.3-lightblue)
![node version](https://img.shields.io/badge/node-%3E%3D22.22.0-lightyellow)
![npm version](https://img.shields.io/badge/npm-%3E%3D10.9.3-pink)

> **_Links:_** 🌐 [Repository](https://github.com/arpadroid/resources) | 📝 [Changelog](CHANGELOG.md) | 🐛 [Issues](https://github.com/arpadroid/resources/issues) | 🤝 [Contributing](#contributing)

> Browser resource and list data management for JavaScript and TypeScript applications. The package ships one ESM entry point with generated TypeScript declarations.

<details class="toc">
<summary><strong>📑 Table Of Contents</strong></summary>

- [Features](#-features)
- [Installation](#-installation)
- [Quick Start](#-quick-start)
- [Subpath Exports](#-subpath-exports)
- [Runtime API](#-runtime-api)
- [Module Format and Types](#-module-format-and-types)
- [Development](#-development)
- [Contributing](#contributing)
- [License](#-license)

</details>

## ✨ Features

🔄 **Resource Lifecycle** - Fetch, preprocess, update, and poll API-backed payloads<br>
📋 **List Management** - Add, update, remove, select, sort, search, paginate, and filter items<br>
🌐 **Router Integration** - React to route changes through the `@arpadroid/context` service registry<br>
🎯 **Type Declarations** - Generated declarations for the runtime exports and public configuration types<br>
🧹 **Lifecycle Cleanup** - Resource destruction clears polling and list state

## 📦 Installation

```bash
npm install @arpadroid/resources
```

Node.js 22.22 or newer and npm 10.9.3 or newer are supported. Runtime peers are `@arpadroid/context`, `@arpadroid/services`, and `@arpadroid/tools`.

## 🚀 Quick Start

Register the application services before constructing an API-backed resource. `Resource` reads the `apiService` and `ListResource` additionally reads the `router` service from `@arpadroid/context`.

```javascript
import { Resource } from '@arpadroid/resources';

const users = new Resource('/api/users', {
    id: 'users',
    query: { active: 'true' }
});

await users.fetch();
console.log(users.getPayload());
```

The root entry exports the runtime classes and lookup helper only:

```javascript
import { Resource, ListResource, ListFilter, getResource } from '@arpadroid/resources';

const list = new ListResource({
    id: 'active-users',
    isStatic: true,
    itemsPerPage: 20
});
await list.setItems([{ id: '1', title: 'Ada' }]);
await list.fetch();
console.log(list.getItems());
console.log(getResource('active-users') === list);
```

## 📦 Subpath Exports

The build-system configuration subpath is available to Arpadroid development tooling:

```javascript
import config from '@arpadroid/resources/arpadroid.config';
```

This subpath imports types from `@arpadroid/module` and is not part of the browser runtime API.

## 📖 Runtime API

### `Resource`

`new Resource(url, config)` creates an observable resource and registers it by `config.id` or its class name.

- `fetch()` performs concurrent or consecutive requests through the registered `apiService`.
- `getPayload()` returns a shallow copy of the normalized payload.
- `update(payload)` merges and emits an updated payload.
- `poll(onComplete, mustStopPolling, interval)` polls until the supplied condition returns `true`.
- `setUrl(url)`, `setConfig(config)`, `setFetch(fetch)`, and `destroy()` manage lifecycle state.

Override `validateResourcePayload()`, `getHeaders()`, `getQuery()`, `fetchPromises()`, and `_preprocessPayload()` when adapting a specialized resource.

### `ListResource`

`new ListResource(config)` extends `Resource` with static or API-backed list behavior.

- Query controls: `search()`, `setSort()`, `addSearchFilter()`, `addSortFilter()`, and `clearFilters()`.
- Collection operations: `setItems()`, `addItem()`, `addItems()`, `updateItem()`, `removeItem()`, and `getItem()`.
- Pagination: `getCurrentPage()`, `setCurrentPage()`, `getPerPage()`, and `getTotalPages()`.
- Selection: selection state is maintained in `selectedItems` and `selectedItemsById` when enabled.

Set `isStatic: true` to filter, sort, and paginate in-memory items. Without an explicit URL, list resources default to static mode.

### `ListFilter`

`new ListFilter(id, config, resource)` manages one filter value. It supports defaults, URL state, local-storage state, callbacks, request query preprocessing, and change signals through `value`, `setValue()`, `resetValue()`, `isActive()`, and `getOptions()`.

### `getResource(id)`

Returns the resource currently registered under the given ID.

## 🎯 Module Format and Types

The package is ESM-only (`"type": "module"`). Importing it requires browser globals and initializes the shared `window.arpadroidContext` registry plus the bundled tools unload listener, so the package correctly declares `sideEffects: true`.

TypeScript resolves declarations for the root export through the `exports.types` target. Public configuration declarations include `ResourceConfigType`, `ResourceResponseType`, `ListResourceConfigType`, `ListResourceItemType`, `ListResourceItemNodeType`, `ListFilterConfigType`, `ListFilterOptionType`, and `ListFilterOptionsType`.

The runtime targets browsers but has a Node.js engine contract for installation and development tooling. Browser-only features include `window`, `localStorage`, and `HTMLElement` usage in list filtering and item-node integration.

## 🧑‍💻 Development

```bash
npm ci
npm run clean
npm install
npm run build
npm run check:types
npm run lint
npm test
```

`clean` uses the standard `arpadroid-clean` lifecycle and removes installed dependencies, so reinstall immediately before running any `arpadroid-*` command. `prepublishOnly` runs the build, type, lint, and test gates against the installed release environment.

<div id="contributing"></div>

## 🤝 Contributing

This project has specific architectural goals. If you would like to contribute:

1. **[Open an issue](https://github.com/arpadroid/resources/issues/new)** describing your proposal.
2. Wait for maintainer feedback before coding.
3. PRs without prior discussion may be closed.

## 📄 License

MIT License - see [LICENSE](LICENSE) for details.
