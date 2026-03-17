# CLI Tool Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add CLI commands to context-aware-mcp for managing services, environments, swagger URIs, and builds — replacing hardcoded TypeScript config with runtime JSON.

**Architecture:** Single package (Approach C) with internal `src/core/` boundary. Server reads `mcp-config.json` at runtime. CLI uses Commander.js + @clack/prompts for dual-mode (flags + interactive). All existing services/tools refactored to accept config via dependency injection.

**Tech Stack:** TypeScript, Commander.js, @clack/prompts, Zod, Vitest, ESM

**Spec:** `docs/superpowers/specs/2026-03-17-cli-tool-design.md`

---

## File Map

### New Files (create)

| File | Responsibility |
|------|---------------|
| `src/core/config/schema.ts` | Zod schemas for config validation |
| `src/core/config/types.ts` | TypeScript types inferred from Zod |
| `src/core/config/reader.ts` | Load + validate mcp-config.json |
| `src/core/config/writer.ts` | Read-modify-write mcp-config.json |
| `src/core/index.ts` | Core barrel export |
| `src/cli/index.ts` | CLI entry point (Commander setup, shebang) |
| `src/cli/commands/init.ts` | `init` command |
| `src/cli/commands/add-service.ts` | `add-service` command |
| `src/cli/commands/add-env.ts` | `add-env` command |
| `src/cli/commands/set-swagger.ts` | `set-swagger` command |
| `src/cli/commands/remove-service.ts` | `remove-service` command |
| `src/cli/commands/remove-env.ts` | `remove-env` command |
| `src/cli/commands/list.ts` | `list` command |
| `src/cli/commands/build.ts` | `build` command |
| `src/cli/commands/install.ts` | `install` command |
| `src/cli/commands/validate.ts` | `validate` command |
| `src/cli/prompts/init.ts` | Interactive init wizard |
| `src/cli/prompts/add-service.ts` | Interactive add-service wizard |
| `src/cli/prompts/add-env.ts` | Interactive add-env wizard |
| `src/cli/prompts/set-swagger.ts` | Interactive set-swagger wizard |
| `src/cli/templates/openstore.ts` | OpenStore template config data |
| `src/server/index.ts` | MCP server entry (refactored from src/index.ts) |
| `mcp-config.schema.json` | JSON Schema for IDE autocompletion |
| `tests/core/config/schema.test.ts` | Schema validation tests |
| `tests/core/config/reader.test.ts` | Config reader tests |
| `tests/core/config/writer.test.ts` | Config writer tests |
| `tests/cli/commands/init.test.ts` | Init command tests |
| `tests/cli/commands/add-service.test.ts` | Add-service command tests |
| `tests/cli/commands/install.test.ts` | Install command tests |
| `vitest.config.ts` | Vitest configuration |

### Modified Files

| File | Change |
|------|--------|
| `package.json` | Add bin, exports, deps, scripts |
| `tsconfig.json` | Add tests exclude |
| `src/services/intent-analyzer.ts` | DI: accept config as param instead of importing SERVICES |
| `src/services/swagger-cache.ts` | DI: accept config, resolve swaggerPath per service |
| `src/services/api-client.ts` | DI: accept config, Environment → string |
| `src/services/kafka-client.ts` | DI: accept KafkaConfig from JSON |
| `src/utils/id-parser.ts` | DI: derive prefixes/services from config |
| `src/tools/smart-api-call.ts` | DI: receive config |
| `src/tools/call-api.ts` | DI: receive config |
| `src/tools/fetch-swagger.ts` | DI: receive config |
| `src/tools/list-services.ts` | DI: receive config |
| `src/tools/kafka-tools.ts` | DI: receive config |

### Deleted Files

| File | Reason |
|------|--------|
| `src/config/services.ts` | Replaced by core/config + mcp-config.json |
| `src/index.ts` | Moved to src/server/index.ts |

---

## Task 1: Project Setup — Dependencies & Configuration

**Files:**
- Modify: `package.json`
- Modify: `tsconfig.json`
- Create: `vitest.config.ts`

- [ ] **Step 1: Install new dependencies**

```bash
cd "/Users/navjeetkajal/Desktop/primathon projects/context-aware-mcp"
npm install commander @clack/prompts zod
npm install -D vitest
```

- [ ] **Step 2: Update package.json**

Add `bin`, `exports`, `mcpName`, update `scripts`, `keywords`, `files`:

```json
{
  "bin": {
    "context-aware-mcp": "./dist/cli/index.js"
  },
  "exports": {
    ".": "./dist/core/index.js",
    "./server": "./dist/server/index.js"
  },
  "files": ["dist", "mcp-config.schema.json", "README.md", "LICENSE"],
  "mcpName": "context-aware-mcp",
  "scripts": {
    "build": "tsc",
    "start": "node dist/server/index.js",
    "dev": "tsc && node dist/server/index.js",
    "clean": "rm -rf dist",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "keywords": ["mcp", "model-context-protocol", "cli", "api-routing", "microservices"]
}
```

- [ ] **Step 3: Create vitest.config.ts**

```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
  },
});
```

- [ ] **Step 4: Update tsconfig.json**

Add `tests` to exclude:

```json
{
  "exclude": ["node_modules", "dist", "tests"]
}
```

- [ ] **Step 5: Verify build still works**

```bash
npm run build
```

Expected: No errors (existing code compiles).

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json tsconfig.json vitest.config.ts
git commit -m "chore: add CLI dependencies and project config"
```

---

## Task 2: Core Config Layer — Schema, Types, Reader, Writer

**Files:**
- Create: `src/core/config/schema.ts`
- Create: `src/core/config/types.ts`
- Create: `src/core/config/reader.ts`
- Create: `src/core/config/writer.ts`
- Create: `src/core/index.ts`
- Create: `tests/core/config/schema.test.ts`
- Create: `tests/core/config/reader.test.ts`
- Create: `tests/core/config/writer.test.ts`

- [ ] **Step 1: Write schema tests**

Create `tests/core/config/schema.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { ConfigSchema, ServiceSchema } from '../../../src/core/config/schema.js';

