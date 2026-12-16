import { z } from 'zod';
import type { ToolCallback, McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { IToolConfig } from '../types/index.js';
import type { IAnalyticsService } from '../utils/analytics/analytics.js';
import { handleError } from '../utils/utils.js';
import { getDocsResponseText } from '../utils/getDocsResponseText.js';
import { extractComponentDocsConfig, createToolResponse } from '../utils/toolUtils.js';
import { getMcpClientTelemetryFields } from '../utils/analytics/mcpClientTelemetry.js';

/**
 * Factory function to create component documentation tools
 * This allows consumers to create MCP tools for their own component libraries
 */
export function createComponentDocsTool(
	toolDef: IToolConfig,
	libraryName: string,
	analytics?: IAnalyticsService,
	mcpHost?: McpServer,
) {
	// Extract and validate configuration
	const { options, componentsList, toolName, documentationType } =
		extractComponentDocsConfig(toolDef);

	// Define tool description
	const defaultComponentDescription = `Fetch ${libraryName} design-system documentation for the given component names (use the exact names returned by the component list tool—e.g. Button, Modal). Includes props, examples, and usage.`;
	const defaultGeneralDescription = `Fetch ${libraryName} general documentation (installation, CSS, theme setup). Call this before component docs when explaining how to install and style the design system.`;

	const toolDescription =
		toolDef.description ||
		(documentationType === 'general' ? defaultGeneralDescription : defaultComponentDescription);

	// Define tool schema
	const possibleValues = componentsList.join(', ');
	const generalDescribe = `Comma-separated general topics. Possible values: ${possibleValues}.`;
	const componentDescribe = `Comma-separated component documentation names (must match the list from the component-list tool exactly). Possible values: ${possibleValues}. If the user says informal names (e.g. Dialog for Modal), open general documentation first for the synonym table, then use the official name here.`;

	const toolSchema = toolDef.schema || {
		componentsList: z
			.string()
			.describe(documentationType === 'general' ? generalDescribe : componentDescribe),
	};

	// Create tool callback
	const toolCallback: ToolCallback<typeof toolSchema> = ({
		componentsList: componentsListParam,
	}) => {
		// Validate component list
		const resolvedStems = componentsListParam
			.split(',')
			.map((s: string) => s.trim())
			.filter((s: string) => s.length > 0);

		const invalidComponents = resolvedStems.filter(
			(comp: string) => !componentsList.includes(comp),
		);

		if (invalidComponents.length > 0) {
			// Track analytics for unavailable component docs
			analytics?.trackComponentDocsNotAvailable(invalidComponents, resolvedStems, {
				...getMcpClientTelemetryFields(mcpHost),
			});

			const validLabel =
				documentationType === 'general' ? 'Valid topic names' : 'Valid component names';

			return handleError({
				toolName,
				mcpErrorMessage: `Invalid argument componentsList. Invalid values: ${invalidComponents.join(
					', ',
				)}. 
        ${validLabel}: ${componentsList.join(', ')}.`,
			});
		}

		try {
			const responseText = getDocsResponseText(
				{
					docsList: resolvedStems.join(', '),
					documentationType,
					knowledgebasePath: options.knowledgebasePath,
				},
				libraryName,
			);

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
		schema: toolSchema,
		callback: toolDef.callback || toolCallback,
	};
}
