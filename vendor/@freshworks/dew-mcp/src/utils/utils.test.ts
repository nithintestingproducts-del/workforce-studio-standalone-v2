/* eslint-disable import/no-nodejs-modules */
import { describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import { getDocsList } from './utils.js';

describe('getDocsList', () => {
	it('includes normal doc filenames and excludes index.md, README.md, and non-md files', () => {
		const dir = mkdtempSync(join(tmpdir(), 'dew-mcp-kb-'));
		const comp = join(dir, 'components');
		try {
			mkdirSync(comp, { recursive: true });
			writeFileSync(join(comp, 'Modal.md'), '# m', 'utf8');
			writeFileSync(join(comp, 'index.md'), '# i', 'utf8');
			writeFileSync(join(comp, 'README.md'), '# r', 'utf8');
			writeFileSync(join(comp, 'my-index.md'), '# x', 'utf8');
			writeFileSync(join(comp, 'notes.txt'), 'x', 'utf8');

			const list = getDocsList({ documentationType: 'components', knowledgebasePath: dir }).sort();
			expect(list).toEqual(['Modal', 'my-index']);
		} finally {
			rmSync(dir, { recursive: true });
		}
	});
});