describe('ConfigSchema', () => {
  it('validates a minimal valid config', () => {
    const config = {
      version: '1.0',
      services: {},
    };
    const result = ConfigSchema.safeParse(config);
    expect(result.success).toBe(true);
  });

  it('applies defaults for missing optional fields', () => {
    const config = { version: '1.0' };
    const result = ConfigSchema.parse(config);
    expect(result.defaults.environment).toBe('qa');
    expect(result.defaults.swaggerPath).toBe('/api/docs-json');
    expect(result.services).toEqual({});
    expect(result.environmentKeywords).toEqual({});
  });

  it('validates a full config with services', () => {
    const config = {
      version: '1.0',
      services: {
        'os-order': {
          keywords: ['order', 'checkout'],
          idPrefixes: ['ordr_'],
          type: 'rest',
          environments: {
            qa: { url: 'https://qa-os-order.example.com' },
          },
        },
      },
    };
    const result = ConfigSchema.safeParse(config);
    expect(result.success).toBe(true);
  });

  it('rejects service with no keywords', () => {
    const service = {
      keywords: [],
      environments: { qa: { url: 'https://example.com' } },
    };
    const result = ServiceSchema.safeParse(service);
    expect(result.success).toBe(false);
  });

  it('rejects invalid URL in environment', () => {
    const service = {
      keywords: ['test'],
      environments: { qa: { url: 'not-a-url' } },
    };
    const result = ServiceSchema.safeParse(service);
    expect(result.success).toBe(false);
  });

  it('defaults type to rest and localOnly to false', () => {
    const service = {
      keywords: ['test'],
      environments: { qa: { url: 'https://example.com' } },
    };
    const result = ServiceSchema.parse(service);
    expect(result.type).toBe('rest');
    expect(result.localOnly).toBe(false);
  });

  it('allows kafka type with empty environments', () => {
    const service = {
      keywords: ['kafka'],
      type: 'kafka',
      environments: {},
    };
    const result = ServiceSchema.safeParse(service);
    expect(result.success).toBe(true);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npx vitest run tests/core/config/schema.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 3: Create `src/core/config/schema.ts`**

```typescript
import { z } from 'zod';

export const EnvironmentSchema = z.object({
  url: z.string().url('Must be a valid URL'),
});

export const ServiceSchema = z.object({
  keywords: z.array(z.string()).min(1, 'At least one keyword required'),
  idPrefixes: z.array(z.string()).optional().default([]),
  swaggerPath: z.string().optional(),
  type: z.enum(['rest', 'kafka']).optional().default('rest'),
  localOnly: z.boolean().optional().default(false),
  environments: z.record(z.string(), EnvironmentSchema).default({}),
});

export const DefaultsSchema = z.object({
  environment: z.string().default('qa'),
  swaggerPath: z.string().default('/api/docs-json'),
});

export const KafkaSchema = z.object({
  clientId: z.string().default('context-aware-mcp'),
  brokers: z.array(z.string()).default(['localhost:9092']),
  ssl: z.boolean().default(false),
  sasl: z
    .object({
      mechanism: z.enum(['plain', 'scram-sha-256', 'scram-sha-512']),
      username: z.string(),
      password: z.string(),
    })
    .nullable()
    .default(null),
});

export const ConfigSchema = z.object({
  $schema: z.string().optional(),
  version: z.string(),
  defaults: DefaultsSchema.default({}),
  services: z.record(z.string(), ServiceSchema).default({}),
  environmentKeywords: z.record(z.string(), z.array(z.string())).default({}),
  kafka: KafkaSchema.optional(),
});
```

- [ ] **Step 4: Create `src/core/config/types.ts`**

```typescript
import { z } from 'zod';
import {
  ConfigSchema,
  ServiceSchema,
  DefaultsSchema,
  KafkaSchema,
  EnvironmentSchema,
} from './schema.js';

export type McpConfig = z.infer<typeof ConfigSchema>;
export type ServiceConfig = z.infer<typeof ServiceSchema>;
export type DefaultsConfig = z.infer<typeof DefaultsSchema>;
export type KafkaConfig = z.infer<typeof KafkaSchema>;
export type EnvironmentConfig = z.infer<typeof EnvironmentSchema>;

export type ServiceType = 'rest' | 'kafka';
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
```

- [ ] **Step 5: Run schema tests**

```bash
npx vitest run tests/core/config/schema.test.ts
```

Expected: All PASS.

- [ ] **Step 6: Write reader tests**

Create `tests/core/config/reader.test.ts`:

```typescript
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readConfig, resolveConfigPath } from '../../../src/core/config/reader.js';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

vi.mock('node:fs');

const VALID_CONFIG = JSON.stringify({
  version: '1.0',
  services: {
    'test-service': {
      keywords: ['test'],
      environments: { qa: { url: 'https://qa.example.com' } },
    },
  },
});

describe('resolveConfigPath', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    delete process.env.MCP_CONFIG_PATH;
  });

  it('uses MCP_CONFIG_PATH env var when set', () => {
    process.env.MCP_CONFIG_PATH = '/custom/path/mcp-config.json';
    vi.mocked(fs.existsSync).mockReturnValue(true);
    expect(resolveConfigPath()).toBe('/custom/path/mcp-config.json');
  });

  it('falls back to CWD mcp-config.json', () => {
    vi.mocked(fs.existsSync).mockImplementation((p) => {
      return String(p) === path.join(process.cwd(), 'mcp-config.json');
    });
    expect(resolveConfigPath()).toBe(path.join(process.cwd(), 'mcp-config.json'));
  });

  it('returns null when no config found', () => {
    vi.mocked(fs.existsSync).mockReturnValue(false);
    expect(resolveConfigPath()).toBeNull();
  });
});

describe('readConfig', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('reads and validates a config file', () => {
    vi.mocked(fs.existsSync).mockReturnValue(true);
    vi.mocked(fs.readFileSync).mockReturnValue(VALID_CONFIG);
    const config = readConfig('/fake/mcp-config.json');
    expect(config.services['test-service'].keywords).toEqual(['test']);
  });

  it('throws on invalid JSON', () => {
    vi.mocked(fs.existsSync).mockReturnValue(true);
    vi.mocked(fs.readFileSync).mockReturnValue('not json');
    expect(() => readConfig('/fake/mcp-config.json')).toThrow();
  });

  it('throws on schema validation failure', () => {
    vi.mocked(fs.existsSync).mockReturnValue(true);
    vi.mocked(fs.readFileSync).mockReturnValue(JSON.stringify({ version: '1.0', services: { bad: { keywords: [] } } }));
    expect(() => readConfig('/fake/mcp-config.json')).toThrow();
  });
});
```

- [ ] **Step 7: Create `src/core/config/reader.ts`**

```typescript
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { ConfigSchema } from './schema.js';
import type { McpConfig } from './types.js';

export function resolveConfigPath(configFlag?: string): string | null {
  // 1. Explicit flag
  if (configFlag) {
    return fs.existsSync(configFlag) ? configFlag : null;
  }

  // 2. MCP_CONFIG_PATH env var
  const envPath = process.env.MCP_CONFIG_PATH;
  if (envPath && fs.existsSync(envPath)) {
    return envPath;
  }

  // 3. CWD
  const cwdPath = path.join(process.cwd(), 'mcp-config.json');
  if (fs.existsSync(cwdPath)) {
    return cwdPath;
  }

  // 4. Global fallback
  const globalPath = path.join(os.homedir(), '.config', 'context-aware-mcp', 'mcp-config.json');
  if (fs.existsSync(globalPath)) {
    return globalPath;
  }

  return null;
}

export function readConfig(configPath: string): McpConfig {
  const raw = fs.readFileSync(configPath, 'utf-8');
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`Invalid JSON in config file: ${configPath}`);
  }
  return ConfigSchema.parse(parsed);
}

export function readConfigOrExit(configFlag?: string): { config: McpConfig; configPath: string } {
  const configPath = resolveConfigPath(configFlag);
  if (!configPath) {
    console.error('No mcp-config.json found. Run \'npx context-aware-mcp init\' to create one.');
    process.exit(1);
  }
  const config = readConfig(configPath);
  return { config, configPath };
}
```

- [ ] **Step 8: Run reader tests**

```bash
npx vitest run tests/core/config/reader.test.ts
```

Expected: All PASS.

- [ ] **Step 9: Write writer tests**

Create `tests/core/config/writer.test.ts`:

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { writeConfig, addService, removeService, addEnvironment, removeEnvironment, setSwaggerPath } from '../../../src/core/config/writer.js';
import fs from 'node:fs';

vi.mock('node:fs');

const BASE_CONFIG = {
  version: '1.0' as const,
  defaults: { environment: 'qa', swaggerPath: '/api/docs-json' },
  services: {},
  environmentKeywords: {},
};

describe('addService', () => {
  it('adds a new service to config', () => {
    const config = { ...BASE_CONFIG, services: {} };
    const updated = addService(config, 'os-pay', {
      keywords: ['payment', 'refund'],
      idPrefixes: ['pay_'],
      type: 'rest',
      localOnly: false,
      environments: { qa: { url: 'https://qa-pay.example.com' } },
    });
    expect(updated.services['os-pay']).toBeDefined();
    expect(updated.services['os-pay'].keywords).toEqual(['payment', 'refund']);
  });

  it('throws on duplicate service name', () => {
    const config = {
      ...BASE_CONFIG,
      services: { 'os-pay': { keywords: ['pay'], idPrefixes: [], type: 'rest' as const, localOnly: false, environments: {} } },
    };
    expect(() =>
      addService(config, 'os-pay', { keywords: ['pay'], idPrefixes: [], type: 'rest', localOnly: false, environments: {} })
    ).toThrow("Service 'os-pay' already exists");
  });
});

describe('removeService', () => {
  it('removes an existing service', () => {
    const config = {
      ...BASE_CONFIG,
      services: { 'os-pay': { keywords: ['pay'], idPrefixes: [], type: 'rest' as const, localOnly: false, environments: {} } },
    };
    const updated = removeService(config, 'os-pay');
    expect(updated.services['os-pay']).toBeUndefined();
  });

  it('throws on unknown service', () => {
    expect(() => removeService(BASE_CONFIG, 'os-nope')).toThrow("Service 'os-nope' not found");
  });
});

describe('addEnvironment', () => {
  it('adds env to existing service', () => {
    const config = {
      ...BASE_CONFIG,
      services: { 'os-pay': { keywords: ['pay'], idPrefixes: [], type: 'rest' as const, localOnly: false, environments: {} } },
    };
    const updated = addEnvironment(config, 'os-pay', 'qa', 'https://qa.example.com');
    expect(updated.services['os-pay'].environments.qa.url).toBe('https://qa.example.com');
  });
});

describe('setSwaggerPath', () => {
  it('sets swagger path on a service', () => {
    const config = {
      ...BASE_CONFIG,
      services: { 'os-pay': { keywords: ['pay'], idPrefixes: [], type: 'rest' as const, localOnly: false, environments: {} } },
    };
    const updated = setSwaggerPath(config, 'os-pay', '/docs/swagger');
    expect(updated.services['os-pay'].swaggerPath).toBe('/docs/swagger');
  });
});

describe('writeConfig', () => {
  it('writes JSON to file', () => {
    vi.mocked(fs.writeFileSync).mockImplementation(() => {});
    writeConfig('/fake/path.json', BASE_CONFIG);
    expect(fs.writeFileSync).toHaveBeenCalledWith(
      '/fake/path.json',
      expect.stringContaining('"version": "1.0"'),
      'utf-8'
    );
  });
});
```

- [ ] **Step 10: Create `src/core/config/writer.ts`**

```typescript
import fs from 'node:fs';
import type { McpConfig, ServiceConfig } from './types.js';

export function writeConfig(configPath: string, config: McpConfig): void {
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n', 'utf-8');
}

export function addService(
  config: McpConfig,
  name: string,
  service: Omit<ServiceConfig, 'idPrefixes' | 'swaggerPath'> & { idPrefixes?: string[]; swaggerPath?: string }
): McpConfig {
  if (config.services[name]) {
    throw new Error(`Service '${name}' already exists. Use 'add-env' to add environments.`);
  }
  return {
    ...config,
    services: {
      ...config.services,
      [name]: {
        keywords: service.keywords,
        idPrefixes: service.idPrefixes ?? [],
        swaggerPath: service.swaggerPath,
        type: service.type ?? 'rest',
        localOnly: service.localOnly ?? false,
        environments: service.environments ?? {},
      },
    },
  };
}

export function removeService(config: McpConfig, name: string): McpConfig {
  if (!config.services[name]) {
    throw new Error(`Service '${name}' not found. Available: ${Object.keys(config.services).join(', ')}`);
  }
  const { [name]: _, ...rest } = config.services;
  return { ...config, services: rest };
}

export function addEnvironment(config: McpConfig, serviceName: string, envName: string, url: string): McpConfig {
  const service = config.services[serviceName];
  if (!service) {
    throw new Error(`Service '${serviceName}' not found. Available: ${Object.keys(config.services).join(', ')}`);
  }
  return {
    ...config,
    services: {
      ...config.services,
      [serviceName]: {
        ...service,
        environments: {
          ...service.environments,
          [envName]: { url },
        },
      },
    },
  };
}

export function removeEnvironment(config: McpConfig, serviceName: string, envName: string): McpConfig {
  const service = config.services[serviceName];
  if (!service) {
    throw new Error(`Service '${serviceName}' not found.`);
  }
  if (!service.environments[envName]) {
    throw new Error(`Environment '${envName}' not found on service '${serviceName}'.`);
  }
  const { [envName]: _, ...restEnvs } = service.environments;
  return {
    ...config,
    services: {
      ...config.services,
      [serviceName]: { ...service, environments: restEnvs },
    },
  };
}

export function setSwaggerPath(config: McpConfig, serviceName: string, swaggerPath: string): McpConfig {
  const service = config.services[serviceName];
  if (!service) {
    throw new Error(`Service '${serviceName}' not found.`);
  }
  return {
    ...config,
    services: {
      ...config.services,
      [serviceName]: { ...service, swaggerPath },
    },
  };
}
```

- [ ] **Step 11: Create `src/core/index.ts`**

```typescript
export { ConfigSchema, ServiceSchema, DefaultsSchema, KafkaSchema, EnvironmentSchema } from './config/schema.js';
export type { McpConfig, ServiceConfig, DefaultsConfig, KafkaConfig, EnvironmentConfig, ServiceType, HttpMethod } from './config/types.js';
export { resolveConfigPath, readConfig, readConfigOrExit } from './config/reader.js';
export { writeConfig, addService, removeService, addEnvironment, removeEnvironment, setSwaggerPath } from './config/writer.js';
```

- [ ] **Step 12: Run all core tests**

```bash
npx vitest run tests/core/
```

Expected: All PASS.

- [ ] **Step 13: Commit**

```bash
git add src/core/ tests/core/
git commit -m "feat: add core config layer with schema, reader, writer"
```

---

## Task 3: Refactor Services to Accept Config via DI

This is the critical refactoring — every service file currently imports from `src/config/services.ts`. They need to accept config as a parameter instead.

**Files:**
- Modify: `src/services/intent-analyzer.ts`
- Modify: `src/services/swagger-cache.ts`
- Modify: `src/services/api-client.ts`
- Modify: `src/services/kafka-client.ts`
- Modify: `src/utils/id-parser.ts`

- [ ] **Step 1: Refactor `src/utils/id-parser.ts`**

Replace hardcoded `SERVICES` import with config parameter:

```typescript
import type { McpConfig } from '../core/config/types.js';

export interface ParsedId {
  id: string;
  prefix: string;
  service: string | null;
  resourceType: string | null;
}

export function buildIdPrefixMap(config: McpConfig): { prefixToService: Record<string, string>; regex: RegExp } {
  const prefixToService: Record<string, string> = {};
  const allPrefixes: string[] = [];

  for (const [serviceName, serviceConfig] of Object.entries(config.services)) {
    for (const prefix of serviceConfig.idPrefixes) {
      prefixToService[prefix.toLowerCase()] = serviceName;
      allPrefixes.push(prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    }
  }

  const regex = allPrefixes.length > 0
    ? new RegExp(`\\b(${allPrefixes.join('|')})[\\w]+`, 'gi')
    : /(?!)/; // never-matching regex if no prefixes

  return { prefixToService, regex };
}

export function extractIds(text: string, config: McpConfig): ParsedId[] {
  const { prefixToService, regex } = buildIdPrefixMap(config);
  const ids: ParsedId[] = [];
  const matches = text.match(regex) || [];

  for (const match of matches) {
    const prefix = match.substring(0, match.indexOf('_') + 1).toLowerCase();
    ids.push({
      id: match,
      prefix,
      service: prefixToService[prefix] || null,
      resourceType: null, // Deferred: S2 recommendation
    });
  }

  return ids;
}

export function getServiceFromId(id: string, config: McpConfig): string | null {
  const underscoreIndex = id.indexOf('_');
  if (underscoreIndex === -1) return null;
  const prefix = id.substring(0, underscoreIndex + 1).toLowerCase();

  for (const [serviceName, serviceConfig] of Object.entries(config.services)) {
    if (serviceConfig.idPrefixes.some(p => p.toLowerCase() === prefix)) {
      return serviceName;
    }
  }
  return null;
}
```

- [ ] **Step 2: Refactor `src/services/intent-analyzer.ts`**

Key changes:
- `analyzeIntent(query, config)` — takes config as second param
- `detectEnvironment` uses `config.environmentKeywords`
- `detectService` uses `config.services`
- `getAvailableServices` uses `config.services`
- Remove all imports from `../config/services.js`
- `Environment` type becomes `string`

Replace the file content. The function signatures change:

```typescript
import type { McpConfig } from '../core/config/types.js';
import { extractIds, type ParsedId } from '../utils/id-parser.js';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
export type KafkaOperation = 'list' | 'describe' | 'read' | 'consume' | 'produce';

const KAFKA_OPERATION_KEYWORDS: Record<KafkaOperation, string[]> = {
  list: ['list', 'show', 'all', 'topics'],
  describe: ['describe', 'info', 'details', 'metadata', 'partitions'],
  read: ['read', 'get', 'fetch', 'messages', 'view'],
  consume: ['consume', 'consumer', 'group', 'lag', 'offset'],
  produce: ['produce', 'publish', 'send', 'write'],
};

export interface AnalyzedIntent {
  service: string | null;
  environment: string;
  method: HttpMethod;
  ids: ParsedId[];
  confidence: number;
  matchedKeywords: string[];
  suggestedEndpoint: string | null;
  merchantId: string | null;
}

const METHOD_KEYWORDS: Record<HttpMethod, string[]> = {
  GET: ['get', 'fetch', 'retrieve', 'show', 'list', 'find', 'search', 'view', 'read', 'check'],
  POST: ['create', 'add', 'new', 'insert', 'submit', 'post'],
  PUT: ['update', 'modify', 'change', 'edit', 'set', 'put'],
  DELETE: ['delete', 'remove', 'destroy', 'cancel'],
  PATCH: ['patch', 'partial update'],
};

export function analyzeIntent(query: string, config: McpConfig): AnalyzedIntent {
  const lowerQuery = query.toLowerCase();
  const environment = detectEnvironment(lowerQuery, config);
  const ids = extractIds(query, config);
  const method = detectMethod(lowerQuery);
  const { service, matchedKeywords, confidence } = detectService(lowerQuery, ids, config);
  const merchantId = extractMerchantId(query);
  const suggestedEndpoint = buildSuggestedEndpoint(ids, method);

  return { service, environment, method, ids, confidence, matchedKeywords, suggestedEndpoint, merchantId };
}

function detectEnvironment(query: string, config: McpConfig): string {
  for (const [env, keywords] of Object.entries(config.environmentKeywords)) {
    for (const keyword of keywords) {
      if (query.includes(keyword)) {
        return env;
      }
    }
  }
  return config.defaults.environment;
}

function detectMethod(query: string): HttpMethod {
  for (const [method, keywords] of Object.entries(METHOD_KEYWORDS) as [HttpMethod, string[]][]) {
    for (const keyword of keywords) {
      const regex = new RegExp(`\\b${keyword}\\b`, 'i');
      if (regex.test(query)) {
        return method;
      }
    }
  }
  return 'GET';
}

function detectService(query: string, ids: ParsedId[], config: McpConfig): { service: string | null; matchedKeywords: string[]; confidence: number } {
  for (const id of ids) {
    if (id.service) {
      return { service: id.service, matchedKeywords: [id.prefix], confidence: 0.95 };
    }
  }

  let bestMatch: { service: string; keywords: string[]; score: number } | null = null;

  for (const [serviceName, serviceConfig] of Object.entries(config.services)) {
    const matchedKeywords: string[] = [];
    for (const keyword of serviceConfig.keywords) {
      const regex = new RegExp(`\\b${keyword}\\b`, 'i');
      if (regex.test(query)) {
        matchedKeywords.push(keyword);
      }
    }
    if (matchedKeywords.length > 0) {
      const score = matchedKeywords.length / serviceConfig.keywords.length;
      if (!bestMatch || score > bestMatch.score || (score === bestMatch.score && matchedKeywords.length > bestMatch.keywords.length)) {
        bestMatch = { service: serviceName, keywords: matchedKeywords, score };
      }
    }
  }

  if (bestMatch) {
    return { service: bestMatch.service, matchedKeywords: bestMatch.keywords, confidence: Math.min(0.5 + bestMatch.keywords.length * 0.15, 0.9) };
  }
  return { service: null, matchedKeywords: [], confidence: 0 };
}

function extractMerchantId(query: string): string | null {
  const patterns = [
    /merchant[- ]?(?:mid|id)?[:\s]+([a-zA-Z0-9_-]+)/i,
    /using merchant\s+([a-zA-Z0-9_-]+)/i,
    /for merchant\s+([a-zA-Z0-9_-]+)/i,
  ];
  for (const pattern of patterns) {
    const match = query.match(pattern);
    if (match) return match[1];
  }
  return null;
}

function buildSuggestedEndpoint(ids: ParsedId[], method: HttpMethod): string | null {
  if (ids.length === 0) return null;
  const primaryId = ids[0];
  if (primaryId.resourceType && ['GET', 'PUT', 'DELETE', 'PATCH'].includes(method)) {
    return `/api/${primaryId.resourceType}/${primaryId.id}`;
  }
  return null;
}

export function getAvailableServices(environment: string, config: McpConfig): string[] {
  return Object.entries(config.services)
    .filter(([_, serviceConfig]) => {
      if (serviceConfig.localOnly && environment !== 'local') return false;
      if (serviceConfig.type === 'kafka') return true;
      return serviceConfig.environments[environment] !== undefined;
    })
    .map(([name]) => name);
}

export function detectKafkaOperation(query: string): KafkaOperation | null {
  const lowerQuery = query.toLowerCase();
  for (const [operation, keywords] of Object.entries(KAFKA_OPERATION_KEYWORDS) as [KafkaOperation, string[]][]) {
    for (const keyword of keywords) {
      if (new RegExp(`\\b${keyword}\\b`, 'i').test(lowerQuery)) return operation;
    }
  }
  return null;
}

export function isKafkaQuery(query: string): boolean {
  const kafkaKeywords = ['kafka', 'topic', 'topics', 'message', 'messages', 'event', 'events', 'consumer', 'producer', 'partition', 'partitions', 'offset', 'offsets', 'lag', 'consumer group'];
  const lowerQuery = query.toLowerCase();
  return kafkaKeywords.some(kw => new RegExp(`\\b${kw}\\b`, 'i').test(lowerQuery));
}

export function extractTopicName(query: string): string | null {
  const patterns = [
    /(?:topic|from|in)\s+['""]?([a-zA-Z0-9_.-]+)['""]?/i,
    /['""]([a-zA-Z0-9_.-]+)['""]?\s+topic/i,
    /topic[:\s]+['""]?([a-zA-Z0-9_.-]+)['""]?/i,
  ];
  for (const pattern of patterns) {
    const match = query.match(pattern);
    if (match) return match[1];
  }
  return null;
}
```

- [ ] **Step 3: Refactor `src/services/swagger-cache.ts`**

Key changes:
- `fetchSwagger(service, environment, config)` — takes config param
- Resolves swaggerPath per-service with fallback to defaults
- Remove `SERVICES` and `SWAGGER_ENDPOINT` imports
- `Environment` → `string`

Replace the imports and `fetchSwagger` function. The cache, interfaces, and helper functions stay the same. Main change is lines 1, 65-108:

```typescript
// Line 1: Remove old import, add config type
import type { McpConfig } from '../core/config/types.js';

// getCacheKey: change Environment to string
function getCacheKey(service: string, environment: string): string {
  return `${service}:${environment}`;
}

// fetchSwagger: add config param, resolve swaggerPath
export async function fetchSwagger(service: string, environment: string, config: McpConfig): Promise<SwaggerSpec | null> {
  const cacheKey = getCacheKey(service, environment);
  const cached = swaggerCache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached.spec;
  }

  const serviceConfig = config.services[service];
  if (!serviceConfig) return null;

  const envConfig = serviceConfig.environments[environment];
  if (!envConfig) return null;

  const swaggerPath = serviceConfig.swaggerPath ?? config.defaults.swaggerPath;

  try {
    const response = await fetch(`${envConfig.url}${swaggerPath}`);
    if (!response.ok) {
      console.error(`Failed to fetch swagger for ${service} (${environment}): ${response.status}`);
      return null;
    }
    const spec = await response.json() as SwaggerSpec;
    swaggerCache.set(cacheKey, { spec, fetchedAt: Date.now() });
    return spec;
  } catch (error) {
    console.error(`Error fetching swagger for ${service} (${environment}):`, error);
    return null;
  }
}

// clearCache: change Environment to string
export function clearCache(service?: string, environment?: string): void {
  // ... same implementation
}
```

- [ ] **Step 4: Refactor `src/services/api-client.ts`**

Key changes:
- Remove `SERVICES`, `DEFAULT_MERCHANT_ID` imports
- `callApi` takes config param, resolves URL from config
- `Environment` → `string`
- Merchant ID from `process.env.DEFAULT_MERCHANT_ID` fallback stays (env var)

```typescript
// Line 1: Replace import
import type { McpConfig } from '../core/config/types.js';
import type { HttpMethod } from './intent-analyzer.js';

export interface ApiRequest {
  service: string;
  environment: string;  // was Environment
  endpoint: string;
  method: HttpMethod;
  body?: unknown;
  headers?: Record<string, string>;
  merchantId?: string | null;
}

// callApi: add config param
export async function callApi(request: ApiRequest, config: McpConfig): Promise<ApiResponse> {
  const { service, environment, endpoint, method, body, headers, merchantId } = request;

  const serviceConfig = config.services[service];
  if (!serviceConfig) {
    return { /* ... error response same as before ... */ };
  }

  const envConfig = serviceConfig.environments[environment];
  if (!envConfig) {
    return { /* ... error response same as before ... */ };
  }

  const baseUrl = envConfig.url;
  // ... rest same, but use baseUrl instead of serviceConfig.urls[environment]

  const effectiveMerchantId = merchantId || process.env.DEFAULT_MERCHANT_ID || null;
  // ... rest identical
}

export function getServiceUrl(service: string, environment: string, config: McpConfig): string | null {
  const serviceConfig = config.services[service];
  if (!serviceConfig) return null;
  return serviceConfig.environments[environment]?.url || null;
}
```

- [ ] **Step 5: Refactor `src/services/kafka-client.ts`**

Key changes:
- Remove `getKafkaConfig` import
- `KafkaClient` constructor takes `KafkaConfig` param
- `getKafkaClient` takes config param

```typescript
import { Kafka, Admin, Consumer, EachMessagePayload, logLevel } from 'kafkajs';
import type { KafkaConfig } from '../core/config/types.js';

// ... interfaces unchanged ...

class KafkaClient {
  private kafka: Kafka | null = null;
  private admin: Admin | null = null;
  private isConnected: boolean = false;
  private config: KafkaConfig;

  constructor(config: KafkaConfig) {
    this.config = config;
  }

  private getKafkaInstance(): Kafka {
    if (!this.kafka) {
      this.kafka = new Kafka({
        clientId: this.config.clientId,
        brokers: this.config.brokers,
        ssl: this.config.ssl,
        sasl: this.config.sasl ?? undefined,
        logLevel: logLevel.WARN,
      });
    }
    return this.kafka;
  }

  // ... rest of methods unchanged ...
}

let kafkaClientInstance: KafkaClient | null = null;

export const getKafkaClient = (config: KafkaConfig): KafkaClient => {
  if (!kafkaClientInstance) {
    kafkaClientInstance = new KafkaClient(config);
  }
  return kafkaClientInstance;
};
```

- [ ] **Step 6: Verify build compiles (will fail — tools still import old config)**

```bash
npm run build 2>&1 | head -30
```

Expected: Errors in `src/tools/*.ts` and `src/index.ts` — these are refactored in the next tasks.

- [ ] **Step 7: Commit services refactoring**

```bash
git add src/services/ src/utils/ src/core/
git commit -m "refactor: services accept config via DI instead of hardcoded imports"
```

---

## Task 4: Refactor Tools to Accept Config via DI

**Files:**
- Modify: `src/tools/smart-api-call.ts`
- Modify: `src/tools/call-api.ts`
- Modify: `src/tools/fetch-swagger.ts`
- Modify: `src/tools/list-services.ts`
- Modify: `src/tools/kafka-tools.ts`

- [ ] **Step 1: Refactor all tool files**

Each tool function gains a `config: McpConfig` parameter. Key pattern for each file:

**`src/tools/smart-api-call.ts`:**
- `smartApiCall(input, config)` — pass config to `analyzeIntent`, `fetchSwagger`, `callApi`
- Replace `SERVICES[intent.service]` with `config.services[intent.service]`
- Replace `serviceConfig.urls[intent.environment]` with `serviceConfig.environments[intent.environment]?.url`

**`src/tools/call-api.ts`:**
- `callApiTool(input, config)` — pass config to `callApiService`
- Replace `SERVICES[service]` with `config.services[service]`
- Replace `serviceConfig.urls[environment]` with `serviceConfig.environments[environment]`

**`src/tools/fetch-swagger.ts`:**
- `fetchSwaggerTool(input, config)` — pass config to `fetchSwaggerFromCache`
- Replace `SERVICES[service]` with `config.services[service]`
- Replace `serviceConfig.urls[environment]` with `serviceConfig.environments[environment]?.url`

**`src/tools/list-services.ts`:**
- `listServicesTool(input, config)` — pass config to `getAvailableServices`
- Replace `SERVICES[name]` with `config.services[name]`
- Return `config.environmentKeywords` instead of hardcoded keywords

**`src/tools/kafka-tools.ts`:**
- All Kafka tool functions gain `config: McpConfig` param
- Pass `config.kafka` to `getKafkaClient`

For each file: remove `import { SERVICES, ... } from '../config/services.js'`, add `import type { McpConfig } from '../core/config/types.js'`, add `config` parameter to the exported function(s), and pass `config` to any called service functions.

- [ ] **Step 2: Verify build compiles (will still fail — index.ts not yet moved)**

```bash
npm run build 2>&1 | head -10
```

Expected: Only `src/index.ts` errors remain.

- [ ] **Step 3: Commit**

```bash
git add src/tools/
git commit -m "refactor: tools accept config via DI"
```

---

## Task 5: Refactor Server Entry Point

**Files:**
- Create: `src/server/index.ts`
- Delete: `src/index.ts`
- Delete: `src/config/services.ts`

- [ ] **Step 1: Create `src/server/index.ts`**

This is the refactored MCP server. It:
1. Loads dotenv
2. Reads `mcp-config.json` via `readConfigOrExit()`
3. Passes config to all tool handlers
4. Generates tool definitions dynamically from config (service names, env names)

```typescript
#!/usr/bin/env node

import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: join(__dirname, '..', '..', '.env') });

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema, type CallToolRequest, type ListToolsRequest } from '@modelcontextprotocol/sdk/types.js';

import { readConfigOrExit } from '../core/config/reader.js';
import type { McpConfig } from '../core/config/types.js';
import { smartApiCall, type SmartApiCallInput } from '../tools/smart-api-call.js';
import { fetchSwaggerTool, type FetchSwaggerInput } from '../tools/fetch-swagger.js';
import { callApiTool, type CallApiInput } from '../tools/call-api.js';
import { listServicesTool, type ListServicesInput } from '../tools/list-services.js';
import {
  kafkaToolDefinitions, kafkaListTopics, kafkaDescribeTopic, kafkaReadMessages, kafkaConsumerGroups,
  type KafkaListTopicsInput, type KafkaDescribeTopicInput, type KafkaReadMessagesInput, type KafkaConsumerGroupsInput,
} from '../tools/kafka-tools.js';

const { config } = readConfigOrExit();

const serviceNames = Object.keys(config.services).filter(s => config.services[s].type !== 'kafka');
const envNames = [...new Set(Object.values(config.services).flatMap(s => Object.keys(s.environments)))];

const server = new Server(
  { name: 'context-aware-mcp', version: '1.0.0' },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async (_request: ListToolsRequest) => {
  return {
    tools: [
      {
        name: 'smart_api_call',
        description: `Intelligent API routing from natural language queries. Available services: ${serviceNames.join(', ')}. Environments: ${envNames.join(', ')}.`,
        inputSchema: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'Natural language query' },
            body: { type: 'object', description: 'Request body for POST/PUT' },
            headers: { type: 'object', description: 'Additional headers', additionalProperties: { type: 'string' } },
            autoExecute: { type: 'boolean', description: 'Auto-execute detected call', default: true },
          },
          required: ['query'],
        },
      },
      {
        name: 'fetch_swagger',
        description: `Fetch OpenAPI spec for a service. Services: ${serviceNames.join(', ')}`,
        inputSchema: {
          type: 'object',
          properties: {
            service: { type: 'string', description: 'Service name', enum: serviceNames },
            environment: { type: 'string', description: 'Target environment', enum: envNames, default: config.defaults.environment },
            listPaths: { type: 'boolean', default: false },
            clearCache: { type: 'boolean', default: false },
          },
          required: ['service'],
        },
      },
      {
        name: 'call_api',
        description: 'Direct API call to a specific service endpoint.',
        inputSchema: {
          type: 'object',
          properties: {
            service: { type: 'string', enum: serviceNames },
            endpoint: { type: 'string', description: 'API endpoint path' },
            method: { type: 'string', enum: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'], default: 'GET' },
            environment: { type: 'string', enum: envNames, default: config.defaults.environment },
            body: { type: 'object' },
            headers: { type: 'object', additionalProperties: { type: 'string' } },
            merchantId: { type: 'string' },
          },
          required: ['service', 'endpoint'],
        },
      },
      {
        name: 'list_services',
        description: 'List available services and their keywords',
        inputSchema: {
          type: 'object',
          properties: {
            environment: { type: 'string', enum: envNames, default: config.defaults.environment },
            showKeywords: { type: 'boolean', default: true },
          },
        },
      },
      ...kafkaToolDefinitions,
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request: CallToolRequest) => {
  const { name, arguments: args } = request.params;
  try {
    let result: unknown;
    switch (name) {
      case 'smart_api_call': result = await smartApiCall(args as unknown as SmartApiCallInput, config); break;
      case 'fetch_swagger': result = await fetchSwaggerTool(args as unknown as FetchSwaggerInput, config); break;
      case 'call_api': result = await callApiTool(args as unknown as CallApiInput, config); break;
      case 'list_services': result = listServicesTool(args as unknown as ListServicesInput, config); break;
      case 'kafka_list_topics': result = await kafkaListTopics(args as unknown as KafkaListTopicsInput, config); break;
      case 'kafka_describe_topic': result = await kafkaDescribeTopic(args as unknown as KafkaDescribeTopicInput, config); break;
      case 'kafka_read_messages': result = await kafkaReadMessages(args as unknown as KafkaReadMessagesInput, config); break;
      case 'kafka_consumer_groups': result = await kafkaConsumerGroups(args as unknown as KafkaConsumerGroupsInput, config); break;
      default: return { content: [{ type: 'text', text: `Unknown tool: ${name}` }], isError: true };
    }
    return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
  } catch (error) {
    return { content: [{ type: 'text', text: `Error executing ${name}: ${error instanceof Error ? error.message : String(error)}` }], isError: true };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Context-Aware MCP server running on stdio');
}

main().catch((error) => { console.error('Fatal error:', error); process.exit(1); });
```

- [ ] **Step 2: Delete old files**

```bash
rm src/index.ts src/config/services.ts
```

- [ ] **Step 3: Build and verify**

```bash
npm run build
```

Expected: Clean compile (0 errors).

- [ ] **Step 4: Create a test mcp-config.json for manual testing**

Run `init --template openstore` later — for now create a minimal test config:

```bash
cat > "/Users/navjeetkajal/Desktop/primathon projects/context-aware-mcp/mcp-config.json" << 'HEREDOC'
{
  "version": "1.0",
  "defaults": { "environment": "qa", "swaggerPath": "/api/docs-json" },
  "services": {
    "os-order": {
      "keywords": ["order", "checkout", "cart"],
      "idPrefixes": ["ordr_"],
      "type": "rest",
      "environments": {
        "local": { "url": "http://localhost:3001" },
        "qa": { "url": "https://qa-os-order.dev.gokwik.io" }
      }
    }
  },
  "environmentKeywords": {
    "qa": ["from qa", "in qa", "qa environment"],
    "local": ["locally", "from local", "localhost"]
  }
}
HEREDOC
```

- [ ] **Step 5: Commit**

```bash
git add src/server/ mcp-config.json
git rm src/index.ts src/config/services.ts
git commit -m "refactor: move server entry to src/server/, delete hardcoded config"
```

---

## Task 6: CLI Entry Point & Commander Setup

**Files:**
- Create: `src/cli/index.ts`

- [ ] **Step 1: Create `src/cli/index.ts`**

```typescript
#!/usr/bin/env node

import { Command } from 'commander';
import { registerInitCommand } from './commands/init.js';
import { registerAddServiceCommand } from './commands/add-service.js';
import { registerAddEnvCommand } from './commands/add-env.js';
import { registerSetSwaggerCommand } from './commands/set-swagger.js';
import { registerRemoveServiceCommand } from './commands/remove-service.js';
import { registerRemoveEnvCommand } from './commands/remove-env.js';
import { registerListCommand } from './commands/list.js';
import { registerBuildCommand } from './commands/build.js';
import { registerInstallCommand } from './commands/install.js';
import { registerValidateCommand } from './commands/validate.js';

const program = new Command();

program
  .name('context-aware-mcp')
  .description('CLI for managing context-aware MCP server configuration')
  .version('1.0.0')
  .option('--config <path>', 'Path to mcp-config.json');

registerInitCommand(program);
registerAddServiceCommand(program);
registerAddEnvCommand(program);
registerSetSwaggerCommand(program);
registerRemoveServiceCommand(program);
registerRemoveEnvCommand(program);
registerListCommand(program);
registerBuildCommand(program);
registerInstallCommand(program);
registerValidateCommand(program);

program.parse();
```

- [ ] **Step 2: Create stub command files**

Create each command file with a minimal export so the CLI entry compiles. Each file follows this pattern (example for `src/cli/commands/validate.ts`):

```typescript
import type { Command } from 'commander';

export function registerValidateCommand(program: Command): void {
  program
    .command('validate')
    .description('Validate mcp-config.json')
    .action(async () => {
      console.log('validate: not yet implemented');
    });
}
```

Create stubs for all 10 command files: `init.ts`, `add-service.ts`, `add-env.ts`, `set-swagger.ts`, `remove-service.ts`, `remove-env.ts`, `list.ts`, `build.ts`, `install.ts`, `validate.ts`.

- [ ] **Step 3: Build and test CLI entry**

```bash
npm run build && node dist/cli/index.js --help
```

Expected: Shows help with all 10 commands listed.

- [ ] **Step 4: Commit**

```bash
git add src/cli/
git commit -m "feat: add CLI entry point with Commander and stub commands"
```

---

## Task 7: Implement Core CLI Commands

**Files:**
- Modify: `src/cli/commands/init.ts`
- Modify: `src/cli/commands/add-service.ts`
- Modify: `src/cli/commands/add-env.ts`
- Modify: `src/cli/commands/set-swagger.ts`
- Modify: `src/cli/commands/remove-service.ts`
- Modify: `src/cli/commands/remove-env.ts`
- Modify: `src/cli/commands/list.ts`
- Modify: `src/cli/commands/validate.ts`
- Create: `src/cli/templates/openstore.ts`
- Create: `tests/cli/commands/init.test.ts`
- Create: `tests/cli/commands/add-service.test.ts`

- [ ] **Step 1: Create OpenStore template**

Create `src/cli/templates/openstore.ts` — contains the full OpenStore config migrated from the old `services.ts`. This is a data file exporting a `McpConfig` object with all 8 services + kafka + environment keywords.

The data comes directly from the existing `src/config/services.ts` but reformatted to JSON config structure. Each service's `urls` map becomes `environments` with `{ url: "..." }` objects. Use the hardcoded fallback URLs (not env var references).

- [ ] **Step 2: Implement `init` command**

`src/cli/commands/init.ts`:

```typescript
import type { Command } from 'commander';
import fs from 'node:fs';
import path from 'node:path';
import { getOpenstoreTemplate } from '../templates/openstore.js';
import type { McpConfig } from '../../core/config/types.js';

const BLANK_CONFIG: McpConfig = {
  version: '1.0',
  defaults: { environment: 'qa', swaggerPath: '/api/docs-json' },
  services: {},
  environmentKeywords: {
    qa: ['from qa', 'in qa', 'qa environment'],
    dev: ['from dev', 'in dev', 'development'],
    local: ['locally', 'from local', 'localhost'],
  },
};

export function registerInitCommand(program: Command): void {
  program
    .command('init')
    .description('Initialize a new mcp-config.json')
    .option('--template <template>', 'Template to use (blank|openstore)', 'blank')
    .action(async (options) => {
      const configPath = path.join(process.cwd(), 'mcp-config.json');

      if (fs.existsSync(configPath)) {
        console.error('mcp-config.json already exists. Delete it first or use add-service to modify.');
        process.exit(1);
      }

      const template = options.template === 'openstore' ? getOpenstoreTemplate() : BLANK_CONFIG;
      fs.writeFileSync(configPath, JSON.stringify(template, null, 2) + '\n', 'utf-8');
      console.log(`Created mcp-config.json (${options.template} template)`);
    });
}
```

- [ ] **Step 3: Implement remaining config commands**

Each command follows the dual-mode pattern: check if all required flags present → use flags, else → launch interactive prompt (Task 8). For now, implement flags-only mode:

**`add-service`**: Reads config → calls `addService()` from core → writes config
**`add-env`**: Reads config → calls `addEnvironment()` → writes config
**`set-swagger`**: Reads config → calls `setSwaggerPath()` → writes config
**`remove-service`**: Reads config → calls `removeService()` → writes config
**`remove-env`**: Reads config → calls `removeEnvironment()` → writes config
**`list`**: Reads config → formats and prints services table (or JSON with `--json`)
**`validate`**: Reads config → if parse succeeds print "Valid", else print Zod errors

Each command uses `readConfigOrExit(program.opts().config)` to load config and `writeConfig(configPath, updatedConfig)` to save.

- [ ] **Step 4: Write init command test**

Create `tests/cli/commands/init.test.ts`:

```typescript
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import { execSync } from 'node:child_process';

describe('init command', () => {
  const testDir = '/tmp/context-aware-mcp-test';

  beforeEach(() => {
    fs.mkdirSync(testDir, { recursive: true });
  });

  afterEach(() => {
    fs.rmSync(testDir, { recursive: true, force: true });
  });

  it('creates blank config', () => {
    execSync('node dist/cli/index.js init', { cwd: testDir });
    const config = JSON.parse(fs.readFileSync(`${testDir}/mcp-config.json`, 'utf-8'));
    expect(config.version).toBe('1.0');
    expect(Object.keys(config.services)).toHaveLength(0);
  });

  it('creates openstore config', () => {
    execSync('node dist/cli/index.js init --template openstore', { cwd: testDir });
    const config = JSON.parse(fs.readFileSync(`${testDir}/mcp-config.json`, 'utf-8'));
    expect(config.services['os-order']).toBeDefined();
  });

  it('refuses to overwrite existing config', () => {
    fs.writeFileSync(`${testDir}/mcp-config.json`, '{}');
    expect(() => execSync('node dist/cli/index.js init', { cwd: testDir })).toThrow();
  });
});
```

- [ ] **Step 5: Write add-service command test**

Create `tests/cli/commands/add-service.test.ts` — tests flags mode:

```typescript
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import { execSync } from 'node:child_process';

describe('add-service command', () => {
  const testDir = '/tmp/context-aware-mcp-test-svc';

  beforeEach(() => {
    fs.mkdirSync(testDir, { recursive: true });
    fs.writeFileSync(`${testDir}/mcp-config.json`, JSON.stringify({
      version: '1.0', defaults: { environment: 'qa', swaggerPath: '/api/docs-json' }, services: {}, environmentKeywords: {},
    }));
  });

  afterEach(() => { fs.rmSync(testDir, { recursive: true, force: true }); });

  it('adds a service via flags', () => {
    execSync(`node dist/cli/index.js add-service --name os-pay --keywords "payment,refund" --config ${testDir}/mcp-config.json`, { cwd: testDir });
    const config = JSON.parse(fs.readFileSync(`${testDir}/mcp-config.json`, 'utf-8'));
    expect(config.services['os-pay']).toBeDefined();
    expect(config.services['os-pay'].keywords).toEqual(['payment', 'refund']);
  });
});
```

- [ ] **Step 6: Build, run tests**

```bash
npm run build && npx vitest run tests/
```

Expected: All PASS.

- [ ] **Step 7: Commit**

```bash
git add src/cli/ tests/cli/ src/cli/templates/
git commit -m "feat: implement core CLI commands (init, add-service, add-env, set-swagger, remove, list, validate)"
```

---

## Task 8: Implement Build & Install Commands

**Files:**
- Modify: `src/cli/commands/build.ts`
- Modify: `src/cli/commands/install.ts`
- Create: `tests/cli/commands/install.test.ts`

- [ ] **Step 1: Implement build command**

```typescript
import type { Command } from 'commander';
import { execSync } from 'node:child_process';

export function registerBuildCommand(program: Command): void {
  program
    .command('build')
    .description('Compile TypeScript')
    .option('--watch', 'Watch mode')
    .action(async (options) => {
      const cmd = options.watch ? 'npx tsc --watch' : 'npx tsc';
      try {
        execSync(cmd, { stdio: 'inherit', cwd: process.cwd() });
        if (!options.watch) console.log('Build successful.');
      } catch {
        console.error('Build failed.');
        process.exit(1);
      }
    });
}
```

- [ ] **Step 2: Implement install command**

Generates `.mcp.json` or `.vscode/mcp.json` with env var expansion:

```typescript
import type { Command } from 'commander';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { readConfigOrExit } from '../../core/config/reader.js';

export function registerInstallCommand(program: Command): void {
  program
    .command('install')
    .description('Generate MCP config for Claude Code or VS Code')
    .option('--scope <scope>', 'project or user', 'project')
    .option('--target <target>', 'claude, vscode, or all', 'claude')
    .action(async (options) => {
      const { config } = readConfigOrExit(program.opts().config);

      const mcpEntry = {
        command: 'node',
        args: [path.join(process.cwd(), 'dist', 'server', 'index.js')],
        env: {
          MCP_CONFIG_PATH: path.join(process.cwd(), 'mcp-config.json'),
          DEFAULT_MERCHANT_ID: '${DEFAULT_MERCHANT_ID}',
          ...(config.kafka ? {
            MCP_KAFKA_USERNAME: '${MCP_KAFKA_USERNAME}',
            MCP_KAFKA_PASSWORD: '${MCP_KAFKA_PASSWORD}',
          } : {}),
        },
      };

      const targets = options.target === 'all' ? ['claude', 'vscode'] : [options.target];

      for (const target of targets) {
        if (target === 'claude') {
          const filePath = options.scope === 'user'
            ? path.join(os.homedir(), '.claude.json')
            : path.join(process.cwd(), '.mcp.json');
          writeMcpJson(filePath, mcpEntry);
        } else if (target === 'vscode') {
          const dir = path.join(process.cwd(), '.vscode');
          fs.mkdirSync(dir, { recursive: true });
          writeMcpJson(path.join(dir, 'mcp.json'), mcpEntry);
        }
      }
    });
}

function writeMcpJson(filePath: string, entry: object): void {
  let existing: Record<string, unknown> = {};
  if (fs.existsSync(filePath)) {
    try { existing = JSON.parse(fs.readFileSync(filePath, 'utf-8')); } catch { /* start fresh */ }
  }
  const mcpServers = (existing.mcpServers as Record<string, unknown>) || {};
  mcpServers['context-aware-mcp'] = entry;
  existing.mcpServers = mcpServers;
  fs.writeFileSync(filePath, JSON.stringify(existing, null, 2) + '\n', 'utf-8');
  console.log(`Written: ${filePath}`);
}
```

- [ ] **Step 3: Write install test**

Test that it generates correct `.mcp.json` content.

- [ ] **Step 4: Build and test**

```bash
npm run build && npx vitest run tests/
```

- [ ] **Step 5: Commit**

```bash
git add src/cli/commands/build.ts src/cli/commands/install.ts tests/cli/commands/
git commit -m "feat: implement build and install commands"
```

---

## Task 9: Interactive Prompts with @clack/prompts

**Files:**
- Create: `src/cli/prompts/init.ts`
- Create: `src/cli/prompts/add-service.ts`
- Create: `src/cli/prompts/add-env.ts`
- Create: `src/cli/prompts/set-swagger.ts`

- [ ] **Step 1: Create interactive init prompt**

```typescript
import * as p from '@clack/prompts';
import type { McpConfig } from '../../core/config/types.js';

export async function initPrompt(): Promise<{ template: string }> {
  p.intro('context-aware-mcp init');

  const template = await p.select({
    message: 'Which template?',
    options: [
      { value: 'blank', label: 'Blank', hint: 'Empty config — add services manually' },
      { value: 'openstore', label: 'OpenStore', hint: 'Pre-filled with OpenStore services' },
    ],
  });

  if (p.isCancel(template)) { p.cancel('Init cancelled.'); process.exit(0); }

  p.outro('Config created!');
  return { template: template as string };
}
```

- [ ] **Step 2: Create interactive add-service prompt**

```typescript
import * as p from '@clack/prompts';

export interface AddServicePromptResult {
  name: string;
  keywords: string[];
  idPrefixes: string[];
  swaggerPath?: string;
  type: 'rest' | 'kafka';
  localOnly: boolean;
}

export async function addServicePrompt(prefill: Partial<AddServicePromptResult> = {}): Promise<AddServicePromptResult> {
  p.intro('Add a new service');

  const name = prefill.name ?? await p.text({ message: 'Service name:', placeholder: 'os-payment', validate: (v) => v.length === 0 ? 'Required' : undefined });
  if (p.isCancel(name)) { p.cancel('Cancelled.'); process.exit(0); }

  const type = prefill.type ?? await p.select({ message: 'Service type:', options: [{ value: 'rest', label: 'REST API' }, { value: 'kafka', label: 'Kafka' }] });
  if (p.isCancel(type)) { p.cancel('Cancelled.'); process.exit(0); }

  const keywordsRaw = prefill.keywords?.join(',') ?? await p.text({ message: 'Keywords (comma-separated):', placeholder: 'payment,refund,payout' });
  if (p.isCancel(keywordsRaw)) { p.cancel('Cancelled.'); process.exit(0); }

  const prefixesRaw = prefill.idPrefixes?.join(',') ?? await p.text({ message: 'ID prefixes (comma-separated, optional):', placeholder: 'pay_', defaultValue: '' });
  if (p.isCancel(prefixesRaw)) { p.cancel('Cancelled.'); process.exit(0); }

  const localOnly = prefill.localOnly ?? (await p.confirm({ message: 'Local only?', initialValue: false }) as boolean);
  if (p.isCancel(localOnly)) { p.cancel('Cancelled.'); process.exit(0); }

  p.outro(`Service '${name}' configured.`);

  const keywords = typeof keywordsRaw === 'string' ? keywordsRaw.split(',').map(k => k.trim()).filter(Boolean) : keywordsRaw;
  const idPrefixes = typeof prefixesRaw === 'string' ? prefixesRaw.split(',').map(k => k.trim()).filter(Boolean) : prefixesRaw;

  return { name: name as string, keywords, idPrefixes, type: type as 'rest' | 'kafka', localOnly: localOnly as boolean };
}
```

- [ ] **Step 3: Create add-env and set-swagger prompts**

Similar pattern — use `p.select` to pick from existing services, `p.text` for env name/URL/path.

- [ ] **Step 4: Wire prompts into commands**

Update each command's `.action()` to use the dual-mode pattern:

```typescript
.action(async (options) => {
  const { config, configPath } = readConfigOrExit(program.opts().config);

  const input = hasRequiredFlags(options, ['name', 'keywords'])
    ? parseFlagsToServiceInput(options)
    : await addServicePrompt(options);

  const updated = addService(config, input.name, input);
  writeConfig(configPath, updated);
  console.log(`Added service '${input.name}'.`);
});
```

- [ ] **Step 5: Build and manual test**

```bash
npm run build && node dist/cli/index.js add-service
```

Expected: Interactive wizard launches with beautiful @clack/prompts UI.

- [ ] **Step 6: Commit**

```bash
git add src/cli/prompts/ src/cli/commands/
git commit -m "feat: add interactive prompts for CLI commands"
```

---

## Task 10: JSON Schema & Package Finalization

**Files:**
- Create: `mcp-config.schema.json`
- Modify: `package.json` (final adjustments)

- [ ] **Step 1: Create JSON Schema**

Create `mcp-config.schema.json` at project root — derived from the Zod schemas. This provides IDE autocompletion when users add `"$schema": "./mcp-config.schema.json"` to their config.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "required": ["version"],
  "properties": {
    "$schema": { "type": "string" },
    "version": { "type": "string" },
    "defaults": {
      "type": "object",
      "properties": {
        "environment": { "type": "string", "default": "qa" },
        "swaggerPath": { "type": "string", "default": "/api/docs-json" }
      }
    },
    "services": {
      "type": "object",
      "additionalProperties": {
        "type": "object",
        "required": ["keywords"],
        "properties": {
          "keywords": { "type": "array", "items": { "type": "string" }, "minItems": 1 },
          "idPrefixes": { "type": "array", "items": { "type": "string" }, "default": [] },
          "swaggerPath": { "type": "string" },
          "type": { "type": "string", "enum": ["rest", "kafka"], "default": "rest" },
          "localOnly": { "type": "boolean", "default": false },
          "environments": {
            "type": "object",
            "additionalProperties": {
              "type": "object",
              "required": ["url"],
              "properties": { "url": { "type": "string", "format": "uri" } }
            }
          }
        }
      }
    },
    "environmentKeywords": {
      "type": "object",
      "additionalProperties": { "type": "array", "items": { "type": "string" } }
    },
    "kafka": {
      "type": "object",
      "properties": {
        "clientId": { "type": "string", "default": "context-aware-mcp" },
        "brokers": { "type": "array", "items": { "type": "string" } },
        "ssl": { "type": "boolean", "default": false },
        "sasl": {
          "oneOf": [
            { "type": "null" },
            {
              "type": "object",
              "required": ["mechanism", "username", "password"],
              "properties": {
                "mechanism": { "type": "string", "enum": ["plain", "scram-sha-256", "scram-sha-512"] },
                "username": { "type": "string" },
                "password": { "type": "string" }
              }
            }
          ]
        }
      }
    }
  }
}
```

- [ ] **Step 2: Final package.json update**

Ensure `bin`, `exports`, `files`, `mcpName`, `scripts` are all correct per the spec.

- [ ] **Step 3: Build full project**

```bash
npm run clean && npm run build
```

- [ ] **Step 4: Test CLI end-to-end**

```bash
# Test init
mkdir /tmp/e2e-test && cd /tmp/e2e-test
node "/Users/navjeetkajal/Desktop/primathon projects/context-aware-mcp/dist/cli/index.js" init --template openstore
node "/Users/navjeetkajal/Desktop/primathon projects/context-aware-mcp/dist/cli/index.js" list
node "/Users/navjeetkajal/Desktop/primathon projects/context-aware-mcp/dist/cli/index.js" validate
node "/Users/navjeetkajal/Desktop/primathon projects/context-aware-mcp/dist/cli/index.js" add-service --name os-test --keywords "test,testing"
node "/Users/navjeetkajal/Desktop/primathon projects/context-aware-mcp/dist/cli/index.js" add-env --service os-test --env qa --url https://qa-test.example.com
node "/Users/navjeetkajal/Desktop/primathon projects/context-aware-mcp/dist/cli/index.js" list --json
cd - && rm -rf /tmp/e2e-test
```

- [ ] **Step 5: Run all tests**

```bash
npx vitest run
```

Expected: All PASS.

- [ ] **Step 6: Commit**

```bash
git add mcp-config.schema.json package.json
git commit -m "feat: add JSON Schema and finalize package config"
```

---

## Task 11: Open Source Files

**Files:**
- Create: `CONTRIBUTING.md`
- Create: `CODE_OF_CONDUCT.md`
- Create: `CHANGELOG.md`

- [ ] **Step 1: Create CONTRIBUTING.md**

Standard contributing guide: prerequisites (Node 18+), setup (`npm install && npm run build`), dev workflow, commit conventions, PR process.

- [ ] **Step 2: Create CODE_OF_CONDUCT.md**

Standard Contributor Covenant v2.1.

- [ ] **Step 3: Create CHANGELOG.md**

Initial entry for v1.0.0.

- [ ] **Step 4: Update README.md**

Rewrite for open source: badges, install instructions (`npx context-aware-mcp init`), command reference, config format, contributing link, license.

- [ ] **Step 5: Commit**

```bash
git add CONTRIBUTING.md CODE_OF_CONDUCT.md CHANGELOG.md README.md
git commit -m "docs: add open source files and update README"
```

---

## Summary

| Task | Description | Depends On |
|------|-------------|-----------|
| 1 | Project setup — deps, scripts, vitest | — |
| 2 | Core config layer — schema, reader, writer + tests | 1 |
| 3 | Refactor services for DI | 2 |
| 4 | Refactor tools for DI | 3 |
| 5 | Refactor server entry point | 3, 4 |
| 6 | CLI entry point + Commander | 1 |
| 7 | Core CLI commands (init, add-service, etc.) | 2, 6 |
| 8 | Build & install commands | 5, 6 |
| 9 | Interactive prompts (@clack/prompts) | 7 |
| 10 | JSON Schema + package finalization | 5, 7, 8 |
| 11 | Open source files | 10 |

**Parallelizable:** Tasks 3-4-5 (services/tools/server refactoring) can run in parallel with Tasks 6-7 (CLI setup) since they touch different files.
