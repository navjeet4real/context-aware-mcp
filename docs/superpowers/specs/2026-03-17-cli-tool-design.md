# Design Spec: CLI Tool for context-aware-mcp

**Date:** 2026-03-17
**Status:** Approved
**Approach:** C — Single package with internal core boundary, extract later for VS Code extension

---

## 1. Problem Statement

Adding new services, environments, and swagger URIs to context-aware-mcp requires manually editing TypeScript source files (`src/config/services.ts`) and `.env`, then rebuilding. Integrating with Claude Code requires manually editing `~/.claude/mcp.json`. This friction blocks adoption and makes open-sourcing impractical.

## 2. Goals

- CLI tool with commands to manage services, environments, swagger URIs, and builds
- Runtime JSON config (`mcp-config.json`) replacing hardcoded TypeScript config
- Both interactive wizard and flag-based modes for all commands
- Publishable as a global npm package (`npx context-aware-mcp`)
- Listable on the MCP Registry via `mcp-publisher`
- Internal `src/core/` boundary for future extraction into monorepo (VS Code extension)
- Generic framework — not OpenStore-specific (OpenStore becomes a template)

## 3. Non-Goals

- Monorepo split (deferred to when VS Code extension work starts)
- VS Code extension implementation (future phase)
- Remote/HTTP MCP transport (stdio only for now)
- Authentication/auth middleware
- GUI/web dashboard

---

## 4. Project Structure

```
context-aware-mcp/
├── src/
│   ├── core/                        # Shared core (future extraction boundary)
│   │   ├── config/
│   │   │   ├── reader.ts            # Reads mcp-config.json at runtime
│   │   │   ├── writer.ts            # Writes/updates mcp-config.json
│   │   │   ├── schema.ts            # Zod schema for config validation
│   │   │   └── types.ts             # Config type definitions
│   │   └── index.ts                 # Core barrel export
│   ├── cli/                         # CLI layer
│   │   ├── commands/
│   │   │   ├── init.ts              # Initialize mcp-config.json
│   │   │   ├── add-service.ts       # Add a new service
│   │   │   ├── add-env.ts           # Add environment to a service
│   │   │   ├── set-swagger.ts       # Set swagger URI
│   │   │   ├── remove-service.ts    # Remove a service
│   │   │   ├── remove-env.ts        # Remove an environment
│   │   │   ├── list.ts              # List config
│   │   │   ├── build.ts             # Compile TypeScript
│   │   │   ├── install.ts           # Update .mcp.json / ~/.claude.json
│   │   │   └── validate.ts          # Validate config
│   │   ├── prompts/                 # @clack/prompts interactive flows
│   │   │   ├── add-service.ts
│   │   │   ├── add-env.ts
│   │   │   ├── set-swagger.ts
│   │   │   └── init.ts
│   │   └── index.ts                 # #!/usr/bin/env node — Commander setup
│   ├── server/                      # MCP server (refactored from current index.ts)
│   │   └── index.ts                 # MCP server entry, reads JSON config
│   ├── services/                    # Existing (api-client, intent-analyzer, etc.)
│   ├── tools/                       # Existing MCP tools
│   └── utils/                       # Existing utils
├── mcp-config.json                  # Generated config (gitignored for users)
├── mcp-config.schema.json           # JSON Schema for IDE autocompletion
├── package.json
└── tsconfig.json
```

Note: No `bin/` shim directory — `package.json` `bin` field points directly to `./dist/cli/index.js` which has the `#!/usr/bin/env node` shebang.

### Boundary Rule

`src/core/` imports nothing from `src/cli/` or `src/server/`. Both `cli/` and `server/` import from `core/`. This is the future monorepo extraction seam.

---

## 5. Config File Format (`mcp-config.json`)

