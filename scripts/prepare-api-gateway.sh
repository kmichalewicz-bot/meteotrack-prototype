#!/bin/bash
# Prepare api-gateway for Firebase Functions deployment
# Bundles workspace packages into _vendor/ directory and updates
# package.json to use file: references so Cloud Build can resolve them.

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
GW_DIR="$ROOT_DIR/packages/api-gateway"
VENDOR_DIR="$GW_DIR/_vendor"

echo "Building backend packages (skipping web)..."
cd "$ROOT_DIR"
npx turbo run build --filter='!@meteotrack/web'

echo "Preparing api-gateway for deployment..."

# Clean vendor directory
rm -rf "$VENDOR_DIR"
mkdir -p "$VENDOR_DIR"

# Bundle workspace packages into _vendor/
bundle_pkg() {
  local name="$1"
  local src="$2"
  local dest="$VENDOR_DIR/$name"
  echo "  Bundling $name..."
  mkdir -p "$dest"
  cp -r "$src/lib" "$dest/lib"
  # Create a minimal package.json for the vendored package
  node -e "
    const pkg = JSON.parse(require('fs').readFileSync('$src/package.json', 'utf8'));
    const out = { name: pkg.name, version: pkg.version, main: pkg.main || './lib/index.js' };
    if (pkg.dependencies) {
      // Keep only non-workspace, non-peer dependencies.
      // firebase-admin and firebase-functions MUST resolve from the host
      // (api-gateway/node_modules) to avoid duplicate singleton instances.
      const hostDeps = new Set(['firebase-admin', 'firebase-functions']);
      out.dependencies = {};
      for (const [k, v] of Object.entries(pkg.dependencies)) {
        if (!k.startsWith('@meteotrack/') && !hostDeps.has(k)) out.dependencies[k] = v;
      }
      if (Object.keys(out.dependencies).length === 0) delete out.dependencies;
    }
    require('fs').writeFileSync('$dest/package.json', JSON.stringify(out, null, 2));
  "
}

bundle_pkg "shared-kernel" "$ROOT_DIR/packages/shared-kernel"
bundle_pkg "shared" "$ROOT_DIR/packages/shared"
bundle_pkg "ctx-iam" "$ROOT_DIR/packages/contexts/iam"
bundle_pkg "ctx-config" "$ROOT_DIR/packages/contexts/config"
bundle_pkg "ctx-farm-management" "$ROOT_DIR/packages/contexts/farm-management"
bundle_pkg "ctx-crm" "$ROOT_DIR/packages/contexts/crm"
bundle_pkg "ctx-precision-ag" "$ROOT_DIR/packages/contexts/precision-ag"
bundle_pkg "ctx-communication" "$ROOT_DIR/packages/contexts/communication"

# Temporarily update package.json to use file: references for deploy
# Save original for restore after deploy
cp "$GW_DIR/package.json" "$GW_DIR/package.json.workspace"

echo "  Updating package.json with file: references..."
node -e "
const fs = require('fs');
const pkg = JSON.parse(fs.readFileSync('$GW_DIR/package.json', 'utf8'));
pkg.dependencies['@meteotrack/ctx-iam'] = 'file:./_vendor/ctx-iam';
pkg.dependencies['@meteotrack/ctx-config'] = 'file:./_vendor/ctx-config';
pkg.dependencies['@meteotrack/ctx-farm-management'] = 'file:./_vendor/ctx-farm-management';
pkg.dependencies['@meteotrack/shared-kernel'] = 'file:./_vendor/shared-kernel';
pkg.dependencies['@meteotrack/shared'] = 'file:./_vendor/shared';
pkg.dependencies['@meteotrack/ctx-crm'] = 'file:./_vendor/ctx-crm';
pkg.dependencies['@meteotrack/ctx-precision-ag'] = 'file:./_vendor/ctx-precision-ag';
pkg.dependencies['@meteotrack/ctx-communication'] = 'file:./_vendor/ctx-communication';
fs.writeFileSync('$GW_DIR/package.json', JSON.stringify(pkg, null, 2) + '\n');
"

# Verify
echo "Verifying bundled packages..."
for pkg in shared-kernel shared ctx-iam ctx-config ctx-farm-management ctx-crm ctx-precision-ag ctx-communication; do
  if [ ! -f "$VENDOR_DIR/$pkg/lib/index.js" ]; then
    echo "ERROR: _vendor/$pkg/lib/index.js missing!"
    # Restore original package.json
    mv "$GW_DIR/package.json.workspace" "$GW_DIR/package.json"
    exit 1
  fi
done

echo "Done. api-gateway ready for Firebase deployment."
echo "NOTE: Run 'mv packages/api-gateway/package.json.workspace packages/api-gateway/package.json' to restore workspace deps."
