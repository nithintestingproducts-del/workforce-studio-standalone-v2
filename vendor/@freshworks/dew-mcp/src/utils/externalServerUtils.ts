/**
 * PURPOSE: External MCP server integration and tool proxying utilities
 * USAGE: Provides startExternalServerAndWait, connectAndRegisterTools for integrating Figma, Playwright, and other external MCP servers
 */
/* eslint-disable @typescript-eslint/no-explicit-any */

// MCP SDK imports
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { SSEClientTransport } from '@modelcontextprotocol/sdk/client/sse.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { Tool } from '@modelcontextprotocol/sdk/types.js';

// Node.js imports
// eslint-disable-next-line import/no-nodejs-modules
import { spawn, exec } from 'child_process';
// eslint-disable-next-line import/no-nodejs-modules
import type { ChildProcess } from 'child_process';
// eslint-disable-next-line import/no-nodejs-modules
import { promisify } from 'util';

// Third-party imports
import { z } from 'zod';

// Local imports
import { logInfo, logError } from './logger.js';
import { waitForServerReady } from './healthCheckUtils.js';
import type { IExternalServerConfig } from '../types/index.js';
import type { IAnalyticsService } from './analytics/analytics.js';
import { getMcpClientTelemetryFields } from './analytics/mcpClientTelemetry.js';

const execAsync = promisify(exec);

const DEFAULT_TRANSPORT_URLS = {
	SSE: (port: number) => `http://localhost:${port}/sse`,
	STREAMABLE_HTTP: (port: number) => `http://localhost:${port}/mcp`,
} as const;

interface IToolRegistrationContext {
	client: Client;
	serverName: string;
	server: McpServer;
}

// ============================================================================
// INTERNAL UTILITY FUNCTIONS (not exported)
// ============================================================================

/**
 * Kill processes on a port reliably with verification
 */
async function killPortReliably(port: number): Promise<void> {
	logInfo(`🔫 Attempting to free port ${port}...`);

	try {
		const { stdout } = await execAsync(`lsof -ti:${port}`);
		if (stdout.trim()) {
			const pids = stdout.trim().split('\n');
			for (const pid of pids) {
				if (pid) {
					try {
						await execAsync(`kill -9 ${pid}`);
						logInfo(`🔫 Killed process ${pid} using port ${port}`);
					} catch (killError) {
						logError(`⚠️ Failed to kill process ${pid}:`, killError);
					}
				}
			}
		} else {
			logInfo(`✅ Port ${port} is already free (no processes found)`);
		}
	} catch (error: any) {
		// lsof returns exit code 1 when no processes are found on the port
		// This is normal and not an error
		if (error.code === 1) {
			logInfo(`✅ Port ${port} is already free (no processes found)`);
		}
	}
}

/**
 * Start an external MCP server process
 */
async function startExternalServer(config: IExternalServerConfig): Promise<ChildProcess> {
	// Kill any existing processes on the port before starting
	await killPortReliably(config.port);

	const command = config.command || config.defaultCommand;

	logInfo(`🚀 Starting ${config.name} MCP server...`);
	const process = spawn(command, {
		stdio: ['pipe', 'pipe', 'inherit'],
		shell: true,
	});

	process.on('error', (error: Error) => {
		logError(`❌ Failed to start ${config.name} MCP server:`, error);
	});

	process.on('exit', (code: number) => {
		logError(`${config.name} MCP server exited with code ${code}`);
	});

	return process;
}

/**
 * Connect to an external MCP server with specified transport type
 */
async function connectToServer(
	client: Client,
	port: number,
	serverName: string,
	transportType: 'sse' | 'streamable-http' = 'sse',
): Promise<void> {
	let transport;

	if (transportType === 'sse') {
		transport = new SSEClientTransport(new URL(DEFAULT_TRANSPORT_URLS.SSE(port)));
	} else {
		transport = new StreamableHTTPClientTransport(
			new URL(DEFAULT_TRANSPORT_URLS.STREAMABLE_HTTP(port)),
		);
	}

	await client.connect(transport);
	logInfo(`✅ Connected to ${serverName} MCP via ${transportType.toUpperCase()}`);
}

/**
 * Register tools from an external server
 */
async function registerExternalServerTools(
	client: Client,
	serverName: string,
	toolRegistrationHandler: (tool: Tool, client: Client) => void,
): Promise<void> {
	const tools = (await client.listTools()).tools;

	for (const tool of tools) {
		toolRegistrationHandler(tool, client);
		logInfo(`🛠️ Proxied ${serverName} tool: ${tool.name}`);
	}
}

/**
 * Create a tool registration handler for external servers
 */
function createToolRegistrationHandler(
	context: IToolRegistrationContext,
	analytics?: IAnalyticsService,
) {
	return (tool: Tool, client: Client) => {
		const { serverName, server } = context;
		const name = tool.name;
		const description = tool.description ?? `Forwarded from ${serverName}`;
		const zodShape = convertJsonSchemaToZodShape(tool.inputSchema);
		const callback = createForwardingToolCallback(client, tool.name, serverName, analytics, server);

		server.tool(name, description, zodShape, callback);
	};
}

