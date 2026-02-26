#!/bin/bash
# Update api-gateway/_vendor with latest builds
# This is called automatically before api-gateway build via prebuild hook

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
GW_DIR="$ROOT_DIR/packages/api-gateway"
VENDOR_DIR="$GW_DIR/_vendor"

echo "📦 Updating _vendor with latest builds..."

# Build only context packages and shared packages (skip web, api-gateway)
echo "Building context packages..."
cd "$ROOT_DIR"
npx turbo run build --filter='@meteotrack/ctx-*' --filter='@meteotrack/shared-kernel' --filter='@meteotrack/shared' 2>&1 | grep -E "(Building|cache|ERROR)" || true

echo ""
echo "Copying builds to _vendor..."

# Helper function to update a vendored package
update_vendor_pkg() {
  local pkg_name="$1"
  local src_path="$2"

  if [ -d "$src_path/lib" ]; then
    echo "  ✓ $pkg_name"
    rm -rf "$VENDOR_DIR/$pkg_name"
    mkdir -p "$VENDOR_DIR/$pkg_name"
    cp -r "$src_path/lib" "$VENDOR_DIR/$pkg_name/"

    # Create package.json with non-workspace, non-host dependencies
    node -e "
      const pkg = JSON.parse(require('fs').readFileSync('$src_path/package.json', 'utf8'));
      const out = { name: pkg.name, version: pkg.version, main: pkg.main || './lib/index.js', types: pkg.types || './lib/index.d.ts' };
      if (pkg.dependencies) {
        const hostDeps = new Set(['firebase-admin', 'firebase-functions']);
        out.dependencies = {};
        for (const [k, v] of Object.entries(pkg.dependencies)) {
          if (!k.startsWith('@meteotrack/') && !hostDeps.has(k)) out.dependencies[k] = v;
        }
        if (Object.keys(out.dependencies).length === 0) delete out.dependencies;
      }
      require('fs').writeFileSync('$VENDOR_DIR/$pkg_name/package.json', JSON.stringify(out, null, 2));
    "
  else
    echo "  ⚠ $pkg_name (lib not found, skipping)"
  fi
}

# Update all vendored packages
update_vendor_pkg "shared-kernel" "$ROOT_DIR/packages/shared-kernel"
update_vendor_pkg "shared" "$ROOT_DIR/packages/shared"
update_vendor_pkg "ctx-iam" "$ROOT_DIR/packages/contexts/iam"
update_vendor_pkg "ctx-config" "$ROOT_DIR/packages/contexts/config"
update_vendor_pkg "ctx-farm-management" "$ROOT_DIR/packages/contexts/farm-management"
update_vendor_pkg "ctx-crm" "$ROOT_DIR/packages/contexts/crm"
update_vendor_pkg "ctx-precision-ag" "$ROOT_DIR/packages/contexts/precision-ag"
# ctx-communication — use build if available, otherwise preserve existing vendor stub
if [ -d "$ROOT_DIR/packages/contexts/communication/lib" ]; then
  update_vendor_pkg "ctx-communication" "$ROOT_DIR/packages/contexts/communication"
else
  if [ -d "$VENDOR_DIR/ctx-communication" ]; then
    echo "  ⏭ ctx-communication (no lib, keeping existing vendor stub)"
  else
    echo "  ⚠ ctx-communication (no lib, no vendor stub — api-gateway may fail)"
  fi
fi

echo ""
echo "✅ _vendor updated successfully!"
