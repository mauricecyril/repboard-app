import { defineConfig, mergeConfig, type ConfigEnv } from 'vitest/config';
import app from './vite.config.ts';

export default defineConfig((env: ConfigEnv) => mergeConfig(typeof app === 'function' ? (app as (e: ConfigEnv) => object)(env) : app, { test: { setupFiles: ['tests/setup.ts'] } }));
