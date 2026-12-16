// Dew MCP Documentation Site JavaScript

// MCP Tools data based on the analysis
const mcpTools = [
	{
		id: 'get_component_docs',
		name: 'Component Documentation',
		description:
			'Fetch component documentation from the Dew Design System knowledgebase. Get detailed information about props, usage examples, and best practices.',
		icon: '📚',
		status: 'available',
		category: 'Documentation',
		schema: {
			componentsList: {
				type: 'string',
				required: true,
				description: 'Comma-separated list of component names to fetch documentation for',
			},
		},
		example: {
			input: 'Button,Modal,TextInput',
			output: `## Button Component

A versatile button component with multiple variants and states.

### Props
- \`variant\`: 'primary' | 'secondary' | 'danger'
- \`size\`: 'small' | 'medium' | 'large'
- \`disabled\`: boolean
- \`loading\`: boolean

### Usage Example
\`\`\`jsx
<Button variant="primary" size="medium">
  Click me
</Button>
\`\`\``,
		},
	},
	{
		id: 'get_component_list',
		name: 'Component Discovery',
		description:
			'Discover all available components in the Dew Design System library to help make informed decisions about component reuse.',
		icon: '📋',
		status: 'available',
		category: 'Discovery',
		schema: {},
		example: {
			input: '',
			output: `Available Dew Components:

UI Components:
- Button - Interactive button with multiple variants
- Modal - Overlay dialog for focused content
- TextInput - Text input field with validation
- Select - Dropdown selection component
- Checkbox - Checkbox input with custom styling

Layout Components:
- Banner - Page-level announcements
- Breadcrumb - Navigation breadcrumb trail
- Pagination - Page navigation controls

Feedback Components:
- ToastMessage - Temporary notification messages
- InlineMessage - Inline feedback and alerts
- Spinner - Loading indicator

Total: 23 components available`,
		},
	},
	{
		id: 'create_cursor_rule_doc_gen',
		name: 'Cursor Rules Setup',
		description:
			'Generate Cursor IDE rules for enhanced AI assistance with the Dew Design System. Creates optimized configuration files.',
		icon: '⚙️',
		status: 'available',
		category: 'Development',
		schema: {
			projectRoot: {
				type: 'string',
				required: true,
				description: 'Absolute path to the project root directory',
			},
		},
		example: {
			input: '/Users/developer/my-project',
			output: `✅ Cursor rules generated successfully!

Created files:
- .cursor/rules/component-documentation.mdc
- .cursor/rules/dew-ui-builder.mdc

Configuration includes:
- Dew component usage patterns
- CSS import paths
- Best practices and guidelines
- Component prop documentation

Restart Cursor to apply the new rules.`,
		},
	},
];

// Integration tools
const integrationTools = [
	{
		id: 'figma_integration',
		name: 'Figma Integration',
		description:
			'Connect Figma design files to component implementation for seamless design-to-code workflows.',
		icon: '🎨',
		status: 'integrated',
		category: 'Design',
		features: [
			'Design token synchronization',
			'Component variant mapping',
			'Asset extraction',
			'Design system validation',
		],
	},
	{
		id: 'playwright_automation',
		name: 'Playwright Automation',
		description:
			'Browser automation for testing, validation, and comprehensive component workflows.',
		icon: '🎭',
		status: 'integrated',
		category: 'Testing',
		features: [
			'Component testing',
			'Visual regression testing',
			'Accessibility validation',
			'Performance monitoring',
		],
	},
	{
		id: 'analytics_tracking',
		name: 'Analytics Tracking',
		description:
			'Optional Haystack (/freshreports/analytics - DEFAULT) usage metrics for tools and startup.',
		icon: '📊',
		status: 'optional',
		category: 'Analytics',
		features: [
			'Tool usage tracking',
			'Performance metrics',
			'Error monitoring',
			'Usage patterns analysis',
		],
	},
];