```json
{
  "$schema": "./mcp-config.schema.json",
  "version": "1.0",
  "defaults": {
    "environment": "qa",
    "swaggerPath": "/api/docs-json"
  },
  "services": {
    "os-order": {
      "keywords": ["order", "checkout", "cart", "discount", "payment", "shipping"],
      "idPrefixes": ["ordr_"],
      "swaggerPath": "/api/docs-json",
      "type": "rest",
      "localOnly": false,
      "environments": {
        "local": { "url": "http://localhost:3001" },
        "qa": { "url": "https://qa-os-order.dev.gokwik.io" },
        "dev": { "url": "https://dev-os-order.dev.gokwik.io" },
        "sandbox": { "url": "https://sandbox-os-order.dev.gokwik.io" }
      }
    },
    "os-worker": {
      "keywords": ["worker", "job", "queue", "task", "sync"],
      "type": "rest",
      "localOnly": true,
      "environments": {
        "local": { "url": "http://localhost:3005" }
      }
    },
    "kafka": {
      "keywords": ["kafka", "topic", "message", "consumer", "producer"],
      "type": "kafka",
      "environments": {}
    }
  },
  "environmentKeywords": {
    "qa": ["from qa", "in qa", "qa environment", "qa env", "on qa"],
    "dev": ["from dev", "in dev", "dev environment", "development"],
    "local": ["locally", "from local", "local environment", "localhost"],
    "sandbox": ["from sandbox", "in sandbox", "sandbox environment"]
  },
  "kafka": {
    "clientId": "context-aware-mcp",
    "brokers": ["localhost:9092"],
    "ssl": false,
    "sasl": null
  }
}
```

### Design Decisions

- **`defaults.swaggerPath`** — services inherit unless they override
- **`type` field** — `"rest"` (default) or `"kafka"` distinguishes service types. Kafka service has no environments/URLs.
- **`localOnly` field** — when `true`, service only appears in local environment (e.g., `os-worker`)
- **`environmentKeywords`** — configurable, users can add `"staging"` or `"prod"`
- **`kafka.clientId`** — Kafka client identifier (was missing from original design)
- **Secrets stay in `.env`** — Kafka SASL credentials, merchant IDs, API keys. `merchantId` is NOT in config — it comes from `DEFAULT_MERCHANT_ID` env var or MCP tool parameter.
- **Validated with Zod** at startup and by `validate` command
- **JSON Schema** provided for IDE autocompletion
- **`version` field** for future config format migrations
- **`Environment` becomes `string`** — the static `type Environment = 'local' | 'qa' | 'dev' | 'sandbox'` union is replaced by dynamic `string` with runtime Zod validation. This affects all files that import the `Environment` type.

### Config Resolution Order (server)

1. `MCP_CONFIG_PATH` env var (explicit path)
2. `./mcp-config.json` (current directory)
3. `~/.config/context-aware-mcp/mcp-config.json` (global fallback)
4. Not found → exit with: `"No mcp-config.json found. Run 'npx context-aware-mcp init' to create one."`

---

## 6. CLI Commands

Entry: `npx context-aware-mcp <command>` or `context-aware-mcp <command>` (global install)

### Global Options

| Option | Description |
|--------|-------------|
| `--config <path>` | Path to mcp-config.json (overrides default resolution) |
| `--version` | Show version |
| `--help` | Show help |

### Command Reference

| Command | Flags Mode | Interactive Mode |
|---------|-----------|-----------------|
| `init` | `--template openstore\|blank` | Wizard: project name, default env, include examples? |
| `add-service` | `--name --keywords --id-prefixes --swagger-path --type --local-only` | Wizard: name → type → keywords → prefixes → swagger → localOnly? → add envs? |
| `add-env` | `--service --env --url` | Wizard: pick service → env name → URL |
| `set-swagger` | `--service --path` | Wizard: pick service → swagger path |
| `remove-service` | `--name` | Wizard: pick service → confirm |
| `remove-env` | `--service --env` | Wizard: pick service → pick env → confirm |
| `list` | `--service --json` | Pretty-printed table output |
| `build` | `--watch` | Compiles TypeScript, shows spinner |
| `install` | `--scope project\|user --target claude\|vscode\|all` | Wizard: pick scope → pick target |
| `validate` | (none needed) | Validates mcp-config.json, reports errors |

Note: `install --scope project` writes to `.mcp.json` (Claude) or `.vscode/mcp.json` (VS Code). `--scope user` writes to `~/.claude.json` (Claude).

### Dual-Mode Pattern

```typescript
export function addServiceCommand(program: Command) {
  program
    .command('add-service')
    .option('--name <name>', 'Service name')
    .option('--keywords <keywords>', 'Comma-separated keywords')
    .option('--id-prefixes <prefixes>', 'Comma-separated ID prefixes')
    .option('--swagger-path <path>', 'Swagger endpoint path')
    .action(async (options) => {
      const config = hasAllFlags(options, ['name', 'keywords'])
        ? parseFlags(options)
        : await addServicePrompt(options); // pre-fills provided flags

      await writeService(config);
    });
}
```

