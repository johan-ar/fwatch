# fwatch

File watcher with hot reload for [Bun](https://bun.sh). Watches files matching a glob pattern and re-runs a command every time something changes. Kills the previous process before restarting — no orphan processes.

## Requirements

- [Bun](https://bun.sh) (any version)

## Install

### Global (recommended)

```bash
bun install -g fwatch
```

### From source

```bash
git clone https://github.com/johan-ar/fwatch.git
cd fwatch
bun install
```

## Usage

```
fwatch <pattern> --wd <working dir> -c "<command>"
```

| Option | Short | Default | Description |
|--------|-------|---------|-------------|
| `--command` | `-c` | last used command | Shell command to run on change |
| `--wd` | | `cwd` | Working directory to watch |
| `--timeout` | `-t` | `200` | Debounce delay in ms |
| `--help` | `-h` | | Show help |

The last command used is saved in a `.fwatch` file in the working directory, so you can omit `-c` on subsequent runs.

## Environment variables

When the command runs, fwatch injects:

| Variable | Description |
|----------|-------------|
| `$FWATCH_CHANGES` | Semicolon-separated list of changed files |
| `$FWATCH_WD` | Absolute path of the working directory |

## Examples

### Restart a Bun server on any JS file change

```bash
fwatch "**/*.js" -c "bun run server.js"
```

### Run tests on every TypeScript change

```bash
fwatch "**/*.ts" -c "bun test"
```

### Print which files changed

```bash
fwatch "*.js" -c "echo changed: \$FWATCH_CHANGES"
```

### Watch a specific directory

```bash
fwatch "**/*.go" --wd ./src -c "go run ."
```

### Chain multiple commands (stops on first failure)

```bash
fwatch "**/*.ts" -c "bun run lint; bun test; bun run build"
```

### Custom debounce (wait 500ms before re-running)

```bash
fwatch "**/*.js" -t 500 -c "bun run start"
```

### Use the saved command (omit `-c` after first run)

```bash
# First run — saves the command to .fwatch
fwatch "**/*.js" -c "bun run start"

# Next runs — reuses the saved command
fwatch "**/*.js"
```

## Keyboard shortcuts

| Key | Action |
|-----|--------|
| Any key | Re-run the command manually (when idle) |
| Ctrl+C (×2) | Kill the running process |
| Ctrl+C (when idle) | Exit fwatch |

## Run from source

```bash
bun run index.js "**/*.js" -c "echo changed"

# or with --watch for fwatch itself
bun --watch index.js "**/*.js" -c "bun test"
```