// API Configuration options
const apiConfig = {
	createMCPServer: {
		description: 'Main factory function to create and configure the MCP server',
		parameters: [
			{
				name: 'name',
				type: 'string',
				required: true,
				description: 'Server name displayed in MCP client',
			},
			{
				name: 'version',
				type: 'string',
				required: true,
				description: 'Server version',
			},
			{
				name: 'packageName',
				type: 'string',
				required: true,
				description: 'NPM package name (required for smart defaults)',
			},
			{
				name: 'libraryDisplayName',
				type: 'string',
				required: false,
				description: 'Display name for library (inferred from packageName if not provided)',
			},
			{
				name: 'enableFigma',
				type: 'boolean',
				required: false,
				description: 'Whether to enable Figma integration (default: true)',
			},
			{
				name: 'enablePlaywright',
				type: 'boolean',
				required: false,
				description: 'Whether to enable Playwright integration (default: true)',
			},
			{
				name: 'figmaApiKey',
				type: 'string',
				required: false,
				description: 'Figma API key for accessing Figma files (required for external server)',
			},
			{
				name: 'analytics',
				type: 'IAnalyticsConfig',
				required: false,
				description: 'Analytics configuration for usage tracking (optional)',
			},
			{
				name: 'tools',
				type: 'IToolConfig[]',
				required: false,
				description: 'Array of tools (creates defaults based on packageName if not provided)',
			},
		],
	},
};

// Usage examples
const usageExamples = [
	{
		title: 'Basic Setup',
		description: 'Minimal configuration with smart defaults',
		category: 'Getting Started',
		code: `import { createMCPServer } from '@freshworks/dew-mcp-server';

const config = {
  name: 'My Component Library MCP',
  version: '1.0.0',
  packageName: '@myorg/ui-components',
  analytics: {
    enabled: false,
  },
};

await createMCPServer(config);`,
	},
	{
		title: 'Advanced Configuration',
		description: 'Custom tools and full integration setup',
		category: 'Advanced',
		code: `import { createMCPServer } from '@freshworks/dew-mcp-server';
import { z } from 'zod';

const config = {
  name: 'Advanced UI Library MCP',
  version: '1.0.0',
  packageName: '@myorg/custom-ui',
  figmaApiKey: 'your-figma-api-key',
  enableFigma: true,
  enablePlaywright: true,
  analytics: {
    enabled: true,
    authToken: process.env.DEW_MCP_ANALYTICS_AUTH_TOKEN,
    baseUrl: 'https://rum.stage.haystack.es/freshreports/analytics',
  },
  tools: [
    {
      id: 'get_component_docs',
      name: 'get_custom_ui_docs',
      options: {
        knowledgebasePath: '/path/to/custom-docs',
      },
    },
    {
      id: 'search_components',
      name: 'search_components',
      description: 'Search component library',
      schema: {
        query: z.string().describe('Search query'),
        category: z.enum(['basic', 'advanced']).optional(),
      },
      callback: async ({ query, category }) => {
        return {
          content: [{
            type: 'text',
            text: \`Found results for "\${query}"\`,
          }],
        };
      },
    },
  ],
};

await createMCPServer(config);`,
	},
	{
		title: 'Cursor IDE Integration',
		description: 'Complete Cursor IDE MCP configuration',
		category: 'IDE Setup',
		code: `// Add to Cursor Settings > Features > Model Context Protocol
{
  "mcpServers": {
    "dew-mcp-server": {
      "command": "npx",
      "args": [
        "-y",
        "@freshworks/dew-mcp-server",
        "--figma-api-key=your-figma-key"
      ]
    }
  }
}

// For in-house Figma server
{
  "mcpServers": {
    "dew-mcp-server": {
      "command": "npx",
      "args": [
        "-y",
        "@freshworks/dew-mcp-server",
        "--figma-server-type=in-house"
      ]
    }
  }
}`,
	},
	{
		title: 'Component Documentation Query',
		description: 'How AI agents query component information',
		category: 'AI Usage',
		code: `// AI Agent Query Example
"I need to create a form with a submit button and text input.
Can you show me the available components and their props?"

// MCP Server Response:
// 1. Calls get_component_list to discover available components
// 2. Calls get_component_docs for "Button,TextInput"
// 3. Returns comprehensive documentation with examples

// Generated Code:
import { Button, TextInput } from '@freshworks/dew-components';

function ContactForm() {
  return (
    &lt;form className="space-y-4"&gt;
      &lt;TextInput
        label="Email"
        type="email"
        required
        placeholder="Enter your email"
      /&gt;
      &lt;Button
        variant="primary"
        type="submit"
        size="medium"
      &gt;
        Submit
      &lt;/Button&gt;
    &lt;/form&gt;
  );
}`,
	},
];

