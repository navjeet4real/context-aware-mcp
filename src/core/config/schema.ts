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
  defaults: DefaultsSchema.default({ environment: 'qa', swaggerPath: '/api/docs-json' }),
  services: z.record(z.string(), ServiceSchema).default({}),
  environmentKeywords: z.record(z.string(), z.array(z.string())).default({}),
  kafka: KafkaSchema.optional(),
});
