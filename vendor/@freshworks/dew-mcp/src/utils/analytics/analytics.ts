/**
 * Analytics: Haystack RUM ingest (/freshreports/analytics).
 */

import { logError, logInfo, logWarn } from '../logger.js';
import { createHaystackTracker } from './haystack-analytics.js';
import type { IAnalyticsService, IAnalyticsConfig, AnalyticsTracker } from './types.js';
import { deriveUserId } from '../utils.js';

export type { IAnalyticsService, IAnalyticsConfig, AnalyticsTracker };

/**
 * Create Haystack-backed analytics service when enabled.
 */
export async function createAnalyticsService(
	config: IAnalyticsConfig,
): Promise<IAnalyticsService | undefined> {
	if (!config.enabled) {
		return undefined;
	}

	const authToken = config.authToken?.trim();
	if (!authToken) {
		logWarn(
			'[dew-mcp] Analytics requested but Haystack auth token is missing; telemetry disabled.',
		);
		return undefined;
	}

	const tracker = await createHaystackTracker({ ...config, authToken });
	return new AnalyticsService(true, tracker);
}

/**
 * Prefix for internal event names (`dew_mcp_tool_called` → Haystack `DEW_MCP_TOOL_CALLED`).
 */
const ANALYTICS_EVENT_PREFIX = 'dew_mcp';

/**
 * Analytics facade; sends events via the injected tracker (Haystack).
 */
class AnalyticsService implements IAnalyticsService {
	private enabled: boolean;
	private tracker: AnalyticsTracker;

	constructor(enabled: boolean, tracker: AnalyticsTracker) {
		this.enabled = enabled;
		this.tracker = tracker;
	}

	isEnabled(): boolean {
		return this.enabled;
	}

	track(event: string, properties: Record<string, unknown> = {}): void {
		if (!this.isEnabled()) {
			return;
		}

		const prefixedEvent = `${ANALYTICS_EVENT_PREFIX}_${event}`;
		const payload = {
			...properties,
			timestamp: new Date().toISOString(),
			requestedBy: deriveUserId(),
		};

		logInfo('track', prefixedEvent);
		Object.keys(properties).forEach((key) => {
			logInfo(`${key}: ${properties[key]}`);
		});

		void this.tracker(prefixedEvent, payload).catch((error: unknown) =>
			logError('Analytics tracking failed:', error),
		);
	}

	trackToolCall(toolName: string, properties: Record<string, unknown> = {}): void {
		this.track('tool_called', {
			tool_name: toolName,
			...properties,
		});
	}

	trackServerStartup(metrics: Record<string, unknown>): void {
		this.track('server_startup', {
			...metrics,
			startup_timestamp: new Date().toISOString(),
		});
	}

	trackExternalServerConnection(serverName: string, success: boolean, duration?: number): void {
		this.track('external_server_connection', {
			server_name: serverName,
			success,
			duration_ms: duration,
		});
	}

	trackComponentDocsNotAvailable(
		invalidComponents: string[],
		requestedComponents: string[],
		extraFields?: Record<string, unknown>,
	): void {
		this.track('component_docs_not_available', {
			invalid_components: invalidComponents,
			requested_components: requestedComponents,
			...(extraFields ?? {}),
		});
	}
}