// Initialize
document.addEventListener('DOMContentLoaded', function () {
	console.log('Dew MCP documentation initialized');
	initializeEventListeners();
	generateMCPTools();
	generateAPIReference();
	generateUsageExamples();
	initializeScrollAnimation();
	initializeNavigation();

	// Keyboard shortcuts
	console.log('💡 Keyboard shortcuts:');
	console.log('   Cmd/Ctrl + K: Search (coming soon)');
	console.log('   Click any code block to copy');
});

function initializeEventListeners() {
	// Event listeners initialization
}

function initializeScrollAnimation() {
	const observerOptions = {
		threshold: 0.1,
		rootMargin: '0px 0px -50px 0px',
	};

	const observer = new IntersectionObserver((entries) => {
		entries.forEach((entry) => {
			if (entry.isIntersecting) {
				entry.target.style.animationDelay = '0.1s';
				entry.target.classList.add('section-fade-in');
			}
		});
	}, observerOptions);

	// Observe all major sections
	document.querySelectorAll('section').forEach((section) => {
		observer.observe(section);
	});
}

function initializeNavigation() {
	// Smooth scrolling for navigation links
	document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
		anchor.addEventListener('click', function (e) {
			e.preventDefault();
			const target = document.querySelector(this.getAttribute('href'));
			if (target) {
				target.scrollIntoView({
					behavior: 'smooth',
					block: 'start',
				});
			}
		});
	});

	// Active navigation highlighting
	window.addEventListener('scroll', updateActiveNavigation);
}

function updateActiveNavigation() {
	const sections = document.querySelectorAll('section[id]');
	const navLinks = document.querySelectorAll('nav a[href^="#"]');

	let current = '';
	sections.forEach((section) => {
		const sectionTop = section.offsetTop - 100;
		if (window.scrollY >= sectionTop) {
			current = section.getAttribute('id');
		}
	});

	navLinks.forEach((link) => {
		link.classList.remove('text-mcp-600');
		link.classList.add('text-gray-600');
		if (link.getAttribute('href') === `#${current}`) {
			link.classList.remove('text-gray-600');
			link.classList.add('text-mcp-600');
		}
	});
}

function generateMCPTools() {
	const container = document.getElementById('mcpTools');
	if (!container) return;

	container.innerHTML = '';

	// Generate core MCP tools
	const coreToolsSection = document.createElement('div');
	coreToolsSection.innerHTML = `
    <h3 class="mb-6 text-2xl font-bold text-gray-900">Core MCP Tools</h3>
    <div class="grid gap-6 md:grid-cols-2 lg:grid-cols-3" id="coreTools"></div>
  `;
	container.appendChild(coreToolsSection);

	const coreToolsGrid = document.getElementById('coreTools');
	mcpTools.forEach((tool) => {
		const toolCard = createToolCard(tool);
		coreToolsGrid.appendChild(toolCard);
	});

	// Generate integration tools
	const integrationSection = document.createElement('div');
	integrationSection.className = 'mt-12';
	integrationSection.innerHTML = `
    <h3 class="mb-6 text-2xl font-bold text-gray-900">Integrated Tools</h3>
    <div class="grid gap-6 md:grid-cols-2 lg:grid-cols-3" id="integrationTools"></div>
  `;
	container.appendChild(integrationSection);

	const integrationGrid = document.getElementById('integrationTools');
	integrationTools.forEach((tool) => {
		const toolCard = createIntegrationCard(tool);
		integrationGrid.appendChild(toolCard);
	});
}

