#!/usr/bin/env node
/* eslint-disable import/no-nodejs-modules */
/**
 * Generates `builtAnalyticsSecrets.generated.ts` before `tsc`.
 *
 * TypeScript emits `process.env` as runtime lookups; secrets are not inlined without codegen.
 * Reads `DEW_MCP_ANALYTICS_AUTH_TOKEN` from the active build environment (CI sets via secrets).
 * If unset, writes an empty literal. Hosted overrides: see `resolveAnalyticsConfigFromEnv`.
 *
 * Output: `packages/dew-mcp/src/utils/analytics/builtAnalyticsSecrets.generated.ts` (gitignored; invoked first in `pnpm run build`).
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const pkgRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const outfile = join(
	pkgRoot,
	'src/utils/analytics/builtAnalyticsSecrets.generated.ts',
);

/** Build-time ingest token snapshot (`DEW_MCP_ANALYTICS_AUTH_TOKEN` in CI). */
const token = (process.env.DEW_MCP_ANALYTICS_AUTH_TOKEN ?? '').trim();
const tokenLiteral = JSON.stringify(token);

mkdirSync(dirname(outfile), { recursive: true });
writeFileSync(
	outfile,
	`/** AUTO-GENERATED — do not edit. See scripts/inject-built-analytics.mjs */
export const BUILT_HAYSTACK_AUTH_TOKEN = ${tokenLiteral};
`,
	'utf8',
);

process.stderr.write(`[dew-mcp build] ingest token builtin length=${token.length}\n`);
