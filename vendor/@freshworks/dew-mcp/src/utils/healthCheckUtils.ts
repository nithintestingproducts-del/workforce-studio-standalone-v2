/**
 * PURPOSE: Health check utilities for external servers
 * USAGE: Provides comprehensive health checking for MCP servers and other external services
 */

// eslint-disable-next-line import/no-nodejs-modules
import { createConnection } from 'net';
import { logInfo, logError } from './logger.js';

/**
 * Check if a port is being used by a listening service
 */
async function checkPortAvailability(port: number): Promise<boolean> {
	return new Promise((resolve) => {
		const socket = createConnection(port, 'localhost');

		socket.setTimeout(2000);

		socket.on('connect', () => {
			socket.destroy();
			resolve(true);
		});

		socket.on('timeout', () => {
			socket.destroy();
			resolve(false);
		});

		socket.on('error', () => {
			resolve(false);
		});
	});
}

/**
 * Simple health check for any service on a given port
 */
async function simpleHealthCheck(port: number, serverName: string): Promise<boolean> {
	try {
		const isAvailable = await checkPortAvailability(port);
		if (isAvailable) {
			logInfo(`✅ ${serverName} is available on port ${port}`);
			return true;
		} else {
			logInfo(`⏳ ${serverName} not yet available on port ${port}`);
			return false;
		}
	} catch (error) {
		logError(`❌ Error checking ${serverName} health:`, error);
		return false;
	}
}

/**
 * Wait for a server to be ready with comprehensive health checks
 */
export async function waitForServerReady(
	port: number,
	serverName: string,
	maxWaitTime = 30000,
	pollInterval = 1000,
): Promise<boolean> {
	const startTime = Date.now();

	logInfo(`⏳ Waiting for ${serverName} server to be ready on port ${port}...`);

	while (Date.now() - startTime < maxWaitTime) {
		const isReady = await simpleHealthCheck(port, serverName);

		if (isReady) {
			logInfo(`✅ ${serverName} server is ready on port ${port}`);
			return true;
		}

		// Wait before next check
		await new Promise((resolve) => setTimeout(resolve, pollInterval));
	}

	logError(
		`⏰ Timeout waiting for ${serverName} server to start on port ${port} after ${maxWaitTime}ms`,
	);
	return false;
}
