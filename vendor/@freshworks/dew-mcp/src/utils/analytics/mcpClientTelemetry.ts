/**
 * MCP `initialize.params.clientInfo` is stored on the SDK server after handshake.
 */
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

export function getMcpClientTelemetryFields(
	mcpHost: McpServer | undefined,
): Record<string, string> {
	if (!mcpHost) {
		return {};
	}
	const info = mcpHost.server.getClientVersion();
	if (!info) {
		return {};
	}

	const fields: Record<string, string> = {};
	if (typeof info.name === 'string' && info.name.trim() !== '') {
		fields.mcp_client_name = info.name.trim();
	}
	if (typeof info.version === 'string' && info.version.trim() !== '') {
		fields.mcp_client_version = info.version.trim();
	}

	return fields;
}
