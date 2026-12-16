/**
 * PURPOSE: Documentation text generation from knowledgebase files
 * USAGE: Provides getDocsResponseText function to read and format component documentation from markdown files
 */
/* eslint-disable import/no-nodejs-modules */
import { readFileSync } from 'fs';
import { resolve } from 'path';
import type { IDocsResponseConfig } from '../types/index.js';

/**
 * Function to get documentation response text from any knowledgebase
 */
const getDocsResponseText = (
	{ docsList, documentationType, knowledgebasePath }: IDocsResponseConfig,
	libraryName: string,
): string => {
	// Parse the comma-separated string into an array of component names
	const docNames = docsList.split(',').map((name: string) => name.trim());

	// Short consumer-facing header (avoid internal jargon; use plain "documentation" language)
	const docKind =
		documentationType === 'general'
			? 'General'
			: documentationType === 'components'
				? 'Component'
				: String(documentationType);
	let responseText = `## ${libraryName} — ${docKind} documentation\n\n**Requested:** ${docsList}\n\n`;

	// Process each component
	for (const docName of docNames) {
		responseText += `# ${docName}\n`;

		try {
			const filePath = resolve(knowledgebasePath, documentationType, `${docName}.md`);
			const content = readFileSync(filePath, 'utf8');
			responseText += `${content}\n\n`;
		} catch (error: unknown) {
			console.error(error);
			responseText += `⚠️ Error: Could not read documentation for ${docName} in ${documentationType}. The documentation may not exist or there may be an issue with the file.\n\n`;
		}
	}

	return responseText;
};

export { getDocsResponseText };
