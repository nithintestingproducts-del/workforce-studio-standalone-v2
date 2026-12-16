/**
 * PURPOSE: Command line argument parsing utilities
 * USAGE: Provides functions to parse and validate MCP server configuration from command line
 */
import { logInfo, logError } from './logger.js';

export type ParsedInboundTransportCli = 'stdio' | 'streamable-http';

/**
 * Parse command line arguments for MCP server configuration
 */
export interface IMCPConfig {
	figmaApiKey: string;
	figmaServerType: 'external' | 'in-house';
	enableFigma: boolean;
	enablePlaywright: boolean;
	inboundTransport: ParsedInboundTransportCli;
	httpHost: string;
	httpPort: number;
	httpPath: string;
}

/**
 * Show help message and exit
 */
function showHelp(): never {
	logInfo(`
Integrated Model Context Protocol Server

Usage: node index.js [options]

Options:
  --figma-api-key=<key>     Figma API key (required for external server)
  --figma-server-type=<type> 'external' or 'in-house' (default: external)
  --disable-figma           Disable Figma integration
  --disable-playwright      Disable Playwright integration
  --transport=<mode>        Inbound MCP: 'stdio' (default) or 'http' (Streamable HTTP stateless on /mcp)
  --http-host=<host>        Bind address for Streamable HTTP (default: 127.0.0.1)
  --http-port=<port>        TCP port for Streamable HTTP (default: 3030 when --transport=http)
  --http-path=<path>        MCP path (default: /mcp)
  --help                    Show this help message

Environment:
  DEW_MCP_TRANSPORT         Optional: 'stdio' | 'http' (same as --transport)
  PORT                      When set and --http-port omitted, used as listen port (e.g. AWS Elastic Beanstalk)
  DEW_MCP_HTTP_HOST         When set and --http-host omitted, bind address (use 0.0.0.0 behind a load balancer)

Analytics (Haystack ingest):
  DEW_MCP_ANALYTICS_DISABLED              Set only 'true' to opt out of telemetry entirely
  DEW_MCP_ANALYTICS_AUTH_TOKEN           CI build (inject builtin); deployment host overrides baked value
  DEW_MCP_ANALYTICS_URL                  Full ingest URL (default staging .../freshreports/analytics)

Examples:
  # External Figma server with API key
  node index.js --figma-api-key=your-key --figma-server-type=external
  
  # In-house Figma server (no API key needed)
  node index.js --figma-server-type=in-house
  
  # External server with API key (server type defaults to external)
  node index.js --figma-api-key=your-key
  
  # Disable integrations
  node index.js --disable-figma --disable-playwright
  
  # Streamable HTTP MCP (default http://127.0.0.1:3030/mcp)
  node index.js --transport=http
  # Note: in HTTP mode, Figma + Playwright integrations are forced OFF

  # Show help
  node index.js --help
`);
	process.exit(0);
}

/**
 * Parse named arguments from command line
 */
function parseNamedArgs(args: string[]): {
	figmaApiKey: string;
	figmaServerType: string;
	transportRaw: string;
	httpHost: string;
	httpPort: string;
	httpPath: string;
} {
	let figmaApiKey = '';
	let figmaServerType = 'external';
	let transportRaw = '';
	let httpHost = '';
	let httpPort = '';
	let httpPath = '';

	// Parse named arguments
	for (const arg of args) {
		if (arg.startsWith('--figma-api-key=')) {
			figmaApiKey = arg.split('=')[1] || '';
		} else if (arg.startsWith('--figma-server-type=')) {
			figmaServerType = arg.split('=')[1] || '';
		} else if (arg.startsWith('--transport=')) {
			transportRaw = arg.split('=')[1] || '';
		} else if (arg.startsWith('--http-host=')) {
			httpHost = arg.split('=')[1] || '';
		} else if (arg.startsWith('--http-port=')) {
			httpPort = arg.split('=')[1] || '';
		} else if (arg.startsWith('--http-path=')) {
			httpPath = arg.split('=')[1] || '';
		}
	}

	return { figmaApiKey, figmaServerType, transportRaw, httpHost, httpPort, httpPath };
}

/**
 * Parse flag arguments from command line
 */
function parseFlagArgs(args: string[]): { enableFigma: boolean; enablePlaywright: boolean } {
	let enableFigma = true;
	let enablePlaywright = true;

	// Parse flag arguments
	for (const arg of args) {
		if (arg === '--disable-figma') {
			enableFigma = false;
		} else if (arg === '--disable-playwright') {
			enablePlaywright = false;
		}
	}

	return { enableFigma, enablePlaywright };
}

/**
 * Validate configuration values
 */
