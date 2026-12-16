#!/usr/bin/env bash

# Build and package dew-mcp for Elastic Beanstalk (ZIP deploy).
# Produces: packages/dew-mcp/dew-mcp-eb.zip
#
# Deploy assumptions (AWS-managed Node.js platform — not a custom Docker image):
# - The ZIP root is the application root; `package.json` stays at that root (staging below does this).
# - During deploy, EB runs an install step for Node apps (e.g. `npm install`/`npm ci`) in that root
#   before it starts the `web` process from the Procfile. You do not run `npm install` inside the Procfile.
# - If you use the **Docker** platform instead, you must `RUN npm ci` (or `npm install`) in the Dockerfile
#   before `CMD`/`ENTRYPOINT`; EB will not auto-install for you.
# - To confirm on a live env: open the environment → Logs → full deployment / `web.stdout` and look for
#   dependency install lines, then the `pm2-runtime` / app boot lines.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PKG_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
REPO_ROOT="$(cd "${PKG_DIR}/../.." && pwd)"

STAGE_DIR="${PKG_DIR}/.eb-stage"
ZIP_PATH="${PKG_DIR}/dew-mcp-eb.zip"

echo "🚀 Packaging Dew MCP for Elastic Beanstalk"
echo "=========================================="
echo ""

echo "🧹 Cleaning previous artifacts..."
rm -rf "${STAGE_DIR}"
rm -f "${ZIP_PATH}"
mkdir -p "${STAGE_DIR}"
echo "✅ Clean stage ready"
echo ""

echo "📦 Step 1/3: Building @freshworks/dew-mcp-server..."
cd "${REPO_ROOT}"
pnpm exec nx run @freshworks/dew-mcp-server:build
echo "✅ Build complete"
echo ""

echo "📦 Step 2/3: Copying runtime files to staging..."
cp -R "${PKG_DIR}/dist" "${STAGE_DIR}/dist"
cp -R "${PKG_DIR}/knowledgebase" "${STAGE_DIR}/knowledgebase"
cp -R "${PKG_DIR}/cursorrules" "${STAGE_DIR}/cursorrules"
cp "${PKG_DIR}/package.json" "${STAGE_DIR}/package.json"
cp "${PKG_DIR}/ecosystem.config.cjs" "${STAGE_DIR}/ecosystem.config.cjs"

# PM2 cluster: multiple workers, one PORT (see ecosystem.config.cjs, DEW_PM2_INSTANCES).
# pm2-runtime keeps the process in the foreground for Elastic Beanstalk.
cat > "${STAGE_DIR}/Procfile" <<'EOF'
web: ./node_modules/.bin/pm2-runtime start ecosystem.config.cjs
EOF

if [[ -f "${PKG_DIR}/package-lock.json" ]]; then
	cp "${PKG_DIR}/package-lock.json" "${STAGE_DIR}/package-lock.json"
fi
echo "✅ Staging complete"
echo ""

echo "📦 Step 3/3: Creating ZIP package..."
cd "${STAGE_DIR}"
zip -rq "${ZIP_PATH}" . -x "*.DS_Store"

if [[ ! -f "${ZIP_PATH}" ]]; then
	echo "❌ Failed to create ${ZIP_PATH}"
	exit 1
fi

echo "✅ ZIP created successfully"

echo ""
echo "🧹 Removing staging directory..."
rm -rf "${STAGE_DIR}"
echo "✅ Staging directory removed"

echo ""
echo "📍 Artifact:"
ls -lh "${ZIP_PATH}"
echo ""
echo "Next:"
echo "  1) Upload ${ZIP_PATH} in Elastic Beanstalk"
echo "  2) Set env vars:"
echo "     - DEW_MCP_TRANSPORT=http"
echo "     - DEW_MCP_HTTP_HOST=0.0.0.0"
echo "     - PORT (provided by EB)"
echo "     - DEW_PM2_INSTANCES (optional: max | <n>; default max = one worker per CPU)"
echo "  3) Set health check path to /health"
echo "  4) Use EB **Node.js** platform (ZIP source bundle). Deploy logs should show npm install/ci"
echo "     before Procfile starts. Optional: ship package-lock.json next to package.json"
echo "     (copy into package/dew-mcp or generate) so installs are reproducible with npm ci."
echo "     Docker platform: bake npm ci into the image — EB does not run it for you."
