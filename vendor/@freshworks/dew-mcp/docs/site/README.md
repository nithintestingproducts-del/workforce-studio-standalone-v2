# Dew MCP Documentation Site

A beautiful, interactive documentation site for the Dew MCP (Model Context Protocol) server.

## 🤖 Features

- **Interactive Tool Demos**: Try MCP tools with live examples
- **Complete API Reference**: Comprehensive configuration documentation
- **Setup Guides**: Step-by-step integration instructions
- **Usage Examples**: Real-world implementation patterns
- **Modern UI**: Glass morphism effects and smooth animations
- **Copy-to-Clipboard**: Easy copying of code examples
- **Responsive Design**: Works perfectly on desktop and mobile
- **MCP Protocol Focus**: Specialized for AI agent integration

## 🚀 Quick Start

### Development Server

Start a local development server:

```bash
# From the dew-mcp package root
./scripts/serve-docs.sh

# Or specify a custom port
./scripts/serve-docs.sh 8082
```

### Production Build

Build an optimized version for production:

```bash
# From the dew-mcp package root
./scripts/build-docs.sh
```

This creates optimized files with:

- Minified assets (if tools are available)
- Cache busting
- Sitemap and robots.txt
- Build information

## 📁 Structure

```
docs/site/
├── index.html          # Main documentation page
├── css/
│   └── styles.css      # Custom MCP-themed styles
├── js/
│   └── main.js         # Interactive functionality
└── README.md           # This file
```

## 🛠️ Sections

### MCP Tools

- **Component Documentation Tool**: Fetch Dew component docs
- **Component Discovery Tool**: List available components
- **Cursor Rules Setup Tool**: Generate IDE configuration
- **Figma Integration**: Design-to-code workflows
- **Playwright Automation**: Browser automation and testing
- **Analytics Tracking**: Usage insights and monitoring

### Quick Setup

- **Installation**: NPM package installation
- **Cursor IDE Setup**: MCP client configuration
- **Advanced Configuration**: Custom tool setup

### API Reference

- **createMCPServer()**: Main configuration function
- **Tool Configuration**: Schema and callback definitions
- **Integration Options**: Figma, Playwright, Analytics

### Usage Examples

- **Basic Setup**: Minimal configuration
- **Advanced Configuration**: Full feature setup
- **IDE Integration**: Cursor and Claude Desktop
- **AI Usage Patterns**: How agents use the tools

## 🎯 Key Features

### Interactive Tool Demos

- Live tool execution simulation
- Input/output examples
- Parameter validation
- Real-time feedback

### AI Agent Integration

- Model Context Protocol compliance
- Stdio transport communication
- Type-safe schemas with Zod
- Smart defaults and configuration

### Design System Integration

- Dew component library focus
- Figma design file connection
- Component documentation exposure
- Usage pattern analysis

## 🎨 Design Principles

- **AI-First**: Designed for AI agent interaction
- **Developer-Friendly**: Clear setup and usage instructions
- **Comprehensive**: Complete tool and API coverage
- **Interactive**: Live demos and examples
- **Modern**: Contemporary UI with smooth animations
- **Accessible**: Keyboard navigation and screen reader support

## 📱 Browser Support

- Chrome 60+
- Firefox 60+
- Safari 12+
- Edge 79+

## 🔧 Technologies

- **HTML5**: Semantic markup with ARIA
- **CSS3**: Modern styling with custom properties
- **JavaScript ES6+**: Interactive functionality
- **Tailwind CSS**: Utility-first styling
- **Prism.js**: Syntax highlighting
- **Google Fonts**: Inter and JetBrains Mono

## 🤝 Contributing

1. Make changes to files in `docs/site/`
2. Test locally with `./scripts/serve-docs.sh`
3. Build for production with `./scripts/build-docs.sh`
4. Submit a pull request

## 🔗 Related Projects

- **@freshworks/dew-mcp-server**: The MCP server package
- **@freshworks/dew-components**: Dew Design System components
- **@freshworks/dew-styles**: Design system foundation styles
- **Model Context Protocol**: https://modelcontextprotocol.dev

## 📄 License

This documentation is part of the Freshworks Dew design system and follows the same licensing terms.

---

Built with ❤️ by the Freshworks Design System Team
