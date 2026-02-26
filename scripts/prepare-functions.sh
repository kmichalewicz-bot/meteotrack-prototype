#!/bin/bash
# Prepare shared package for Firebase Functions deployment
# This copies the compiled shared library into functions/_shared
# so Cloud Build can resolve @meteotrack/shared without workspace links

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"

echo "Building shared package..."
npm run build --workspace=packages/shared

echo "Building functions package..."
npm run build --workspace=packages/functions

echo "Copying shared lib to functions/_shared..."
rm -rf "$ROOT_DIR/packages/functions/_shared"
cp -r "$ROOT_DIR/packages/shared/lib" "$ROOT_DIR/packages/functions/_shared"

# Write a valid package.json for the copied shared module
cat > "$ROOT_DIR/packages/functions/_shared/package.json" << 'PKGJSON'
{
  "name": "@meteotrack/shared",
  "version": "0.1.0",
  "main": "./index.js",
  "types": "./index.d.ts"
}
PKGJSON

echo "Done. _shared package ready for deployment."