function resolveInboundTransport(transportRaw: string): {
	mode: ParsedInboundTransportCli;
	error?: string;
} {
	const fromEnv = (process.env.DEW_MCP_TRANSPORT || '').trim().toLowerCase();
	const raw = (transportRaw || fromEnv || 'stdio').trim().toLowerCase();

	if (raw === '' || raw === 'stdio') {
		return { mode: 'stdio' };
	}
	if (raw === 'http' || raw === 'streamable-http' || raw === 'streamablehttp') {
		return { mode: 'streamable-http' };
	}
	return {
		mode: 'stdio',
		error: `Invalid transport "${raw}". Use "stdio" or "http".`,
	};
}

function validateConfig(
	figmaServerType: string,
	figmaApiKey: string,
	enableFigma: boolean,
	inboundTransport: ParsedInboundTransportCli,
	httpPort: number,
): void {
	// Validate figma server type
	if (!['external', 'in-house'].includes(figmaServerType)) {
		logError('❌ Invalid figma-server-type. Must be "external" or "in-house"');
		process.exit(1);
	}

	// Validate figma API key for external server
	if (figmaServerType === 'external' && !figmaApiKey && enableFigma) {
		logError('❌ FIGMA_API_KEY is required for external Figma server');
		logError('   Set it using --figma-api-key=<key>');
		process.exit(1);
	}

	if (inboundTransport === 'streamable-http') {
		if (!Number.isInteger(httpPort) || httpPort < 1 || httpPort > 65535) {
			logError('❌ Invalid --http-port: must be an integer 1–65535');
			process.exit(1);
		}
	}
}

/**
 * Parse command line arguments
 */
export function parseMCPConfig(args: string[] = process.argv.slice(2)): IMCPConfig {
	// Check for help flag
	if (args.includes('--help') || args.includes('-h')) {
		showHelp();
	}

	// Parse all types of arguments
	const namedArgs = parseNamedArgs(args);
	const flagArgs = parseFlagArgs(args);

	const transportResolution = resolveInboundTransport(namedArgs.transportRaw);
	if (transportResolution.error) {
		logError(`❌ ${transportResolution.error}`);
		process.exit(1);
	}
	const inboundTransport = transportResolution.mode;
	const isHttpServerMode = inboundTransport === 'streamable-http';

	const enableFigma = isHttpServerMode ? false : flagArgs.enableFigma;
	const enablePlaywright = isHttpServerMode ? false : flagArgs.enablePlaywright;
	if (isHttpServerMode && (flagArgs.enableFigma || flagArgs.enablePlaywright)) {
		logInfo('ℹ️ HTTP mode active: forcing Figma and Playwright integrations OFF');
	}

	const envHttpHost = (process.env.DEW_MCP_HTTP_HOST || '').trim();
	const httpHost = (namedArgs.httpHost || envHttpHost || '127.0.0.1').trim() || '127.0.0.1';

	let httpPortParsed: number = Number.NaN;
	if (namedArgs.httpPort.trim()) {
		httpPortParsed = Number.parseInt(namedArgs.httpPort, 10);
	} else if (inboundTransport === 'streamable-http') {
		const portEnv = (process.env.PORT || '').trim();
		if (portEnv) {
			httpPortParsed = Number.parseInt(portEnv, 10);
		} else {
			httpPortParsed = 3030;
		}
	}
	const httpPort = inboundTransport === 'streamable-http' ? httpPortParsed : Number.NaN;

	const httpPath = (namedArgs.httpPath || '/mcp').trim() || '/mcp';

	// Validate configuration
	validateConfig(
		namedArgs.figmaServerType,
		namedArgs.figmaApiKey,
		enableFigma,
		inboundTransport,
		httpPort,
	);

	return {
		figmaApiKey: namedArgs.figmaApiKey,
		figmaServerType: namedArgs.figmaServerType as 'external' | 'in-house',
		enableFigma,
		enablePlaywright,
		inboundTransport,
		httpHost,
		httpPort,
		httpPath,
	};
}

/**
 * Log the MCP server configuration
 */
export function logMCPConfig(config: IMCPConfig): void {
	logInfo('🔧 Dew MCP Server Configuration:');
	logInfo(
		`   Inbound transport: ${config.inboundTransport === 'streamable-http' ? 'Streamable HTTP' : 'stdio'}`,
	);
	if (config.inboundTransport === 'streamable-http') {
		logInfo(`   HTTP bind: ${config.httpHost}:${config.httpPort}${config.httpPath}`);
	}
	logInfo(`   Figma Integration: ${config.enableFigma ? '✅ Enabled' : '❌ Disabled'}`);
	logInfo(`   Playwright Integration: ${config.enablePlaywright ? '✅ Enabled' : '❌ Disabled'}`);
	if (config.enableFigma) {
		logInfo(`   Figma Server Type: ${config.figmaServerType}`);
	}
}
