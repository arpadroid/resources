# Changelog

All notable changes to `@arpadroid/resources` are documented in this file.

## 1.1.3 - 2026-12-30

### Changed

- Synchronized every package version at `1.1.3`.
- Replaced local development file references with registry-resolvable ranges: `@arpadroid/module` at `^1.1.2` and other internal packages at `^1.1.0`.

## 1.1.2 - 2026-12-30

### Changed

- Synchronized the package and internal Arpadroid requirements with the coordinated `1.1.2` suite release.

## 1.1.1 - 2026-12-30

### Changed

- Synchronized the package version and release metadata with the coordinated Arpadroid `1.1.1` suite release.

## 1.1.0 - 2026-12-25

### Changed

- Aligned this package and its `@arpadroid` dependency requirements with the coordinated `1.1.0` release.

## 0.0.2 - 2026-12-24

### Fixed

- Moved `@arpadroid/module` from peer dependencies to development dependencies so published consumers no longer inherit the local `file:../module` reference.

## 0.0.1 - 2026-12-24

### Added

- ESM `Resource` abstraction for service-backed payload fetching, updates, validation, and polling.
- `ListResource` support for static and remote lists, filtering, sorting, searching, pagination, selection, and item lifecycle operations.
- `ListFilter` for request, URL, and local-storage-backed filter state.
- Generated TypeScript declarations for the public runtime and configuration types.