function createToolCard(tool) {
	const card = document.createElement('div');
	card.className = 'p-6 bg-white rounded-2xl border shadow-lg tool-card hover:border-mcp-200';

	const statusBadge = getStatusBadge(tool.status);
	const schemaCount = Object.keys(tool.schema).length;

	card.innerHTML = `
    <div class="mcp-tool-icon">
      <span>${tool.icon}</span>
    </div>
    <div class="flex justify-between items-start mb-3">
      <h4 class="text-lg font-bold text-gray-900">${tool.name}</h4>
      ${statusBadge}
    </div>
    <p class="mb-4 text-gray-600">${tool.description}</p>
    <div class="space-y-2 text-sm">
      <div class="flex justify-between">
        <span class="text-gray-500">Category:</span>
        <span class="font-medium text-gray-700">${tool.category}</span>
      </div>
      <div class="flex justify-between">
        <span class="text-gray-500">Parameters:</span>
        <span class="font-medium text-gray-700">${schemaCount} required</span>
      </div>
    </div>
    <div class="p-3 mt-4 bg-gray-50 rounded-lg">
      <div class="mb-1 text-xs font-semibold text-gray-600">Example Usage:</div>
      <div class="font-mono text-xs text-gray-700">${tool.example.input || 'No input required'}</div>
    </div>
  `;

	return card;
}

function createIntegrationCard(tool) {
	const card = document.createElement('div');
	card.className = 'p-6 bg-white rounded-2xl border shadow-lg tool-card hover:border-mcp-200';

	const statusBadge = getStatusBadge(tool.status);

	card.innerHTML = `
    <div class="mcp-tool-icon">
      <span>${tool.icon}</span>
    </div>
    <div class="flex justify-between items-start mb-3">
      <h4 class="text-lg font-bold text-gray-900">${tool.name}</h4>
      ${statusBadge}
    </div>
    <p class="mb-4 text-gray-600">${tool.description}</p>
    <div class="space-y-2">
      <h5 class="font-semibold text-gray-700">Features:</h5>
      <ul class="space-y-1">
        ${tool.features
					.map(
						(feature) =>
							`<li class="flex items-center text-sm text-gray-600">
            <span class="mr-2 w-1.5 h-1.5 rounded-full bg-mcp-500"></span>
            ${feature}
          </li>`,
					)
					.join('')}
      </ul>
    </div>
  `;

	return card;
}

function getStatusBadge(status) {
	const badges = {
		available: '<span class="mcp-status-badge mcp-status-available">Available</span>',
		integrated: '<span class="mcp-status-badge mcp-status-integrated">Integrated</span>',
		optional: '<span class="mcp-status-badge mcp-status-optional">Optional</span>',
	};
	return badges[status] || '';
}

function generateAPIReference() {
	const container = document.getElementById('apiReference');
	if (!container) return;

	container.innerHTML = '';

	Object.entries(apiConfig).forEach(([functionName, config]) => {
		const apiSection = document.createElement('div');
		apiSection.className = 'p-8 bg-white rounded-2xl shadow-lg';

		apiSection.innerHTML = `
      <h3 class="mb-4 text-2xl font-bold text-gray-900">${functionName}()</h3>
      <p class="mb-6 text-gray-600">${config.description}</p>

      <h4 class="mb-4 text-lg font-semibold text-gray-900">Parameters</h4>
      <div class="space-y-3">
        ${config.parameters
					.map(
						(param) => `
          <div class="api-parameter">
            <div class="flex items-center mb-2">
              <span class="api-parameter-name">${param.name}</span>
              <span class="api-parameter-type">${param.type}</span>
              ${
								param.required
									? '<span class="api-parameter-required">Required</span>'
									: '<span class="api-parameter-optional">Optional</span>'
							}
            </div>
            <p class="text-sm text-gray-600">${param.description}</p>
          </div>
        `,
					)
					.join('')}
      </div>
    `;

		container.appendChild(apiSection);
	});
}

