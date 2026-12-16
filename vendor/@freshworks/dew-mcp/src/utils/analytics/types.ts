/**
 * Analytics Types
 */

export interface IAnalyticsService {
	isEnabled(): boolean;
	/** Fire-and-forget; never waits on network. */
	track(event: string, properties?: Record<string, unknown>): void;
	trackToolCall(toolName: string, properties?: Record<string, unknown>): void;
	trackServerStartup(metrics: Record<string, unknown>): void;
	trackExternalServerConnection(serverName: string, success: boolean, duration?: number): void;
	trackComponentDocsNotAvailable(
		invalidComponents: string[],
		requestedComponents: string[],
		extraFields?: Record<string, unknown>,
	): void;
}

export interface IAnalyticsConfig {
	enabled: boolean;
	/** Full Haystack ingest URL (…/freshreports/analytics). Default in CLI from env / staging fallback. */
	baseUrl?: string;
	/** x-auth-token header */
	authToken?: string;
	/** Sent on every Haystack hit as field `mcp_version` */
	mcpVersion?: string;
}

export type AnalyticsTracker = (
	event: string,
	properties: Record<string, unknown>,
) => Promise<void>;
