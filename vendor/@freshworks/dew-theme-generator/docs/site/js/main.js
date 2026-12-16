// Get the functions from the global TailwindPaletteGenerator object
const { generatePalette } = window.TailwindPaletteGenerator || {};

// DOM elements
const colorPicker = document.getElementById('colorPicker');
const colorInput = document.getElementById('colorInput');
const generateBtn = document.getElementById('generateBtn');
const paletteContainer = document.getElementById('paletteContainer');
const tailwindConfig = document.getElementById('tailwindConfig');
const cssVariables = document.getElementById('cssVariables');

// Current palette data
let currentPalette = {};

// Initialize
document.addEventListener('DOMContentLoaded', function () {
	initializeEventListeners();
	generateInitialPalette();
	initializeScrollAnimation();
	initializeNavigation();
});

function initializeEventListeners() {
	// Color picker and input synchronization
	colorPicker.addEventListener('change', function (e) {
		colorInput.value = e.target.value;
		generatePaletteFromInput();
	});

	colorInput.addEventListener('input', function (e) {
		const value = e.target.value;
		if (isValidHexColor(value)) {
			colorPicker.value = value;
			generatePaletteFromInput();
		}
	});

	// Generate button
	generateBtn.addEventListener('click', generatePaletteFromInput);

	// Enter key support
	colorInput.addEventListener('keypress', function (e) {
		if (e.key === 'Enter') {
			generatePaletteFromInput();
		}
	});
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
		link.classList.remove('text-blue-600');
		link.classList.add('text-gray-600');
		if (link.getAttribute('href') === `#${current}`) {
			link.classList.remove('text-gray-600');
			link.classList.add('text-blue-600');
		}
	});
}

function isValidHexColor(color) {
	return /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(color);
}

function generateInitialPalette() {
	generatePaletteFromColor('#3b82f6');
}

function generatePaletteFromInput() {
	const color = colorInput.value;
	if (!isValidHexColor(color)) {
		showError('Please enter a valid hex color (e.g., #3b82f6)');
		return;
	}
	generatePaletteFromColor(color);
}

function generatePaletteFromColor(color) {
	try {
		if (!generatePalette) {
			showError('Theme generator library not loaded');
			return;
		}

		currentPalette = generatePalette(color);
		renderPalette(currentPalette);
		updateExportCode(color, currentPalette);

		// Update the color input to match the actual color used
		colorInput.value = color;
		colorPicker.value = color;
	} catch (error) {
		showError(`Error generating palette: ${error.message}`);
	}
}

function renderPalette(palette) {
	paletteContainer.innerHTML = '';

	Object.entries(palette).forEach(([shade, color]) => {
		const swatch = createColorSwatch(shade, color);
		paletteContainer.appendChild(swatch);
	});
}

function createColorSwatch(shade, color) {
	const swatch = document.createElement('div');
	swatch.className =
		'color-swatch relative group bg-white rounded-xl shadow-lg overflow-hidden cursor-pointer border border-gray-200';

	swatch.innerHTML = `
        <div class="h-24 relative" style="background-color: ${color};">
            <button class="copy-button absolute top-2 right-2 p-1 bg-black/20 text-white rounded opacity-0 group-hover:opacity-100 transition-opacity"
                    onclick="copyToClipboard('${color}')" title="Copy ${color}">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"></path>
                </svg>
            </button>
        </div>
        <div class="p-3 text-center">
            <div class="font-bold text-gray-900 text-lg mb-1">${shade}</div>
            <div class="font-mono text-sm text-gray-600">${color.toUpperCase()}</div>
        </div>
    `;

	// Add click to copy functionality
	swatch.addEventListener('click', () => copyToClipboard(color));

	return swatch;
}