function generateUsageExamples() {
	const container = document.getElementById('usageExamples');
	if (!container) return;

	container.innerHTML = '';

	usageExamples.forEach((example) => {
		const exampleCard = document.createElement('div');
		exampleCard.className = 'p-6 bg-white rounded-2xl shadow-lg';

		exampleCard.innerHTML = `
      <div class="mb-4">
        <div class="flex justify-between items-center mb-2">
          <h4 class="text-lg font-bold text-gray-900">${example.title}</h4>
          <span class="px-3 py-1 text-xs font-semibold rounded-full text-mcp-600 bg-mcp-50">${example.category}</span>
        </div>
        <p class="text-gray-600">${example.description}</p>
      </div>
      <div class="relative">
        <pre class="overflow-x-auto p-4 font-mono text-sm text-gray-300 bg-gray-900 rounded-lg"><code class="language-javascript">${example.code}</code></pre>
        <button
          onclick="copyToClipboard(this.previousElementSibling.querySelector('code'))"
          class="absolute top-2 right-2 px-3 py-1 text-xs text-white bg-gray-700 rounded transition-colors hover:bg-gray-600"
        >
          Copy
        </button>
      </div>
    `;

		container.appendChild(exampleCard);
	});
}

// Demo functions removed - replaced with static example usage display

function copyToClipboard(element) {
	const text = element.textContent || element.innerText;

	navigator.clipboard
		.writeText(text)
		.then(() => {
			showToast('Copied to clipboard!');
		})
		.catch((err) => {
			console.error('Failed to copy: ', err);
			fallbackCopyTextToClipboard(text);
		});
}

function fallbackCopyTextToClipboard(text) {
	const textArea = document.createElement('textarea');
	textArea.value = text;
	textArea.style.position = 'fixed';
	textArea.style.left = '-999999px';
	textArea.style.top = '-999999px';
	document.body.appendChild(textArea);
	textArea.focus();
	textArea.select();

	try {
		const successful = document.execCommand('copy');
		if (successful) {
			showToast('Copied to clipboard!');
		} else {
			showError('Failed to copy');
		}
	} catch (error) {
		console.error('Failed to copy text:', error);
		showError('Failed to copy');
	}

	document.body.removeChild(textArea);
}

function showToast(message, type = 'success') {
	// Remove existing toasts
	const existingToasts = document.querySelectorAll('.toast');
	existingToasts.forEach((toast) => toast.remove());

	const toast = document.createElement('div');
	toast.className = `fixed right-4 top-20 z-50 px-6 py-3 font-medium text-white rounded-lg transition-all duration-300 transform translate-x-full toast`;

	if (type === 'success') {
		toast.classList.add('bg-green-500');
	} else if (type === 'error') {
		toast.classList.add('bg-red-500');
	}

	toast.textContent = message;
	document.body.appendChild(toast);

	// Animate in
	setTimeout(() => {
		toast.classList.remove('translate-x-full');
	}, 100);

	// Animate out and remove
	setTimeout(() => {
		toast.classList.add('translate-x-full');
		setTimeout(() => {
			toast.remove();
		}, 300);
	}, 3000);
}

function showError(message) {
	showToast(message, 'error');
}

// Theme toggle functionality
const themeToggle = document.getElementById('theme-toggle');
if (themeToggle) {
	themeToggle.addEventListener('click', function () {
		showToast('Theme switching coming soon!');
	});
}

// Keyboard shortcuts
document.addEventListener('keydown', function (e) {
	// Ctrl/Cmd + K to focus search (if implemented)
	if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
		e.preventDefault();
		showToast('Search functionality coming soon!');
	}
});

// Keyboard shortcuts are now handled in the main DOMContentLoaded event

// Export functions for potential external use
window.DewMCP = {
	mcpTools,
	integrationTools,
	apiConfig,
	usageExamples,
	copyToClipboard,
	showToast,
};
