// MCP SDK imports
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

// Local imports
import type { IMcpServerConfig, IExternalServerConfig } from './types/index.js';
import {
	startExternalServerAndWait,
	connectAndRegisterTools,
} from './utils/externalServerUtils.js';
import {
	createMcpServer,
	startMcpServer,
	setupComponentLibraryTools,
} from './utils/serverUtils.js';
import { createAnalyticsService } from './utils/analytics/analytics.js';
import { getMcpClientTelemetryFields } from './utils/analytics/mcpClientTelemetry.js';
import { logInfo } from './utils/logger.js';

import type { IAnalyticsService } from './utils/analytics/analytics.js';

interface ITimingMetrics {
	externalServerDuration: number;
	serverCreationDuration: number;
	connectionDuration: number;
	componentSetupDuration: number;
	serverStartDuration: number;
}

interface IServerSetupResult extends ITimingMetrics {
	server: McpServer;
	analytics?: IAnalyticsService;
}

const DEFAULT_IN_HOUSE_FIGMA_PORT = 3845;

// ============================================================================
// INTERNAL UTILITY FUNCTIONS (not exported)
// ============================================================================

/**
 * Create external server configurations
 */
function createExternalServerConfigs(config: IMcpServerConfig): {
	figmaConfig: IExternalServerConfig;
	playwrightConfig: IExternalServerConfig;
} {
	const {
		figmaApiKey,
		enableFigma = true,
		enablePlaywright = true,
		figmaServerType = 'external',
		figmaCommand,
		playwrightCommand,
		figmaPort = 3334,
		playwrightPort = 3335,
		maxWaitTime = 30000,
		pollInterval = 1000,
	} = config;

	const figmaConfig: IExternalServerConfig = {
		enabled: enableFigma && figmaServerType === 'external',
		command: figmaCommand,
		port: figmaPort,
		name: 'Figma (External)',
		defaultCommand: `npx -y @freshworks/figma-developer-mcp --figma-api-key=${figmaApiKey} --port ${figmaPort} --transport sse`,
		maxWaitTime,
		pollInterval,
	};

	const playwrightConfig: IExternalServerConfig = {
		enabled: enablePlaywright,
		command: playwrightCommand,
		port: playwrightPort,
		name: 'Playwright',
		defaultCommand: `npx @playwright/mcp --port ${playwrightPort} --isolated`,
		maxWaitTime,
		pollInterval,
	};

	return { figmaConfig, playwrightConfig };
}

/**
 * Create MCP clients for external servers
 */
function createExternalClients(config: IMcpServerConfig): {
	figmaClient: Client | null;
	playwrightClient: Client | null;
} {
	const { enableFigma, enablePlaywright } = config;

	const figmaClient = enableFigma ? new Client({ name: 'figma-wrapper', version: '1.0.0' }) : null;
	const playwrightClient = enablePlaywright
		? new Client({ name: 'playwright-wrapper', version: '1.0.0' })
		: null;

	return { figmaClient, playwrightClient };
}

/**
 * Start external servers in parallel
 */
async function startExternalServers(
	figmaConfig: IExternalServerConfig,
	playwrightConfig: IExternalServerConfig,
	config: IMcpServerConfig,
): Promise<number> {
	const { enableFigma, figmaServerType, enablePlaywright } = config;
	const serverPromises: Promise<unknown>[] = [];

	// Only start external Figma server if using external type
	if (enableFigma && figmaServerType === 'external') {
		serverPromises.push(startExternalServerAndWait(figmaConfig));
	}

	if (enablePlaywright) {
		serverPromises.push(startExternalServerAndWait(playwrightConfig));
	}

	const startTime = Date.now();
	await Promise.all(serverPromises);
	return Date.now() - startTime;
}

/**
 * Connect to external servers in parallel
 */
