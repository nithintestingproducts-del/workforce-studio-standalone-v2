/**
 * PURPOSE: Core MCP server creation and tool registration utilities
 * USAGE: Provides createMcpServer, startMcpServer, registerAllTools, mergeComponentLibraryTools, setupComponentLibraryTools for server setup
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
// External dependencies
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';

// Internal types
import type { IMcpServerConfig, IToolConfig, IComponentDocsOptions } from '../types/index.js';
import type { IAnalyticsService } from './analytics/analytics.js';

// Internal utilities
import { logInfo, logError } from './logger.js';
import { inferLibraryName, getToolDisplayName } from './utils.js';
import { KNOWLEDGEBASE_DIRECTORY } from './tokens.js';
import { getMcpClientTelemetryFields } from './analytics/mcpClientTelemetry.js';

// Tool factories
import { createComponentDocsTool } from '../tools/createComponentDocsTool.js';
import { createComponentListTool } from '../tools/createComponentListTool.js';
import { createCursorRulesTool } from '../tools/createCursorRulesForDocsTool.js';

// ============================================================================
// INTERNAL UTILITY FUNCTIONS (not exported)
// ============================================================================

// Default tool names that can be overridden
const DEFAULT_TOOL_IDS = {
	COMPONENT_DOCS: 'get_component_docs',
	COMPONENT_LIST: 'get_component_list',
	GENERAL_DOCS: 'get_general_docs',
	GENERAL_LIST: 'get_general_list',
	CURSOR_RULES: 'create_cursor_rule_doc_gen',
} as const;

/**
 * Default tool configurations
 */
function getDefaultToolConfigs(): Record<string, IToolConfig> {
	return {
		[DEFAULT_TOOL_IDS.COMPONENT_DOCS]: {
			id: DEFAULT_TOOL_IDS.COMPONENT_DOCS,
			name: DEFAULT_TOOL_IDS.COMPONENT_DOCS,
			options: {
				knowledgebasePath: KNOWLEDGEBASE_DIRECTORY,
				documentationType: 'components',
			},
		},
		[DEFAULT_TOOL_IDS.COMPONENT_LIST]: {
			id: DEFAULT_TOOL_IDS.COMPONENT_LIST,
			name: DEFAULT_TOOL_IDS.COMPONENT_LIST,
			options: {
				knowledgebasePath: KNOWLEDGEBASE_DIRECTORY,
				documentationType: 'components',
			},
		},
		[DEFAULT_TOOL_IDS.GENERAL_DOCS]: {
			id: DEFAULT_TOOL_IDS.GENERAL_DOCS,
			name: DEFAULT_TOOL_IDS.GENERAL_DOCS,
			options: {
				knowledgebasePath: KNOWLEDGEBASE_DIRECTORY,
				documentationType: 'general',
			},
		},
		[DEFAULT_TOOL_IDS.GENERAL_LIST]: {
			id: DEFAULT_TOOL_IDS.GENERAL_LIST,
			name: DEFAULT_TOOL_IDS.GENERAL_LIST,
			options: {
				knowledgebasePath: KNOWLEDGEBASE_DIRECTORY,
				documentationType: 'general',
			},
		},
		[DEFAULT_TOOL_IDS.CURSOR_RULES]: {
			id: DEFAULT_TOOL_IDS.CURSOR_RULES,
			name: DEFAULT_TOOL_IDS.CURSOR_RULES,
			options: {
				docsOutputPath: 'knowledgebase/components',
			},
		},
	};
}

/**
 * Generic function to merge provided tool config with default config
 */
function mergeToolWithDefaults(defaultTool: IToolConfig, providedTool?: IToolConfig): IToolConfig {
	if (!providedTool) {
		return defaultTool;
	}

	return {
		...providedTool,
		name: providedTool.name || providedTool.id, // Default name to id
		options: {
			...defaultTool.options,
			...providedTool.options,
		},
	};
}

/**
 * Process default tools - merge with provided overrides if they exist
 */
function getDefaultTools(config: IMcpServerConfig, providedTools: IToolConfig[]): IToolConfig[] {
	const defaultToolConfigs = getDefaultToolConfigs();
	const defaultTools: IToolConfig[] = [];

	Object.values(defaultToolConfigs).forEach((defaultTool) => {
		const providedTool = providedTools.find((tool) => tool.id === defaultTool.id);
		const finalTool = mergeToolWithDefaults(defaultTool, providedTool);

		defaultTools.push(finalTool);
	});

	return defaultTools;
}

/**
 * Process custom tools (tools that don't match default IDs)
 */