Partial flags are pre-filled in the wizard — e.g., `--name os-pay` skips the name prompt.

### `install` Command Output

Generates `.mcp.json` with `${VAR}` expansion for secrets:

```json
{
  "mcpServers": {
    "context-aware-mcp": {
      "command": "node",
      "args": ["./node_modules/context-aware-mcp/dist/server/index.js"],
      "env": {
        "MCP_CONFIG_PATH": "./mcp-config.json",
        "DEFAULT_MERCHANT_ID": "${DEFAULT_MERCHANT_ID}",
        "MCP_KAFKA_USERNAME": "${MCP_KAFKA_USERNAME}",
        "MCP_KAFKA_PASSWORD": "${MCP_KAFKA_PASSWORD}"
      }
    }
  }
}
```

Supports `--target claude` (`.mcp.json` / `~/.claude.json`) and `--target vscode` (`.vscode/mcp.json`).

---

## 7. Server Refactoring

### Files Changed

| File | Change |
|------|--------|
| `src/config/services.ts` | **Deleted** — replaced by `core/config/` |
| `src/index.ts` | **Moved** to `src/server/index.ts`, reads JSON config |
| `src/services/intent-analyzer.ts` | Accepts services object as parameter (DI). `Environment` type becomes `string`. |
| `src/services/swagger-cache.ts` | Receives config via DI. Resolves `swaggerPath` per-service with fallback to `defaults.swaggerPath`. No longer imports `SWAGGER_ENDPOINT` constant. |
| `src/services/api-client.ts` | Receives base URL from config. `Environment` type becomes `string`. |
| `src/services/kafka-client.ts` | Reads kafka config (including `clientId`) from JSON config instead of env vars |
| `src/utils/id-parser.ts` | Derives `ID_PREFIX_TO_RESOURCE` map and regex from config's `idPrefixes` at runtime instead of hardcoded values. Makes the framework generic. |
| `src/tools/*.ts` | Receive config via DI instead of importing SERVICES. `Environment` type becomes `string`. |

### Type Migration: `Environment`

The static `type Environment = 'local' | 'qa' | 'dev' | 'sandbox'` is replaced by `string` throughout the codebase. Validation moves from compile-time to runtime via Zod — the set of valid environments is derived from the config's `services[name].environments` keys and `environmentKeywords` keys. Every function signature that takes `Environment` will be updated to `string`.

### Migration Path

The `init --template openstore` command generates a `mcp-config.json` pre-filled with all 8 OpenStore services, effectively serving as the migration. There is no separate `migrate` command — the template IS the migration. Existing users run `context-aware-mcp init --template openstore`, review the generated config, and adjust as needed.

This is simpler and more reliable than parsing TypeScript source at runtime. The `urls.qa` property in the old config maps to `environments.qa.url` in the new format.

---

## 8. npm Package Configuration

```json
{
  "name": "context-aware-mcp",
  "version": "1.0.0",
  "description": "CLI + MCP server for intelligent API routing across microservices",
  "type": "module",
  "bin": {
    "context-aware-mcp": "./dist/cli/index.js"
  },
  "exports": {
    ".": "./dist/core/index.js",
    "./server": "./dist/server/index.js"
  },
  "files": ["dist", "mcp-config.schema.json", "README.md", "LICENSE"],
  "engines": { "node": ">=18" },
  "mcpName": "context-aware-mcp",
  "keywords": ["mcp", "model-context-protocol", "cli", "api-routing", "microservices"],
  "license": "MIT"
}
```

### New Dependencies

| Package | Purpose | Size |
|---------|---------|------|
| `commander` | CLI framework | 0 deps, ~174KB |
| `@clack/prompts` | Interactive wizard | Lightweight |
| `zod` | Config validation | Already common in MCP ecosystem |

### New Dev Dependencies

| Package | Purpose |
|---------|---------|
| `vitest` | Test runner |
| `@changesets/cli` | Version management + changelog |

### Open Source Files

| File | Purpose |
|------|---------|
| `CONTRIBUTING.md` | Dev setup, PR process |
| `CHANGELOG.md` | Automated via changesets |
| `CODE_OF_CONDUCT.md` | Contributor Covenant |
| `.github/workflows/ci.yml` | Lint, test, build on PRs |
| `.github/workflows/publish.yml` | npm publish with provenance on release |

### MCP Registry Flow

