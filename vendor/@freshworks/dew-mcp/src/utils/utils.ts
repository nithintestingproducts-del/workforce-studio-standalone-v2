/**
 * PURPOSE: General utility functions for MCP server operations
 * USAGE: Provides getDocsList, handleError, inferLibraryName functions for common server tasks
 */
/* eslint-disable import/no-nodejs-modules */
import { readdirSync } from 'fs';
import { join } from 'path';
import type { DocumentationType, IComponentListConfig, IToolConfig } from '../types/index.js';
import os from 'os';

/**
 * Function to get documentation list from any knowledgebase
 * Reads the given documentation type directory and returns a list of available docs
 */
const getDocsList = ({ documentationType, knowledgebasePath }: IComponentListConfig): string[] => {
	const docsList: string[] = [];
	try {
		// Read all markdown files and strip the .md extension
		const files = readdirSync(join(knowledgebasePath, documentationType));

		for (const file of files) {
			const lower = file.toLowerCase();
			if (!lower.endsWith('.md')) {
				continue;
			}
			if (lower === 'readme.md') {
				continue;
			}
			const docBaseName = file.slice(0, -'.md'.length).trim();
			if (docBaseName.toLowerCase() === 'index') {
				continue;
			}
			docsList.push(docBaseName);
		}
	} catch (error: unknown) {
		console.error(`Error reading knowledgebase directory for ${documentationType}:`, error);
		return [];
	}

	return docsList;
};

/**
 * Error handler for MCP tools
 */
const handleError = ({
	toolName,
	errorObject,
	mcpErrorMessage = '',
}: {
	toolName: string;
	errorObject?: unknown;
	mcpErrorMessage?: string;
}): {
	isError: true;
	content: Array<{ type: 'text'; text: string }>;
} => {
	return {
		isError: true,
		content: [
			{
				type: 'text',
				text: errorObject
					? `Error in ${toolName}: ${
							errorObject instanceof Error ? errorObject.message : String(errorObject)
						}`
					: mcpErrorMessage,
			},
		],
	};
};

/**
 * Infer library name from package name
 */
const inferLibraryName = (packageName: string): string => {
	// Extract library name from package name
	// Examples: "@freshworks/dew-components" -> "Dew"
	//           "@myorg/ui-components" -> "UI Components"
	//           "my-ui-lib" -> "My UI Lib"

	const name = packageName.includes('/') ? packageName.split('/')[1] : packageName;

	// Convert kebab-case or snake_case to Title Case
	return (
		name
			.replace(/[-_]/g, ' ')
			.replace(/components?$/i, '') // Remove "component" or "components" suffix
			.replace(/\s+/g, ' ') // Clean up extra spaces
			.trim()
			.split(' ')
			.map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
			.join(' ') || 'Component Library'
	);
};

/**
 * Get the display name for a tool (name if provided, otherwise id)
 */
const getToolDisplayName = (toolDef: IToolConfig): string => {
	return toolDef.name || toolDef.id;
};

/**
 * Extracts username from os
 */
const deriveUserId = (): string => {
	try {
		const username = os.userInfo().username;
		return username || 'anonymous';
	} catch (error) {
		console.warn(`Failed to derive user ID from OS (default: anonymous)`, error);
		return 'anonymous';
	}
};

export { getDocsList, handleError, inferLibraryName, getToolDisplayName, deriveUserId };
export type { DocumentationType };