function getCustomTools(config: IMcpServerConfig, providedTools: IToolConfig[]): IToolConfig[] {
	const defaultToolConfigs = getDefaultToolConfigs();

	// Filter for custom tools (tools that don't match default IDs)
	const customTools = providedTools.filter((tool) => !defaultToolConfigs[tool.id]);

	// Ensure custom tools have names defaulted to their IDs
	const processedCustomTools = customTools.map((tool) => ({
		...tool,
		name: getToolDisplayName(tool),
	}));

	processedCustomTools.forEach((tool) => {
		logInfo(`🔧 Added custom tool: ${getToolDisplayName(tool)}`);
	});

	return processedCustomTools;
}

/**
 * Type guard to check if options match IComponentDocsOptions
 */
function isComponentDocsOptions(options: unknown): options is IComponentDocsOptions {
	if (!options || typeof options !== 'object') return false;

	const opts = options as Record<string, unknown>;
	return typeof opts.knowledgebasePath === 'string';
}

function isMcpToolErrorResult(result: unknown): result is { isError: true; content?: unknown } {
	return (
		typeof result === 'object' &&
		result !== null &&
		'isError' in result &&
		(result as { isError?: boolean }).isError === true
	);
}

function errorTextFromToolResult(result: { content?: unknown }): string | undefined {
	const content = result.content;
	if (!Array.isArray(content) || content.length === 0) {
		return undefined;
	}
	const first = content[0];
	if (
		first &&
		typeof first === 'object' &&
		'text' in first &&
		typeof (first as { text?: unknown }).text === 'string'
	) {
		const text = (first as { text: string }).text;
		return text.length > 2000 ? `${text.slice(0, 2000)}…` : text;
	}
	return undefined;
}

/**
 * Wrap a tool callback with analytics tracking
 */
function wrapCallbackWithAnalytics(
	originalCallback: any,
	toolName: string,
	toolId: string,
	analytics?: IAnalyticsService,
	mcpHost?: McpServer,
) {
	if (!analytics?.isEnabled()) {
		return originalCallback;
	}

	return async (args: any): Promise<any> => {
		const clientFields = getMcpClientTelemetryFields(mcpHost);
		if (analytics.isEnabled() && clientFields.mcp_client_name) {
			logInfo(
				`📱 MCP clientInfo: name=${clientFields.mcp_client_name}` +
					(clientFields.mcp_client_version ? ` version=${clientFields.mcp_client_version}` : ''),
			);
		}

		try {
			// Execute the original callback
			const result = await originalCallback(args);

			const failed = isMcpToolErrorResult(result);

			// Tools often return { isError: true } via handleError() without throwing — count those as failures in Haystack.
			const trackingProperties: Record<string, unknown> = {
				success: !failed,
				...clientFields,
			};

			if (failed) {
				const msg = errorTextFromToolResult(result);
				if (msg) {
					trackingProperties.error_message = msg;
				}
			}

			// Add component-specific data if available
			if (toolId === DEFAULT_TOOL_IDS.COMPONENT_DOCS || toolId === DEFAULT_TOOL_IDS.GENERAL_DOCS) {
				trackingProperties.components = args.componentsList;
			}

			analytics.trackToolCall(toolName, trackingProperties);

			return result;
		} catch (error) {
			// Track failed tool call
			analytics.trackToolCall(toolName, {
				success: false,
				...clientFields,
				error_message: error instanceof Error ? error.message : String(error),
			});

			throw error;
		}
	};
}

/**
 * Register a custom tool with the server
 */
function registerCustomTool(
	server: McpServer,
	toolDef: IToolConfig,
	analytics?: IAnalyticsService,
): void {
	const toolName = getToolDisplayName(toolDef);
	const schema = toolDef.schema || {};

	if (toolDef.description && toolDef.callback) {
		const wrappedCallback = wrapCallbackWithAnalytics(
			toolDef.callback,
			toolName,
			toolDef.id,
			analytics,
			server,
		);
		server.tool(toolName, toolDef.description, schema, wrappedCallback);
		logInfo(`🛠️ Added custom tool: ${toolName}`);
	} else {
		throw new Error(`Custom tool '${toolName}' must have description and callback defined`);
	}
}

/**
 * Common tool registration function that can be used by both component library and integrated servers
 */
