/**
 * Haystack RUM ingest (Freshreports-style /analytics endpoint).
 */
import fetch from 'node-fetch';
import { logError } from '../logger.js';
import type { IAnalyticsConfig, AnalyticsTracker } from './types.js';

/** Haystack rollup (`e_rn`); fixed for Dew MCP ingest. */
const HAYSTACK_ROLLOUT_NAME = 'dew_mcp';

const DEFAULT_INGEST_URL = 'https://rum.stage.haystack.es/freshreports/analytics';

function haystackDimensionKey(rawKey: string): string {
	return rawKey === 'requestedBy' ? 'requested_by' : rawKey;
}

function scalarToHaystackString(value: unknown): string | undefined {
	if (value === undefined || value === null) {
		return undefined;
	}
	if (typeof value === 'string') {
		return value;
	}
	if (typeof value === 'number' && Number.isFinite(value)) {
		return String(value);
	}
	if (typeof value === 'boolean') {
		return value ? 'true' : 'false';
	}
	return undefined;
}

function valueToHaystackString(_key: string, value: unknown): string | undefined {
	const scalar = scalarToHaystackString(value);
	if (scalar !== undefined) {
		return scalar;
	}
	if (Array.isArray(value)) {
		return value.map(String).join(',');
	}
	if (typeof value === 'object') {
		try {
			return JSON.stringify(value);
		} catch {
			return '[unserializable]';
		}
	}
	if (typeof value === 'bigint') {
		return String(value);
	}
	if (typeof value === 'symbol') {
		return value.toString();
	}
	if (typeof value === 'function') {
		return '[function]';
	}
	return '';
}

function toHaystackStringRecord(input: Record<string, unknown>): Record<string, string> {
	const out: Record<string, string> = {};
	for (const [rawKey, value] of Object.entries(input)) {
		const serialized = valueToHaystackString(rawKey, value);
		if (serialized === undefined) {
			continue;
		}
		out[haystackDimensionKey(rawKey)] = serialized;
	}
	return out;
}

/**
 * Map internal prefixed event (e.g. dew_mcp_tool_called) to Haystack e_an (DEW_MCP_TOOL_CALLED).
 */
function toHaystackEventName(prefixedEvent: string): string {
	return prefixedEvent.toUpperCase();
}

export async function createHaystackTracker(config: IAnalyticsConfig): Promise<AnalyticsTracker> {
	const url = config.baseUrl?.trim() || DEFAULT_INGEST_URL;
	const token = config.authToken?.trim();
	if (!token) {
		throw new Error('Haystack analytics requires authToken (x-auth-token)');
	}

	return async (prefixedEvent: string, properties: Record<string, unknown>) => {
		const t = Date.now();
		const { duration_ms: durationMs, ...restProps } = properties;
		const d =
			typeof durationMs === 'number' && Number.isFinite(durationMs) && durationMs >= 0
				? durationMs
				: 0;

		const stringProps = toHaystackStringRecord({
			...restProps,
			...(config.mcpVersion ? { mcp_version: config.mcpVersion } : {}),
		});

		const body: {
			events: Array<
				Record<string, unknown> & {
					e_an: string;
					e_rn: string;
					t: number;
					d: number;
				}
			>;
		} = {
			events: [
				{
					d,
					e_an: toHaystackEventName(prefixedEvent),
					e_rn: HAYSTACK_ROLLOUT_NAME,
					t,
					...stringProps,
				},
			],
		};

		void sendHaystackPayload(url, token, body).catch((error: unknown) => {
			logError('Haystack analytics request failed:', error);
		});
	};
}

async function sendHaystackPayload(
	url: string,
	token: string,
	body: { events: Record<string, unknown>[] },
): Promise<void> {
	const response = await fetch(url, {
		method: 'POST',
		headers: {
			accept: '*/*',
			'content-type': 'application/json',
			'x-auth-token': token,
		},
		body: JSON.stringify(body),
	});

	if (!response.ok && response.status !== 204) {
		const text = await response.text().catch(() => '');
		throw new Error(
			`Haystack ingest HTTP ${response.status} ${response.statusText} ${text}`.trim(),
		);
	}
}