function updateExportCode(baseColor, palette) {
	// Generate Tailwind config
	const tailwindConfigCode = `// tailwind.config.js
module.exports = {
  theme: {
    extend: {
      colors: {
        'custom': {
${Object.entries(palette)
	.map(([shade, color]) => `          '${shade}': '${color}'`)
	.join(',\n')}
        }
      }
    }
  }
}`;

	// Generate CSS variables
	const cssVariablesCode = `:root {
${Object.entries(palette)
	.map(([shade, color]) => `  --color-custom-${shade}: ${color};`)
	.join('\n')}
}

/* Usage in CSS */
.text-custom-500 {
  color: var(--color-custom-500);
}

.bg-custom-100 {
  background-color: var(--color-custom-100);
}`;

	tailwindConfig.textContent = tailwindConfigCode;
	cssVariables.textContent = cssVariablesCode;
}

function copyToClipboard(text) {
	// Handle different types of input
	let textToCopy = text;

	if (typeof text === 'string' && !text.startsWith('#')) {
		// Check if it's an element ID
		const element = document.getElementById(text);
		if (element) {
			textToCopy = element.textContent || element.innerText;
		} else {
			textToCopy = text;
		}
	} else if (typeof text === 'object' && text.textContent) {
		textToCopy = text.textContent;
	} else if (typeof text === 'string' && text.startsWith('#')) {
		// It's a color hex code
		textToCopy = text;
	}

	navigator.clipboard
		.writeText(textToCopy)
		.then(() => {
			showToast('Copied to clipboard!');
		})
		.catch((err) => {
			console.error('Failed to copy: ', err);
			// Fallback for older browsers
			fallbackCopyTextToClipboard(textToCopy);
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
	toast.className = `toast fixed top-20 right-4 px-6 py-3 rounded-lg text-white font-medium z-50 transform transition-all duration-300 translate-x-full`;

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
		// This is a placeholder for theme switching
		// You can implement dark/light mode here
		showToast('Theme switching coming soon!');
	});
}

// Utility function for generating random colors for demo
function generateRandomColor() {
	const colors = [
		'#3b82f6',
		'#8b5cf6',
		'#10b981',
		'#f59e0b',
		'#ef4444',
		'#06b6d4',
		'#84cc16',
		'#f97316',
		'#ec4899',
		'#6366f1',
		'#14b8a6',
		'#eab308',
	];
	return colors[Math.floor(Math.random() * colors.length)];
}

// Add random color generator button functionality
document.addEventListener('DOMContentLoaded', function () {
	// Create random color button
	const randomBtn = document.createElement('button');
	randomBtn.className =
		'px-4 py-3 bg-purple-600 text-white rounded-xl font-semibold hover:bg-purple-700 transition-colors';
	randomBtn.textContent = '🎲 Random';
	randomBtn.onclick = function () {
		const randomColor = generateRandomColor();
		colorInput.value = randomColor;
		colorPicker.value = randomColor;
		generatePaletteFromColor(randomColor);
	};

	// Insert the random button next to the generate button
	generateBtn.parentNode.insertBefore(randomBtn, generateBtn.nextSibling);
});

// Keyboard shortcuts
document.addEventListener('keydown', function (e) {
	// Ctrl/Cmd + R for random color
	if ((e.ctrlKey || e.metaKey) && e.key === 'r') {
		e.preventDefault();
		const randomColor = generateRandomColor();
		colorInput.value = randomColor;
		colorPicker.value = randomColor;
		generatePaletteFromColor(randomColor);
	}

	// Ctrl/Cmd + G for generate
	if ((e.ctrlKey || e.metaKey) && e.key === 'g') {
		e.preventDefault();
		generatePaletteFromInput();
	}
});

// Add keyboard shortcut hints
document.addEventListener('DOMContentLoaded', function () {
	const shortcuts = document.createElement('div');
	shortcuts.className = 'text-sm text-gray-500 mt-4 text-center';
	shortcuts.innerHTML = `
        <p>💡 <strong>Keyboard shortcuts:</strong>
        <kbd class="px-2 py-1 bg-gray-200 rounded text-xs">Ctrl+R</kbd> Random color •
        <kbd class="px-2 py-1 bg-gray-200 rounded text-xs">Ctrl+G</kbd> Generate •
        <kbd class="px-2 py-1 bg-gray-200 rounded text-xs">Enter</kbd> Generate
        </p>
    `;

	const playgroundSection = document.getElementById('playground');
	const firstContainer = playgroundSection.querySelector('.bg-white');
	firstContainer.appendChild(shortcuts);
});
