import type { ToolCallback } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { z } from 'zod';

import type { IAnalyticsConfig } from '../utils/analytics/analytics.js';

export type FigmaServerType = 'external' | 'in-house';

/** How this process accepts MCP traffic from its host client (Cursor, inspector, gateway, …). */
export type McpInboundTransport = 'stdio' | 'streamable-http';

/** Streamable HTTP endpoint (SDK `StreamableHTTPServerTransport`; GET + POST + DELETE on one path — typically `/mcp`). */
export interface IStreamableHttpInboundConfig {
	/** Listening host. Default `127.0.0.1`. */
	host?: string;
	/** Listening TCP port */
	port: number;
	/** URL path mounted for MCP — default `/mcp` */
	path?: string;
}

export interface IMcpServerConfig {
	/** Server name displayed in MCP client */
	name: string;
	/** Server version */
	version: string;
	/** The npm package name for your components (e.g., "@my-org/ui-components") - required for default tools */
	packageName: string;
	/** Display name for the component library (e.g. "Dew", "Shadcn UI Library", "MY ORG UI Library") - if not provided, will be inferred from packageName */
	libraryDisplayName?: string;
	/** Array of tools to be registered with the server */
	tools?: IToolConfig[];
	/** Figma API key for accessing Figma files (only required for external server) */
	figmaApiKey?: string;
	/** Whether to enable Figma integration (default: true) */
	enableFigma?: boolean;
	/** Whether to enable Playwright integration (default: true) */
	enablePlaywright?: boolean;
	/** Type of Figma MCP server to use - 'external' (figma-developer-mcp) or 'in-house' (Figma Desktop In-House Mode) */
	figmaServerType?: FigmaServerType;
	/** Custom Figma MCP server command (optional, only for external server) */
	figmaCommand?: string;
	/** Custom Playwright MCP server command (optional) */
	playwrightCommand?: string;
	/** Figma server port (default: 3334, only for external server) */
	figmaPort?: number;
	/** Playwright server port (default: 3335) */
	playwrightPort?: number;
	/** Maximum time to wait for external servers (default: 30000ms) */
	maxWaitTime?: number;
	/** Polling interval for health checks (default: 1000ms) */
	pollInterval?: number;
	/** Analytics configuration */
	analytics?: IAnalyticsConfig;
	/**
	 * Inbound transport mode. Defaults to `stdio` (IDE spawn).
	 * `streamable-http` exposes MCP on HTTP per spec (SSE used inside the transport for streaming).
	 */
	inboundTransport?: McpInboundTransport;
	/** Required when `inboundTransport` is `streamable-http`. */
	streamableHttp?: IStreamableHttpInboundConfig;
}

export interface IToolConfig {
	/** Tool identifier - use default IDs to override built-in tools (e.g., "get_component_docs", "create_cursor_rule_doc_gen") */
	id: string;
	/** Tool name used in MCP - defaults to id if not provided */
	name?: string;
	/** Tool description */
	description?: string;
	/** Tool schema */
	schema?: z.ZodRawShape;
	/** Tool callback function */
	callback?: ToolCallback<z.ZodRawShape>;
	/** Tool-specific options and parameters */
	options?: Record<string, unknown>;
	/** Whether to disable this tool */
	disabled?: boolean;
}

export type DocumentationType = 'components' | 'patterns' | 'tokens' | 'general' | string;

// Options interfaces for built-in tools (for type safety and intellisense)
// Note: libraryName comes from IMcpServerConfig.libraryDisplayName, not duplicated here
export interface IComponentDocsOptions {
	/** Absolute path to the knowledgebase directory */
	knowledgebasePath: string;
	/**
	 * Subfolder under knowledgebasePath (e.g. `components`, `general`).
	 * Defaults to `components`.
	 */
	documentationType?: DocumentationType;
}

export interface ICursorRulesOptions {
	/** The full CSS import path (e.g., "@my-org/ui-styles/assets/styles.css") - optional */
	cssPath?: string;
	/** The directory path where documentation should be saved (e.g., "docs/components") */
	docsOutputPath?: string;
}

export interface IDocsResponseConfig {
	docsList: string;
	documentationType: DocumentationType;
	knowledgebasePath: string;
}

export interface IComponentListConfig {
	documentationType: DocumentationType;
	knowledgebasePath: string;
}

export interface IExternalServerConfig {
	/** Whether to enable this external server */
	enabled: boolean;
	/** Custom command to start the server (optional) */
	command?: string;
	/** Server port */
	port: number;
	/** Server name for logging */
	name: string;
	/** Default command template */
	defaultCommand: string;
	/** Health check endpoint (default: /health) */
	healthEndpoint?: string;
	/** Maximum time to wait for server to start (default: 30000ms) */
	maxWaitTime?: number;
	/** Polling interval for health checks (default: 1000ms) */
	pollInterval?: number;
}
