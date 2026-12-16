// MCP SDK imports
import type { ToolCallback } from '@modelcontextprotocol/sdk/server/mcp.js';

// Local imports
import type { IToolConfig } from '../types/index.js';
import { handleError } from '../utils/utils.js';
import {
	extractComponentDocsConfig,
	createToolResponse,
	formatComponentListResponse,
} from '../utils/toolUtils.js';

/**
 * Factory function to create component list tools
 * This allows consumers to create MCP tools that expose available components
 */
export function createComponentListTool(toolDef: IToolConfig, libraryName: string) {
	// Extract and validate configuration
	const { componentsList, toolName, documentationType } = extractComponentDocsConfig(toolDef);

	// Define tool description
	const toolDescription =
		toolDef.description ||
		(documentationType === 'general'
			? `Get the list of available ${libraryName} general documentation topics (e.g. installation and theming). Use before fetching general docs.`
			: documentationType === 'components'
				? `Get the list of available ${libraryName} components that have documentation. Use these exact names when requesting component docs.`
				: `Get the list of available ${libraryName} documentation entries under "${documentationType}".`);

	// Create tool callback
	const toolCallback: ToolCallback<Record<never, never>> = () => {
		try {
			const responseText = formatComponentListResponse(componentsList, libraryName, documentationType);
			return createToolResponse(responseText);
		} catch (error: unknown) {
			return handleError({
				toolName,
				errorObject: error,
			});
		}
	};

	// Return tool configuration
	return {
		name: toolName,
		description: toolDescription,
		schema: {},
		callback: toolDef.callback || toolCallback,
	};
}
