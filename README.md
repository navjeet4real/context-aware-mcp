# Context-Aware MCP Server for OpenStore

A unified MCP (Model Context Protocol) server that provides intelligent API routing for OpenStore microservices. Automatically detects target services, environments, and HTTP methods from natural language queries.

## Features

- **Intelligent Routing**: Automatically detects which service to call based on natural language queries
- **Multi-Environment Support**: Route requests to Local, QA, or Dev environments
- **Swagger Integration**: Fetches and caches OpenAPI specs with 15-minute TTL
- **ID Detection**: Recognizes resource IDs from prefixes (`ordr_`, `prod_`, `var_`, `coll_`, `inv_`)
- **Dynamic Configuration**: All URLs and merchant IDs configurable via environment variables

## Supported Services

| Service | Keywords | ID Prefixes | Environments |
|---------|----------|-------------|--------------|
| os-order | order, checkout, cart, discount, payment, shipping | `ordr_` | Local, QA, Dev |
| os-item | product, item, variant, collection, sku, price | `prod_`, `var_`, `coll_` | Local, QA, Dev |
| os-inventory | inventory, stock, warehouse, location, quantity | `inv_` | Local, QA, Dev |
| os-worker | worker, job, queue, task, sync, shopify | - | Local only |
| os-devecosystem | app, oauth, integration, ecosystem, webhook | - | Local only |

## Quick Start

### 1. Clone & Install

```bash
git clone git@github.com:navjeet4real/context-aware-mcp.git
cd context-aware-mcp
npm install
```

### 2. Build

```bash
npm run build
```

### 3. Configure Claude Code

Add to your MCP configuration file (`~/.claude/mcp.json` or project-level `.mcp.json`):

```json
{
  "mcpServers": {
    "openstore": {
      "command": "node",
      "args": ["/path/to/context-aware-mcp/dist/index.js"],
      "env": {
        "DEFAULT_MERCHANT_ID": "your-merchant-id"
      }
    }
  }
}
```

### 4. Restart Claude Code

After configuration, restart Claude Code to load the MCP server.

## Configuration

### Environment Variables

All service URLs and the default merchant ID can be configured via environment variables. Copy `.env.example` to `.env` or pass them directly in your MCP configuration.

| Variable | Default | Description |
|----------|---------|-------------|
| `DEFAULT_MERCHANT_ID` | (empty) | Merchant ID for `merchant-mid` header |
| `OS_ORDER_LOCAL_URL` | `http://localhost:3001` | Local os-order URL |
| `OS_ORDER_QA_URL` | `https://qa-os-order.dev.gokwik.io` | QA os-order URL |
| `OS_ORDER_DEV_URL` | `https://dev-os-order.dev.gokwik.io` | Dev os-order URL |
| `OS_ITEM_LOCAL_URL` | `http://localhost:3003` | Local os-item URL |
| `OS_ITEM_QA_URL` | `https://qa-os-item.dev.gokwik.io` | QA os-item URL |
| `OS_ITEM_DEV_URL` | `https://dev-os-item.dev.gokwik.io` | Dev os-item URL |
| `OS_INVENTORY_LOCAL_URL` | `http://localhost:3002` | Local os-inventory URL |
| `OS_INVENTORY_QA_URL` | `https://qa-os-inventory.dev.gokwik.io` | QA os-inventory URL |
| `OS_INVENTORY_DEV_URL` | `https://dev-os-inventory.dev.gokwik.io` | Dev os-inventory URL |
| `OS_WORKER_LOCAL_URL` | `http://localhost:3004` | Local os-worker URL |
| `OS_DEVECOSYSTEM_LOCAL_URL` | `http://localhost:3005` | Local os-devecosystem URL |

### MCP Configuration with Custom URLs

```json
{
  "mcpServers": {
    "openstore": {
      "command": "node",
      "args": ["/path/to/context-aware-mcp/dist/index.js"],
      "env": {
        "DEFAULT_MERCHANT_ID": "your-merchant-id",
        "OS_ORDER_QA_URL": "https://custom-qa-order.example.com",
        "OS_ITEM_QA_URL": "https://custom-qa-item.example.com"
      }
    }
  }
}
```

## Usage Examples

### Natural Language Queries

```
"fetch order ordr_123 from QA"
→ GET https://qa-os-order.dev.gokwik.io/api/orders/ordr_123

"get inventory for prod_456 locally"
→ GET http://localhost:3002/api/inventory/prod_456

"create product in dev"
→ POST https://dev-os-item.dev.gokwik.io/api/products

"list all orders using merchant abc123"
→ GET with merchant-mid: abc123
```

### Environment Detection

| Phrase | Environment |
|--------|-------------|
| `from qa`, `in qa`, `qa environment` | QA (default) |
| `from dev`, `in dev`, `development` | Dev |
| `locally`, `from local`, `localhost` | Local |

### HTTP Method Detection

| Keywords | HTTP Method |
|----------|-------------|
| get, fetch, list, show, find | GET |
| create, add, new, post | POST |
| update, edit, modify, put | PUT |
| delete, remove | DELETE |

## API Reference

### Tools

#### `smart_api_call`

Intelligent API routing from natural language queries.

**Parameters:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| `query` | string | Yes | Natural language query |
| `body` | object | No | Request body for POST/PUT |
| `headers` | object | No | Additional headers |
| `autoExecute` | boolean | No | Execute the call (default: true) |

#### `fetch_swagger`

Fetch and cache OpenAPI spec for a service.

**Parameters:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| `service` | string | Yes | Service name (os-order, os-item, etc.) |
| `environment` | string | No | Target environment (default: qa) |
| `listPaths` | boolean | No | Include full path list |
| `clearCache` | boolean | No | Clear cached swagger |

#### `call_api`

Direct API call to a specific endpoint.

**Parameters:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| `service` | string | Yes | Service name |
| `endpoint` | string | Yes | API endpoint path |
| `method` | string | No | HTTP method (default: GET) |
| `environment` | string | No | Target environment (default: qa) |
| `body` | object | No | Request body |
| `headers` | object | No | Additional headers |
| `merchantId` | string | No | Merchant ID for header |

#### `list_services`

List available services and their routing keywords.

**Parameters:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| `environment` | string | No | Filter by environment |
| `showKeywords` | boolean | No | Include keyword mappings |

## Development

### Project Structure

```
context-aware-mcp/
├── src/
│   ├── index.ts              # MCP server entry point
│   ├── config/
│   │   └── services.ts       # Service configuration
│   ├── services/
│   │   ├── api-client.ts     # HTTP client
│   │   ├── intent-analyzer.ts # NL query parser
│   │   └── swagger-cache.ts  # OpenAPI caching
│   ├── tools/
│   │   ├── smart-api-call.ts
│   │   ├── fetch-swagger.ts
│   │   ├── call-api.ts
│   │   └── list-services.ts
│   └── utils/
│       └── id-parser.ts      # Resource ID detection
├── dist/                     # Compiled output
├── package.json
├── tsconfig.json
└── .env.example
```

### Scripts

```bash
npm run build    # Compile TypeScript
npm run start    # Run compiled server
npm run dev      # Build and run
npm run clean    # Remove dist/
```

### Adding a New Service

1. Add service configuration to `src/config/services.ts`
2. Include keywords for intent detection
3. Specify ID prefixes if applicable
4. Define available environment URLs
5. Rebuild with `npm run build`

## License

MIT License - see [LICENSE](LICENSE) for details.
