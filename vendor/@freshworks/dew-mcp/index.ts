#!/usr/bin/env node
/* eslint-disable import/no-nodejs-modules */

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMCPServer } from './src/createMCPServer.js';
import { parseMCPConfig, logMCPConfig } from './src/utils/argumentParser.js';
import { resolveAnalyticsConfigFromEnv } from './src/utils/analytics/cliAnalyticsConfig.js';

/** Entry may be `index.ts` (dev) or `dist/index.js` (built); package.json is always at package root. */
const entryDir = dirname(fileURLToPath(import.meta.url));
const packageJsonPath = existsSync(join(entryDir, 'package.json'))
	? join(entryDir, 'package.json')
	: join(entryDir, '..', 'package.json');

let packageJson: { version: string };
try {
	packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf8')) as {
		version: string;
	};
} catch (error: unknown) {
	console.error(`Dew MCP: could not read ${packageJsonPath}`, error);
	process.exit(1);
}

// Parse command line arguments and environment variables
const config = parseMCPConfig();

logMCPConfig(config);

// Create integrated MCP server with Dew components, Figma, and Playwright
await createMCPServer({
	name: 'Dew AI MCP',
	version: packageJson.version,
	packageName: '@freshworks/dew-components',
	libraryDisplayName: 'Dew',
	inboundTransport: config.inboundTransport,
	streamableHttp:
		config.inboundTransport === 'streamable-http'
			? {
					host: config.httpHost,
					port: config.httpPort,
					path: config.httpPath,
				}
			: undefined,
	figmaApiKey: config.figmaServerType === 'external' ? config.figmaApiKey : undefined,
	figmaServerType: config.figmaServerType,
	enableFigma: config.enableFigma,
	enablePlaywright: config.enablePlaywright,
	analytics: resolveAnalyticsConfigFromEnv(packageJson.version),
	tools: [
		{
			id: 'get_component_docs',
			name: 'get_dew_component_docs',
		},
		{
			id: 'get_component_list',
			name: 'get_dew_component_list',
		},
		{
			id: 'get_general_docs',
			name: 'get_dew_general_docs',
		},
		{
			id: 'get_general_list',
			name: 'get_dew_general_list',
		},
		{
			id: 'create_cursor_rule_doc_gen',
			options: {
				cssPath: '@freshworks/dew-components/assets/dew-cmp-lib.css',
			},
		},
	],
});
