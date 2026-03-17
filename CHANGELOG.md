# Changelog

All notable changes to this project will be documented in this file.

## [1.0.0] - 2026-03-17

### Added
- CLI tool with 10 commands: init, add-service, add-env, set-swagger, remove-service, remove-env, list, validate, build, install
- Interactive prompts via @clack/prompts for all config commands
- Runtime JSON config (`mcp-config.json`) replacing hardcoded TypeScript
- Zod schema validation for config
- JSON Schema for IDE autocompletion (`mcp-config.schema.json`)
- OpenStore template for quick setup
- MCP server with dynamic tool definitions from config
- Support for REST and Kafka services
- Claude Code and VS Code MCP integration via install command