async function connectToExternalServers(
	config: IMcpServerConfig,
	figmaClient: Client | null,
	playwrightClient: Client | null,
	server: McpServer,
	analytics?: IAnalyticsService,
): Promise<number> {
	const {
		enableFigma = true,
		figmaServerType = 'external',
		figmaPort = 3334,
		enablePlaywright = true,
		playwrightPort = 3335,
	} = config;
	const connectionPromises: Promise<void>[] = [];
	const transportType = 'streamable-http';

	// Connect to Figma server based on type
	if (enableFigma) {
		const isInHouse = figmaServerType === 'in-house';
		const port = isInHouse ? DEFAULT_IN_HOUSE_FIGMA_PORT : figmaPort;
		const serverName = isInHouse ? 'Figma (In-House)' : 'Figma (External)';

		const figmaConnectionPromise = connectAndRegisterTools(
			figmaClient,
			port,
			serverName,
			server,
			transportType,
			analytics,
		)
			.then(() => {
				analytics?.trackExternalServerConnection(serverName, true);
			})
			.catch((error) => {
				analytics?.trackExternalServerConnection(serverName, false);
				throw error;
			});

		connectionPromises.push(figmaConnectionPromise);
	}

	if (enablePlaywright) {
		const playwrightConnectionPromise = connectAndRegisterTools(
			playwrightClient,
			playwrightPort,
			'Playwright',
			server,
			transportType,
			analytics,
		)
			.then(() => {
				analytics?.trackExternalServerConnection('Playwright', true);
			})
			.catch((error) => {
				analytics?.trackExternalServerConnection('Playwright', false);
				throw error;
			});

		connectionPromises.push(playwrightConnectionPromise);
	}

	const startTime = Date.now();
	await Promise.all(connectionPromises);
	return Date.now() - startTime;
}

/**
 * Setup the main MCP server and all components
 */
async function setupServer(config: IMcpServerConfig): Promise<IServerSetupResult> {
	// Initialize analytics service only if enabled
	const analytics = config.analytics?.enabled
		? await createAnalyticsService(config.analytics)
		: undefined;

	// Create external server configurations
	const { figmaConfig, playwrightConfig } = createExternalServerConfigs(config);

	// Create external clients
	const { figmaClient, playwrightClient } = createExternalClients(config);

	// Start external servers
	const externalServerDuration = await startExternalServers(figmaConfig, playwrightConfig, config);

	// Create the main MCP server
	const serverCreationStart = Date.now();
	const server = createMcpServer(config);
	const serverCreationDuration = Date.now() - serverCreationStart;

	// Register Dew tools BEFORE inbound transport attaches (stdio MCP hosts send initialize immediately).
	const componentSetupStart = Date.now();
	await setupComponentLibraryTools(server, config, analytics);
	const componentSetupDuration = Date.now() - componentSetupStart;

	// Attach transport next so MCP initialize can succeed while outbound integrations initialize.
	const serverStartStart = Date.now();
	await startMcpServer(server, config);
	const serverStartDuration = Date.now() - serverStartStart;

	const connectionDuration = await connectToExternalServers(
		config,
		figmaClient,
		playwrightClient,
		server,
		analytics,
	);

	return {
		server,
		analytics,
		externalServerDuration,
		serverCreationDuration,
		connectionDuration,
		componentSetupDuration,
		serverStartDuration,
	};
}

/**
 * Log performance metrics and track analytics
 */
async function logPerformanceMetrics(
	setupResult: IServerSetupResult,
	totalDuration: number,
	config: IMcpServerConfig,
	analytics?: IAnalyticsService,
): Promise<void> {
	const metrics = setupResult;
	logInfo(
		`🎉 Integrated MCP Server ready in ${totalDuration}ms (${(totalDuration / 1000).toFixed(2)}s)`,
	);
	logInfo(
		`📊 Breakdown: External spawn ${metrics.externalServerDuration}ms, Server creation ${metrics.serverCreationDuration}ms, Component tools ${metrics.componentSetupDuration}ms, Inbound transport ${metrics.serverStartDuration}ms, Outbound MCP attach ${metrics.connectionDuration}ms`,
	);

	// Track server startup analytics
	if (analytics?.isEnabled()) {
		const inboundTransport = config.inboundTransport ?? 'stdio';
		analytics.trackServerStartup({
			...getMcpClientTelemetryFields(setupResult.server),
			total_duration_ms: totalDuration,
			external_server_duration_ms: metrics.externalServerDuration,
			server_creation_duration_ms: metrics.serverCreationDuration,
			connection_duration_ms: metrics.connectionDuration,
			component_setup_duration_ms: metrics.componentSetupDuration,
			server_start_duration_ms: metrics.serverStartDuration,
			figma_enabled: config.enableFigma,
			playwright_enabled: config.enablePlaywright,
			tools_count: config.tools?.length || 0,
			inbound_transport: inboundTransport,
		});
	}
}

// ============================================================================
// EXPORTED FUNCTIONS
// ============================================================================

/**
 * Create an integrated MCP server with component library, Figma, and Playwright tools
 */
export async function createMCPServer(config: IMcpServerConfig): Promise<void> {
	const totalStartTime = Date.now();

	// Setup server and get metrics
	const result = await setupServer(config);

	// Log performance metrics and track analytics
	const totalDuration = Date.now() - totalStartTime;
	await logPerformanceMetrics(result, totalDuration, config, result.analytics);
}
