/**
 * PURPOSE: Path resolution utilities for knowledgebase directories
 * USAGE: Provides KNOWLEDGEBASE_DIRECTORY and COMPONENTS_KNOWLEDGEBASE_DIRECTORY constants for consistent file paths
 */
/* eslint-disable import/no-nodejs-modules */
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Detect if we're running from source or compiled code
const isRunningFromDist = __dirname.includes('dist');
const PACKAGE_ROOT = isRunningFromDist
	? join(__dirname, '..', '..', '..') // dist/src/utils -> package root (3 levels up)
	: join(__dirname, '..', '..'); // src/utils -> package root (2 levels up)

const KNOWLEDGEBASE_DIRECTORY = join(PACKAGE_ROOT, 'knowledgebase');
const COMPONENTS_KNOWLEDGEBASE_DIRECTORY = join(KNOWLEDGEBASE_DIRECTORY, 'components');

// console.error('__filename', __filename);
// console.error('__dirname', __dirname);
// console.error('KNOWLEDGEBASE_DIRECTORY', KNOWLEDGEBASE_DIRECTORY);
// console.error(
//   'COMPONENTS_KNOWLEDGEBASE_DIRECTORY',
//   COMPONENTS_KNOWLEDGEBASE_DIRECTORY
// );

export { KNOWLEDGEBASE_DIRECTORY, COMPONENTS_KNOWLEDGEBASE_DIRECTORY };
