# Contributing to context-aware-mcp

Thank you for your interest in contributing!

## Prerequisites

- Node.js 18+
- npm

## Setup

```bash
git clone https://github.com/navjeet4real/context-aware-mcp.git
cd context-aware-mcp
npm install
npm run build
```

## Development Workflow

```bash
npm run build       # Compile TypeScript
npm test            # Run all tests (vitest)
npm run test:watch  # Run tests in watch mode
```

After making changes to `src/`, always rebuild before testing the CLI manually:

```bash
npm run build
node dist/cli/index.js --help
```

## Adding Services

Services are defined in `mcp-config.json` at runtime (not hardcoded). To add a service during development, use the CLI:

```bash
node dist/cli/index.js add-service --name my-service --keywords "foo,bar"
node dist/cli/index.js add-env --service my-service --env qa --url https://qa.example.com
```

Or edit `mcp-config.json` directly. The schema at `mcp-config.schema.json` documents all available fields. Each service requires at minimum a `keywords` array and at least one environment URL.

## Commit Conventions

This project follows [Conventional Commits](https://www.conventionalcommits.org/):

- `feat:` — new feature
- `fix:` — bug fix
- `docs:` — documentation only
- `refactor:` — code change that is neither a fix nor a feature
- `test:` — adding or updating tests
- `chore:` — maintenance tasks

## Pull Request Process

1. Fork the repository and create a branch from `main`.
2. Make your changes with appropriate tests.
3. Ensure all tests pass: `npm test`.
4. Ensure the build is clean: `npm run build`.
5. Open a pull request with a clear description of the change and why it is needed.
6. PRs require at least one review before merging.
