#!/bin/bash

# Build script for Dew Theme Generator documentation site

echo "🎨 Building Dew Theme Generator Documentation..."

# Ensure the theme generator package is built
echo "📦 Building theme generator package..."
pnpm run build

# Check if build was successful
if [ ! -f "dist/index.umd.cjs" ]; then
    echo "❌ Theme generator build failed - UMD file not found"
    exit 1
fi

echo "✅ Theme generator built successfully"

# Copy the UMD file to docs site for local usage
echo "📁 Copying UMD file to docs site..."
mkdir -p docs/site/js/vendor
cp dist/index.umd.cjs docs/site/js/vendor/

echo "🚀 Documentation site is ready!"
echo ""
echo "To serve the documentation site locally:"
echo "  cd docs/site"
echo "  python3 -m http.server 8001"
echo "  # or"
echo "  npx serve ."
echo ""
echo "Then open: http://localhost:8001"
