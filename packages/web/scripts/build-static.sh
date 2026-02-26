#!/bin/bash
# Build Next.js for static export (Firebase Hosting)
#
# 1. Temporarily hides .env.local (so .env.production takes effect)
# 2. Temporarily hides src/app/api/ (API routes incompatible with static export)
# 3. Runs next build with STATIC_EXPORT=1
# 4. Restores hidden files regardless of build outcome

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
WEB_DIR="$(dirname "$SCRIPT_DIR")"
cd "$WEB_DIR"

cleanup() {
  [ -f .env.local.bak ] && mv .env.local.bak .env.local
  [ -d .api-backup ] && mv .api-backup src/app/api
}
trap cleanup EXIT

# Hide dev-only files
[ -f .env.local ] && mv .env.local .env.local.bak
[ -d src/app/api ] && mv src/app/api .api-backup

# Build
STATIC_EXPORT=1 npx next build

echo "Static export complete → out/"