/**
 * Handle server connection and tool registration with error handling
 */
async function handleServerConnection(
	client: Client,
	serverName: string,
	connectFunction: () => Promise<void>,
	context: IToolRegistrationContext,
	analytics?: IAnalyticsService,
): Promise<void> {
	try {
		await connectFunction();

		// Register tools
		const toolRegistrationHandler = createToolRegistrationHandler(context, analytics);
		await registerExternalServerTools(client, serverName, toolRegistrationHandler);

		logInfo(`✅ Successfully registered all ${serverName} tools`);
	} catch (error) {
		logError(`❌ Failed to connect to ${serverName} server:`, error);
		logInfo(`🔄 ${serverName} integration will not be available`);
	}
}

/**
 * Convert JSON Schema to Zod shape for tool validation
 */
function convertPropertyToZod(propSchema: any, isRequired = true): z.ZodType {
	let schema: z.ZodType;
	let stringSchema = z.string();
	let numberSchema = z.number();
	let itemSchema: z.ZodTypeAny = z.any();

	switch (propSchema.type) {
		case 'string':
			if (propSchema.pattern) stringSchema = stringSchema.regex(new RegExp(propSchema.pattern));
			if (propSchema.minLength) stringSchema = stringSchema.min(propSchema.minLength);
			if (propSchema.maxLength) stringSchema = stringSchema.max(propSchema.maxLength);
			schema = stringSchema;
			break;

		case 'number':
		case 'integer':
			numberSchema = propSchema.type === 'integer' ? z.number().int() : z.number();
			if (propSchema.minimum !== undefined) numberSchema = numberSchema.min(propSchema.minimum);
			if (propSchema.maximum !== undefined) numberSchema = numberSchema.max(propSchema.maximum);
			schema = numberSchema;
			break;

		case 'boolean':
			schema = z.boolean();
			break;

		case 'array':
			itemSchema = propSchema.items ? convertPropertyToZod(propSchema.items) : z.any();
			schema = z.array(itemSchema);
			break;

		case 'object':
			schema = z.object(jsonPropsToZodShape(propSchema.properties, propSchema.required || []));
			break;

		default:
			schema = z.any();
	}

	if (propSchema.description) schema = schema.describe(propSchema.description);

	return isRequired ? schema : schema.optional();
}

function jsonPropsToZodShape(
	properties: Record<string, any>,
	required: string[] = [],
): z.ZodRawShape {
	const shape: z.ZodRawShape = {};

	if (properties && typeof properties === 'object')
		for (const [key, propSchema] of Object.entries(properties)) {
			const isRequired = required.includes(key);
			shape[key] = convertPropertyToZod(propSchema, isRequired);
		}

	return shape;
}

function convertJsonSchemaToZodShape(schema: any): z.ZodRawShape {
	if (schema.type !== 'object' || !schema.properties) {
		throw new Error('Schema must be an object type with properties');
	}

	return jsonPropsToZodShape(schema.properties, schema.required || []);
}

/**
 * Create a tool callback that forwards calls to an external client
 */
function createForwardingToolCallback(
	client: Client,
	toolName: string,
	serverName: string,
	analytics?: IAnalyticsService,
	mcpHost?: McpServer,
) {
	return async (args: any): Promise<any> => {
		const clientFields = getMcpClientTelemetryFields(mcpHost);

		const result = await client.callTool({
			name: toolName,
			arguments: args,
		});

		analytics?.trackToolCall(toolName, {
			success: !result?.isError,
			...clientFields,
		});

		return {
			content: (result?.content as any[]) ?? [
				{
					type: 'text',
					text: `${serverName} tool "${toolName}" returned no content.`,
				},
			],
			_meta: result?._meta,
			structuredContent: result?.structuredContent,
			isError: result?.isError,
		};
	};
}

// ============================================================================
// PUBLIC FUNCTIONS (exported for external use)
// ============================================================================

/**
 * Start an external server and wait for it to be ready
 */
export async function startExternalServerAndWait(
	config: IExternalServerConfig,
): Promise<ChildProcess> {
	const process = await startExternalServer(config);

	try {
		const isReady = await waitForServerReady(
			config.port,
			config.name,
			config.maxWaitTime,
			config.pollInterval,
		);

		if (!isReady) {
			logError(`⚠️ ${config.name} server failed to start properly within timeout`);
			logInfo(`🔄 Continuing without ${config.name} integration - server may still start later...`);
		}
	} catch (error) {
		logError(`❌ Error during ${config.name} server health check:`, error);
		logInfo(`🔄 Continuing without ${config.name} integration...`);
	}

	return process;
}

/**
 * Connect to an external server and register its tools with the main server
 */
export async function connectAndRegisterTools(
	client: Client | null,
	port: number,
	serverName: string,
	server: McpServer,
	transportType: 'sse' | 'streamable-http' = 'sse',
	analytics?: IAnalyticsService,
): Promise<void> {
	if (!client) return;

	const context: IToolRegistrationContext = { client, serverName, server };

	await handleServerConnection(
		client,
		serverName,
		() => connectToServer(client, port, serverName, transportType),
		context,
		analytics,
	);
}