1. `npm publish` with provenance via GitHub Actions
2. `mcp-publisher init` → generates `server.json`
3. `mcp-publisher login github` → `mcp-publisher publish`

---

## 9. Testing Strategy

| Layer | What | Tool |
|-------|------|------|
| `core/config` | Read/write/validate JSON, schema validation, migration | Vitest unit tests |
| `cli/commands` | Each command with flags (non-interactive) | Vitest — mock fs, assert output |
| `cli/prompts` | Interactive flows | Manual QA only |
| `server` | Config loading, startup with valid/invalid config | Vitest integration tests |
| `install` | Correct `.mcp.json` / `.vscode/mcp.json` generation | Vitest — assert file output |
| E2E | `init` → `add-service` → `build` → `install` → server starts | E2E script |

---

## 10. Error Handling

| Scenario | Behavior |
|----------|----------|
| No config found (server) | Exit + hint: `Run 'npx context-aware-mcp init'` |
| No config found (CLI) | Error: `Run 'context-aware-mcp init' first.` |
| Invalid config | List Zod errors with path |
| Duplicate service | Error: `Service already exists. Use 'add-env'.` |
| Service not found | Error + list available services |
| Build fails | Show tsc output, exit code 1 |
| No dist/ on install | Error: `Run 'context-aware-mcp build' first.` |
| Invalid URL | Zod validates, helpful message |
| Permission denied | Error with path + suggestion |

**Principle:** Every error says what went wrong AND what to do next.

### Validation (Zod)

```typescript
const EnvironmentSchema = z.object({
  url: z.string().url("Must be a valid URL")
});

const ServiceSchema = z.object({
  keywords: z.array(z.string()).min(1, "At least one keyword required"),
  idPrefixes: z.array(z.string()).optional().default([]),
  swaggerPath: z.string().optional(),
  type: z.enum(["rest", "kafka"]).optional().default("rest"),
  localOnly: z.boolean().optional().default(false),
  environments: z.record(z.string(), EnvironmentSchema).default({})
});

const DefaultsSchema = z.object({
  environment: z.string().default("qa"),
  swaggerPath: z.string().default("/api/docs-json")
});

const KafkaSchema = z.object({
  clientId: z.string().default("context-aware-mcp"),
  brokers: z.array(z.string()).default(["localhost:9092"]),
  ssl: z.boolean().default(false),
  sasl: z.object({
    mechanism: z.enum(["plain", "scram-sha-256", "scram-sha-512"]),
    username: z.string(),
    password: z.string()
  }).nullable().default(null)
});

const ConfigSchema = z.object({
  $schema: z.string().optional(),
  version: z.string(),
  defaults: DefaultsSchema.default({}),
  services: z.record(z.string(), ServiceSchema).default({}),
  environmentKeywords: z.record(z.string(), z.array(z.string())).default({}),
  kafka: KafkaSchema.optional()
});
```

Note: `environments` on `ServiceSchema` allows empty `{}` for kafka-type services. REST services should have at least one environment — this is validated at the command level (not schema level) to allow incremental config building.

---

## 11. Future: VS Code Extension Path

When ready, extract `src/core/` into `@context-aware-mcp/core` in a monorepo. The VS Code extension will:

- Register via `vscode.lm.registerMcpServerDefinitionProvider`
- Declare `contributes.mcpServerDefinitionProviders` in package.json
- Use `McpStdioServerDefinition` transport
- Provide UI for add-service/add-env via webview panels
- Import config management from `@context-aware-mcp/core`
- Bundle with esbuild

This is deferred — the internal boundary in `src/core/` is the only preparation needed now.

---

## 12. Tech Stack Summary

| Concern | Choice | Rationale |
|---------|--------|-----------|
| CLI framework | Commander.js | 0 deps, 18-25ms startup, most adopted |
| Interactive prompts | @clack/prompts | Beautiful UI, actively maintained, 5007 dependents |
| Config validation | Zod | Type inference, detailed errors, MCP ecosystem standard |
| Config format | JSON with JSON Schema | IDE autocompletion, easy to read/write |
| Test runner | Vitest | ESM-native, TypeScript-first, fast |
| Module format | ESM | 2025+ standard, `"type": "module"` |
| Build | tsc (TypeScript compiler) | Already in use, sufficient for this project |
| Changelog | @changesets/cli | Automated versioning + changelog |
| npm publishing | GitHub Actions + provenance | Sigstore supply chain security |
| MCP Registry | mcp-publisher | Official CLI tool |
