/**
 * Inbound MCP transport: Model Context Protocol Streamable HTTP (single path, e.g. POST/GET /mcp).
 * Uses @modelcontextprotocol/sdk StreamableHTTPServerTransport (SSE-backed streaming per spec).
 */
// eslint-disable-next-line import/no-nodejs-modules
import { createServer } from 'node:http';

import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import express from 'express';

import type { IMcpServerConfig } from '../types/index.js';
import { logError, logInfo } from './logger.js';

function normalizeMcpPath(raw: string): string {
	const trimmed = raw.trim();
	if (!trimmed || trimmed === '/') {
		return '/mcp';
	}
	const withSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
	return withSlash.replace(/\/+$/, '') || '/';
}

/**
 * Listen for Streamable HTTP MCP on `streamableHttp` settings.
 *
 * This server intentionally runs in stateless mode (`sessionIdGenerator: undefined`) so
 * multiple clients can call the same endpoint concurrently without per-session pinning.
 */
export async function startMcpStreamableHttpServer(
	server: McpServer,
	config: IMcpServerConfig,
): Promise<void> {
	const sh = config.streamableHttp;
	if (!sh?.port || sh.port < 1 || sh.port > 65535) {
		throw new Error(
			'streamableHttp.port is required (1–65535) when inboundTransport is "streamable-http"',
		);
	}

	const host = sh.host ?? '127.0.0.1';
	const mcpPath = normalizeMcpPath(sh.path ?? '/mcp');

	const transport = new StreamableHTTPServerTransport({
		// Stateless mode: disable MCP session id enforcement.
		sessionIdGenerator: undefined,
	});

	try {
		await server.connect(transport);
	} catch (error: unknown) {
		logError(`${config.name} MCP connect (Streamable HTTP) failed:`, error);
		process.exit(1);
	}

	const app = express();
	app.disable('x-powered-by');
	app.use(express.json({ limit: '4mb' }));

	app.get('/health', (_req, res) => {
		res.status(200).json({
			ok: true,
			service: config.name,
			mcp: 'streamable-http',
			path: mcpPath,
		});
	});

	app.all(mcpPath, async (req, res) => {
		try {
			await transport.handleRequest(req, res, req.body);
		} catch (error: unknown) {
			logError(`${config.name} Streamable HTTP handler error:`, error);
			if (!res.headersSent) {
				res.status(500).end();
			}
		}
	});

	const httpServer = createServer(app);

	await new Promise<void>((resolve, reject) => {
		httpServer.once('error', reject);
		httpServer.listen(sh.port, host, () => {
			httpServer.off('error', reject);
			resolve();
		});
	});

	logInfo(
		`📐 ${config.name} MCP (Streamable HTTP, stateless) at http://${host}:${sh.port}${mcpPath} — GET/POST/DELETE; health http://${host}:${sh.port}/health`,
	);

	const shutdown = async (signal: string) => {
		logInfo(`⚙️ ${signal} received, closing Streamable HTTP MCP…`);
		httpServer.close();
		try {
			await server.close();
		} catch {
			// ignore
		}
		process.exit(0);
	};

	process.once('SIGINT', () => void shutdown('SIGINT'));
	process.once('SIGTERM', () => void shutdown('SIGTERM'));
}
