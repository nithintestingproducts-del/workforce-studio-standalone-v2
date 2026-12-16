/**
 * PURPOSE: Custom logger for MCP server that writes to stderr to avoid interfering with JSON-RPC communication
 * USAGE: Provides logInfo, logDebug, logWarn, logError functions for consistent logging across the MCP server
 */

/**
 * Log informational messages to stderr (to avoid interfering with MCP's JSON-RPC on stdout)
 */
export const logInfo = (...args: unknown[]): void => {
	process.stderr.write(`[INFO] ${args.join(' ')}\n`);
};

/**
 * Log debug messages to stderr
 */
export const logDebug = (...args: unknown[]): void => {
	process.stderr.write(`[DEBUG] ${args.join(' ')}\n`);
};

/**
 * Log warning messages to stderr
 */
export const logWarn = (...args: unknown[]): void => {
	process.stderr.write(`[WARN] ${args.join(' ')}\n`);
};

/**
 * Log error messages to stderr (preserving the original console.error behavior)
 */
export const logError = (...args: unknown[]): void => {
	console.error(...args);
};
