/**
 * PM2 cluster: multiple Node workers on one machine, single listen port (EB `PORT`).
 * Works with Streamable HTTP stateless MCP (`sessionIdGenerator: undefined` in transport).
 *
 * Tune workers with env (EB → Configuration → Software → Environment properties):
 *   DEW_PM2_INSTANCES — `max` (default, one fork per CPU) or a fixed number e.g. `4`.
 *
 * This file is CommonJS (.cjs) so it loads regardless of package `"type": "module"`.
 */
const instances =
	process.env.DEW_PM2_INSTANCES === undefined || process.env.DEW_PM2_INSTANCES === ''
		? 'max'
		: process.env.DEW_PM2_INSTANCES;

module.exports = {
	apps: [
		{
			name: 'dew-mcp',
			script: './dist/index.js',
			instances,
			exec_mode: 'cluster',
			// EB / reverse proxy compatibility
			wait_ready: false,
			listen_timeout: 15_000,
			kill_timeout: 5000,
			autorestart: true,
			max_restarts: 10,
			min_uptime: '5s',
		},
	],
};
