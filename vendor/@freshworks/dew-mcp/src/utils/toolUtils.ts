/**
 * PURPOSE: Tool configuration and response formatting utilities
 * USAGE: Provides extractComponentDocsConfig, createToolResponse, formatComponentListResponse functions for MCP tool creation
 */
import type { DocumentationType, IToolConfig, IComponentDocsOptions } from '../types/index.js';
import { getDocsList, getToolDisplayName } from './utils.js';

/**
 * Extract and validate component documentation tool configuration
 * Specifically for tools that need knowledgebasePath and components list
 */
export function extractComponentDocsConfig(toolDef: IToolConfig) {
	const options = toolDef.options as unknown as IComponentDocsOptions;

	if (!options?.knowledgebasePath) {
		throw new Error(`Tool ${toolDef.id} requires knowledgebasePath in options`);
	}

	const documentationType: DocumentationType = options.documentationType ?? 'components';

	const componentsList = getDocsList({
		documentationType,
		knowledgebasePath: options.knowledgebasePath,
	});

	const toolName = getToolDisplayName(toolDef);

	return {
		options,
		componentsList,
		toolName,
		documentationType,
	};
}

/**
 * Create standard tool response
 */
export function createToolResponse(text: string) {
	return {
		content: [
			{
				type: 'text' as const,
				text: text.trim(),
			},
		],
	};
}

/**
 * Format component list response
 */
export function formatComponentListResponse(
	componentsList: string[],
	libraryName: string,
	documentationType: DocumentationType = 'components',
): string {
	const sortedComponents = [...componentsList].sort();
	const componentList = sortedComponents.map((component) => `- ${component}`).join('\n');

	const headline =
		documentationType === 'general'
			? `Available ${libraryName} general documentation topics`
			: `Available ${libraryName} Design System components`;

	const totalLine =
		documentationType === 'general'
			? `Total: ${componentsList.length} topic(s) available.`
			: `Total: ${componentsList.length} component(s) with documentation.`;

	return `${headline}:\n\n${componentList}\n\n${totalLine}`;
}