async function registerComponentTool(
	server: McpServer,
	toolDef: IToolConfig,
	config: IMcpServerConfig,
	libraryName?: string,
	analytics?: IAnalyticsService,
): Promise<void> {
	const toolName = getToolDisplayName(toolDef);

	if (toolDef.id === DEFAULT_TOOL_IDS.CURSOR_RULES) {
		const tool = createCursorRulesTool(toolDef, config);
		const wrappedCallback = wrapCallbackWithAnalytics(
			tool.callback,
			toolName,
			toolDef.id,
			analytics,
			server,
		);
		server.tool(toolName, tool.description, tool.schema, wrappedCallback);
		logInfo(`🛠️ Added tool: ${toolName}`);
		return;
	} else if (
		toolDef.id === DEFAULT_TOOL_IDS.COMPONENT_DOCS ||
		toolDef.id === DEFAULT_TOOL_IDS.COMPONENT_LIST ||
		toolDef.id === DEFAULT_TOOL_IDS.GENERAL_DOCS ||
		toolDef.id === DEFAULT_TOOL_IDS.GENERAL_LIST
	) {
		const options = toolDef.options as unknown;
		if (!isComponentDocsOptions(options)) {
			throw new Error(`${toolName} tool requires knowledgebasePath in options`);
		}

		logInfo(`📁 Knowledgebase path: ${options.knowledgebasePath}`);

		const finalLibraryName =
			libraryName || config.libraryDisplayName || inferLibraryName(config.packageName);
		const tool =
			toolDef.id === DEFAULT_TOOL_IDS.COMPONENT_DOCS || toolDef.id === DEFAULT_TOOL_IDS.GENERAL_DOCS
				? createComponentDocsTool(toolDef, finalLibraryName, analytics, server)
				: createComponentListTool(toolDef, finalLibraryName);

		const wrappedCallback = wrapCallbackWithAnalytics(
			tool.callback,
			toolName,
			toolDef.id,
			analytics,
			server,
		);
		server.tool(toolName, tool.description, tool.schema, wrappedCallback);
		logInfo(`🛠️ Added tool: ${toolName}`);
		return;
	}

	registerCustomTool(server, toolDef, analytics);
}

// ============================================================================
// PUBLIC FUNCTIONS (exported for external use)
// ============================================================================

/**
 * Create and configure the main MCP server
 */
export function createMcpServer(config: IMcpServerConfig): McpServer {
	return new McpServer({
		name: config.name,
		version: config.version,
	});
}

/**
 * Connect the MCP server to its inbound transport (stdio or Streamable HTTP `/mcp`).
 */
export async function startMcpServer(server: McpServer, config: IMcpServerConfig): Promise<void> {
	const mode = config.inboundTransport ?? 'stdio';

	if (mode === 'streamable-http') {
		const { startMcpStreamableHttpServer } = await import('./streamableHttpInboundServer.js');
		await startMcpStreamableHttpServer(server, config);
		return;
	}

	try {
		const transport = new StdioServerTransport();
		await server.connect(transport);
		logInfo(`📐 ${config.name} MCP Server running via stdio`);
	} catch (error: unknown) {
		logError(`${config.name} MCP Error:`, error);
		process.exit(1);
	}
}

/**
 * Process and register all tools with the server
 */
export async function registerAllTools(
	server: McpServer,
	config: IMcpServerConfig,
	analytics?: IAnalyticsService,
): Promise<void> {
	const tools = config.tools || [];

	// Process and register all tools
	for (const toolDef of tools) {
		if (toolDef.disabled) {
			logInfo(`⏭️ Skipping disabled tool: ${getToolDisplayName(toolDef)}`);
			continue;
		}

		try {
			await registerComponentTool(server, toolDef, config, undefined, analytics);
		} catch (error) {
			logError(`Failed to register tool ${getToolDisplayName(toolDef)}:`, error);
		}
	}
}

/**
 * Process and merge default and custom tools
 * This function handles the common logic for processing tools in both standalone and integrated servers
 */
export function mergeComponentLibraryTools(config: IMcpServerConfig): IMcpServerConfig {
	const providedTools = config.tools || [];

	// Get default tools with any provided overrides
	const defaultTools = getDefaultTools(config, providedTools);

	// Get custom tools
	const customTools = getCustomTools(config, providedTools);

	// Concatenate both arrays
	const tools = defaultTools.concat(customTools);

	// Update config with final tools array
	return {
		...config,
		tools,
	};
}

/**
 * Setup component library tools with the server
 */
export async function setupComponentLibraryTools(
	server: McpServer,
	config: IMcpServerConfig,
	analytics?: IAnalyticsService,
): Promise<void> {
	const finalConfig = mergeComponentLibraryTools(config);

	// Register all tools using the common registration handler
	await registerAllTools(server, finalConfig, analytics);
}
