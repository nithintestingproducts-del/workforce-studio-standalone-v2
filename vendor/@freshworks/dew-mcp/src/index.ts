// Main factory function - the primary API consumers should use
export { createMCPServer } from './createMCPServer.js';
export { parseMCPConfig, logMCPConfig } from './utils/argumentParser.js';

// Essential type definitions for consumers
export type {
	IMcpServerConfig,
	IToolConfig,
	IComponentDocsOptions,
	ICursorRulesOptions,
} from './types/index.js';
