# as-soon

A lightweight file watcher that executes commands as soon as files change.

## What is as-soon?

`as-soon` is a command-line tool that watches specified files or directories and automatically executes a command whenever changes are detected. It's perfect for development workflows where you need to rebuild, test, or restart processes whenever your code changes.

## Features

- **Simple and fast** - Watch files and execute commands with minimal configuration
- **Flexible watching** - Watch specific directories or the current working directory
- **Debounced execution** - Commands are debounced (200ms) to avoid excessive runs during rapid file changes
- **File creation support** - Can watch for files that don't exist yet and automatically start watching them once created
- **Environment variables** - Loads environment variables from `.env` files automatically
- **Directory recreation handling** - Automatically re-subscribes when watched directories are deleted and recreated

## Installation

```bash
npm install -g as-soon
# or
pnpm add -g as-soon
```

Or use it locally in your project:

```bash
npm install -D as-soon
# or
pnpm add -D as-soon
```

## Usage

### Basic Usage

Watch the current directory and execute a command on any file change:

```bash
as-soon command
```

### Watch Specific Directories

Use the `-w` flag to watch specific directories:

```bash
as-soon -w src -w public pnpm build
```

### Watch Specific Files

You can also watch specific files:

```bash
as-soon -w package.json -w tsconfig.json pnpm build
```

### Pass Arguments to Commands

Any arguments after the command are passed through:

```bash
as-soon pnpm test -- --watch
```

### Multiple Watch Paths

Watch multiple directories:

```bash
as-soon -w src -w test pnpm build
```

## How It Works

1. **Initial Execution**: The command runs immediately when you start as-soon
2. **File Watching**: It watches the specified directories (or current directory by default)
3. **Change Detection**: When files are added, modified, or deleted, it detects the changes
4. **Debounced Execution**: After a 200ms debounce period, the command executes again
5. **Continuous Watching**: The process continues until you stop it (Ctrl+C)

## Examples

### Development Workflow

Watch your source files and rebuild on changes:

```bash
as-soon -w src pnpm build
```

### Test Runner

Run tests whenever test files change:

```bash
as-soon -w test pnpm test
```

### Type Checking

Run TypeScript type checking on file changes:

```bash
as-soon -w src tsc --noEmit
```

### Multiple Workspaces

Watch multiple directories in a monorepo:

```bash
as-soon -w packages/app/src -w packages/lib/src pnpm build
```

### Watch Non-Existent Files

You can even watch for files that don't exist yet:

```bash
as-soon -w ./config/dev.ts pnpm build
```

This is useful for configuration files that might be created later.

## Command-Line Options

- `-w <path>` - Specify a directory or file to watch (can be used multiple times)
- `-m <mode>` or `--mode <mode>` - The mode whose env files are loaded (`.env.<mode>`, `.env.<mode>.local`)
- All other arguments are treated as the command to execute

## Environment Variables

as-soon automatically loads environment variables from `.env` files using `ldenv` (0.10), before it runs the command: `.env`, the files its `LDENV_EXTRA_FILES` names, `.env.local`, then `.env.<mode>` and `.env.<mode>.local` with a mode, and the folder `LDENV_BASE_FOLDER` names. A variable the environment already has keeps its value, and a reference such as `${PORT}` resolves against every file loaded, so `URL="http://127.0.0.1:${PORT}"` in `.env` takes `PORT` from an extra file. See [ldenv](https://github.com/wighawag/ldenv).

Since 0.2.0. as-soon 0.1 used ldenv 0.3, which ignores `LDENV_EXTRA_FILES`: such a reference expanded empty, and the command inherited the broken value as its environment, where it outranks the files its own ldenv reads.

## Releasing

A change comes with a changeset (`pnpm changeset`). Only `.github/workflows/release.yml` publishes: it opens a "Version Packages" pull request from the pending changesets, and merging it builds, tests and publishes from CI with npm provenance. Each version is tagged `v<version>` (from 0.0.2, except 0.1.2 and 0.1.3: no commit carries their version).

## License

MIT