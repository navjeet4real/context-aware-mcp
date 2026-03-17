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
