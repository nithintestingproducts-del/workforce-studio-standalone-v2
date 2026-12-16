#!/bin/bash

# Build documentation site for dew-mcp
# This script creates optimized build artifacts in docs/build

echo "🤖 Building Dew MCP documentation site..."

# Set the base directory
BASE_DIR="$(dirname "$0")/.."
DOCS_DIR="$BASE_DIR/docs"
SITE_DIR="$DOCS_DIR/site"
BUILD_DIR="$DOCS_DIR/build"

echo "📂 Building optimized site files..."

# Create build directory
echo "📁 Creating build directory: $BUILD_DIR"
mkdir -p "$BUILD_DIR"

# Copy source files to build directory
echo "📋 Copying source files..."
cp -r "$SITE_DIR/css" "$BUILD_DIR/"
cp -r "$SITE_DIR/js" "$BUILD_DIR/"
cp "$SITE_DIR/index.html" "$BUILD_DIR/"
cp "$SITE_DIR/README.md" "$BUILD_DIR/" 2>/dev/null || true

# Minify JavaScript (if uglify-js is available)
if command -v uglifyjs &> /dev/null; then
    echo "📦 Minifying JavaScript..."
    # Create a backup first
    cp "$BUILD_DIR/js/main.js" "$BUILD_DIR/js/main.js.bak"
    # Minify in place
    uglifyjs "$BUILD_DIR/js/main.js" -o "$BUILD_DIR/js/main.min.js" --compress --mangle
    # Replace the original with minified version
    mv "$BUILD_DIR/js/main.min.js" "$BUILD_DIR/js/main.js"
    echo "✅ JavaScript minified (backup saved as main.js.bak)"
else
    echo "⚠️  JavaScript minification skipped - uglify-js not found"
    echo "   Install with: npm install -g uglify-js"
fi

# Generate a simple sitemap
echo "🗺️  Generating sitemap..."
cat > "$BUILD_DIR/sitemap.xml" << EOF
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://freshworks.github.io/fw-dew/dew-mcp/</loc>
    <lastmod>$(date -u +%Y-%m-%d)</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>https://freshworks.github.io/fw-dew/dew-mcp/#tools</loc>
    <lastmod>$(date -u +%Y-%m-%d)</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://freshworks.github.io/fw-dew/dew-mcp/#setup</loc>
    <lastmod>$(date -u +%Y-%m-%d)</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://freshworks.github.io/fw-dew/dew-mcp/#api</loc>
    <lastmod>$(date -u +%Y-%m-%d)</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://freshworks.github.io/fw-dew/dew-mcp/#examples</loc>
    <lastmod>$(date -u +%Y-%m-%d)</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
</urlset>
EOF

# Generate robots.txt
echo "🤖 Generating robots.txt..."
cat > "$BUILD_DIR/robots.txt" << EOF
User-agent: *
Allow: /

Sitemap: https://freshworks.github.io/fw-dew/dew-mcp/sitemap.xml
EOF

# Add cache busting to assets (simple timestamp approach)
TIMESTAMP=$(date +%s)
echo "⏰ Adding cache busting..."

# Create a backup of index.html first
cp "$BUILD_DIR/index.html" "$BUILD_DIR/index.html.bak"

# Update HTML to include timestamp in asset URLs
if [[ "$OSTYPE" == "darwin"* ]]; then
    # macOS
    sed -i '' "s/css\/styles\.css/css\/styles.css?v=$TIMESTAMP/g" "$BUILD_DIR/index.html"
    sed -i '' "s/js\/main\.js/js\/main.js?v=$TIMESTAMP/g" "$BUILD_DIR/index.html"
else
    # Linux
    sed -i "s/css\/styles\.css/css\/styles.css?v=$TIMESTAMP/g" "$BUILD_DIR/index.html"
    sed -i "s/js\/main\.js/js\/main.js?v=$TIMESTAMP/g" "$BUILD_DIR/index.html"
fi

# Create a build info file
echo "📋 Creating build info..."
cat > "$BUILD_DIR/build-info.json" << EOF
{
  "buildTime": "$(date -u -Iseconds)",
  "version": "1.0.0",
  "commit": "$(git rev-parse HEAD 2>/dev/null || echo 'unknown')",
  "branch": "$(git branch --show-current 2>/dev/null || echo 'unknown')",
  "buildless": false,
  "package": "dew-mcp"
}
EOF

# Calculate site size
SITE_SIZE=$(du -sh "$BUILD_DIR" | cut -f1)

echo ""
echo "✅ Build completed successfully!"
echo "📊 Build size: $SITE_SIZE"
echo "📁 Build artifacts in: $BUILD_DIR"
echo "💾 Backups created: index.html.bak, main.js.bak (if minified)"
echo ""
echo "🚀 To serve locally, run: ./scripts/serve-docs.sh"
echo "🌐 Or deploy the contents of $BUILD_DIR to your web server"
echo ""
echo "🔄 To restore original files:"
echo "   mv $BUILD_DIR/index.html.bak $BUILD_DIR/index.html"
echo "   mv $BUILD_DIR/js/main.js.bak $BUILD_DIR/js/main.js (if exists)"
echo ""
