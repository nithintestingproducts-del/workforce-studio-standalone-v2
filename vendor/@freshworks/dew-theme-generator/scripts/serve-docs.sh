#!/bin/bash

# Development server script for Dew Theme Generator documentation site

echo "🎨 Starting Dew Theme Generator Documentation Server..."

# Build the documentation first
./scripts/build-docs.sh

if [ $? -ne 0 ]; then
    echo "❌ Build failed"
    exit 1
fi

echo "🌐 Starting development server..."

# Check if Python 3 is available
if command -v python3 &> /dev/null; then
    echo "📍 Server will be available at: http://localhost:8001"
    echo "🔄 Press Ctrl+C to stop the server"
    echo ""
    cd docs/site
    python3 -m http.server 8001
elif command -v python &> /dev/null; then
    echo "📍 Server will be available at: http://localhost:8001"
    echo "🔄 Press Ctrl+C to stop the server"
    echo ""
    cd docs/site
    python -m SimpleHTTPServer 8001
elif command -v npx &> /dev/null; then
    echo "📍 Server will be available at: http://localhost:8001"
    echo "🔄 Press Ctrl+C to stop the server"
    echo ""
    cd docs/site
    npx serve . -p 8001
else
    echo "❌ No suitable server found. Please install Python 3 or Node.js"
    echo "📁 You can manually serve the files from: docs/site/"
    exit 1
fi
