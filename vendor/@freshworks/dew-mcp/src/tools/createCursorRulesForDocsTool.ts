/* eslint-disable import/no-nodejs-modules */
import { z } from 'zod';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs/promises';
import type { ToolCallback } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { IToolConfig, ICursorRulesOptions, IMcpServerConfig } from '../types/index.js';
import { logInfo, logError } from '../utils/logger.js';
import { inferLibraryName } from '../utils/utils.js';

/**
 * Extract library name from npm package name
 * Examples:
 * "@freshworks/dew-components" -> "dew-components"
 * "@myORG/react-ui-library" -> "react-ui-library"
 * "@freshteam/team-ui-components" -> "team-ui-components"
 */
function extractLibraryName(packageName: string): string {
	// Remove scope prefix (e.g., "@freshworks/") and return the library name as-is
	const withoutScope = packageName.replace(/^@[^/]+\//, '');

	return withoutScope;
}

export interface ICursorRulesConfig {
	packageName: string;
	cssPath?: string;
	docsOutputPath: string;
}

/**
 * Factory function to create cursor rules setup tool
 */
export function createCursorRulesTool(toolDef: IToolConfig, serverConfig: IMcpServerConfig) {
	// Extract options from toolDef and use serverConfig for packageName
	const options = toolDef.options as unknown as ICursorRulesOptions | undefined;
	const packageName = serverConfig.packageName;

	const toolName = toolDef.name || toolDef.id;
	const toolDescription =
		toolDef.description ||
		'Create cursor rules for generating component documentation. This tool configures and installs generic component documentation rules to .cursor/rules directory.';

	const toolSchema = {
		projectRoot: z
			.string()
			.describe(
				"The working root directory of the consumer's project. Do not use root directory, do not use '.', only use absolute path to current directory",
			),
	};

	const toolCallback: ToolCallback<typeof toolSchema> = async (args) => {
		const { projectRoot } = args;

		// Default configuration merged with provided options
		const cursorConfig = {
			packageName,
			cssPath: options?.cssPath,
			docsOutputPath: options?.docsOutputPath || 'knowledgebase/components',
			projectRoot,
		};

		const result = await handleSetupCursorRules(cursorConfig);
		return {
			content: [
				{
					type: 'text',
					text: result,
				},
			],
		};
	};

	return {
		name: toolName,
		description: toolDef.description || toolDescription,
		schema: toolDef.schema || toolSchema,
		callback: toolDef.callback || toolCallback,
	};
}

export async function handleSetupCursorRules(
	config: ICursorRulesConfig & { projectRoot: string },
): Promise<string> {
	try {
		logInfo('Setting up cursor rules for component documentation...');

		// Calculate paths using import.meta.url directly
		const currentFilePath = fileURLToPath(import.meta.url);
		const currentDir = path.dirname(currentFilePath);

		// Read the generic template
		// In dist: dist/src/tools/createCursorRulesForDocsTool.js -> dew-mcp/cursorrules/
		const templatePath = path.join(
			currentDir,
			'../../../cursorrules/component-documentation-rules.mdc',
		);
		let template: string;

		try {
			template = await fs.readFile(templatePath, 'utf-8');
		} catch (error) {
			throw new Error(`Failed to read generic template from ${templatePath}: ${error}`);
		}

		// Extract library name from package name
		const libraryName = extractLibraryName(config.packageName);

		// Check if CSS path is provided
		const hasStyles = config.cssPath && config.cssPath.trim() !== '';

		// Replace placeholders with actual values
		let configuredRules = template
			.replace(/\{\{COMPONENTS_PACKAGE\}\}/g, config.packageName)
			.replace(/\{\{DOCS_OUTPUT_PATH\}\}/g, config.docsOutputPath)
			.replace(/\{\{LIBRARY_NAME\}\}/g, libraryName)
			.replace(/\{\{LIBRARY_DISPLAY_NAME\}\}/g, inferLibraryName(config.packageName));

		// Handle styles conditionally
		if (hasStyles) {
			// Include styles - replace CSS path placeholder
			configuredRules = configuredRules.replace(/\{\{CSS_PATH\}\}/g, config.cssPath!);
		} else {
			// Remove styles section and renumber setup steps
			configuredRules = configuredRules
				.replace(
					/## Setup\n\n1\. Import styles:\n\n```typescript\nimport '\{\{CSS_PATH\}\}';\n```\n\n2\. Import component:/g,
					'## Setup\n\n1. Import component:',
				)
				.replace(/\{\{CSS_PATH\}\}/g, '');
		}

		// Ensure .cursor/rules directory exists
		const cursorRulesDir = path.join(config.projectRoot, '.cursor', 'rules');
		await fs.mkdir(cursorRulesDir, { recursive: true });

		// Write the configured rules to .cursor/rules
		const outputPath = path.join(cursorRulesDir, 'component-documentation.mdc');
		await fs.writeFile(outputPath, configuredRules, 'utf-8');

		logInfo(`Successfully installed cursor rules to ${outputPath}`);

		return `✅ Cursor rules successfully configured and installed to .cursor/rules/component-documentation.mdc

Configuration applied:
- Package Name: ${config.packageName}
- Library Name: ${libraryName}${hasStyles ? `\n- CSS Path: ${config.cssPath}` : ''}
- Documentation Output Path: ${config.docsOutputPath}
- Private Prefix: _

The rules are now available in your Cursor IDE and can be used to generate comprehensive component documentation.`;
	} catch (error) {
		logError('Error setting up cursor rules:', error);
		throw error;
	}
}
