#!/bin/bash

# Serve documentation site for dew-mcp locally
# This script starts a local development server

echo "🤖 Starting Dew MCP documentation server..."

# Set the base directory
BASE_DIR="$(dirname "$0")/.."
DOCS_DIR="$BASE_DIR/docs"
SITE_DIR="$DOCS_DIR/site"
BUILD_DIR="$DOCS_DIR/build"

# Default port
PORT=${1:-8082}

# Check if build directory exists, otherwise fall back to site directory
if [ -d "$BUILD_DIR" ]; then
    SERVE_DIR="$BUILD_DIR"
    echo "📁 Serving from build directory: $SERVE_DIR"
else
    SERVE_DIR="$SITE_DIR"
    echo "⚠️  Build directory not found, serving from site directory: $SERVE_DIR"
    echo "   Run ./scripts/build-docs.sh first to create optimized build"
fi

# Function to start server based on available tools
start_server() {
    local dir="$1"
    local port="$2"

    # Check for Python 3
    if command -v python3 &> /dev/null; then
        echo "🐍 Using Python 3 HTTP server on port $port"
        echo "🌐 Open http://localhost:$port in your browser"
        echo "⏹️  Press Ctrl+C to stop the server"
        echo ""
        cd "$dir" && python3 -m http.server "$port"

    # Check for Python 2
    elif command -v python2 &> /dev/null; then
        echo "🐍 Using Python 2 HTTP server on port $port"
        echo "🌐 Open http://localhost:$port in your browser"
        echo "⏹️  Press Ctrl+C to stop the server"
        echo ""
        cd "$dir" && python2 -m SimpleHTTPServer "$port"

    # Check for Node.js http-server
    elif command -v http-server &> /dev/null; then
        echo "🟢 Using Node.js http-server on port $port"
        echo "🌐 Open http://localhost:$port in your browser"
        echo "⏹️  Press Ctrl+C to stop the server"
        echo ""
        http-server "$dir" -p "$port" -o

    # Check for Node.js serve
    elif command -v serve &> /dev/null; then
        echo "🟢 Using Node.js serve on port $port"
        echo "🌐 Open http://localhost:$port in your browser"
        echo "⏹️  Press Ctrl+C to stop the server"
        echo ""
        serve "$dir" -p "$port"

    # Check for PHP
    elif command -v php &> /dev/null; then
        echo "🐘 Using PHP built-in server on port $port"
        echo "🌐 Open http://localhost:$port in your browser"
        echo "⏹️  Press Ctrl+C to stop the server"
        echo ""
        cd "$dir" && php -S "localhost:$port"

    # Check for Ruby
    elif command -v ruby &> /dev/null; then
        echo "💎 Using Ruby WEBrick server on port $port"
        echo "🌐 Open http://localhost:$port in your browser"
        echo "⏹️  Press Ctrl+C to stop the server"
        echo ""
        cd "$dir" && ruby -run -e httpd . -p "$port"

    else
        echo "❌ No suitable HTTP server found!"
        echo ""
        echo "Please install one of the following:"
        echo "  • Python: python3 -m http.server $port"
        echo "  • Node.js http-server: npm install -g http-server"
        echo "  • Node.js serve: npm install -g serve"
        echo "  • PHP: php -S localhost:$port"
        echo ""
        echo "Or manually serve the contents of: $dir"
        exit 1
    fi
}

# Check if the serve directory exists
if [ ! -d "$SERVE_DIR" ]; then
    echo "❌ Directory not found: $SERVE_DIR"
    echo ""
    echo "Please ensure the documentation site exists:"
    echo "  Run: ./scripts/build-docs.sh to create the build"
    echo "  Or ensure the site directory exists: $SITE_DIR"
    exit 1
fi

# Start the server
start_server "$SERVE_DIR" "$PORT"
