#!/usr/bin/env bash
set -euo pipefail

# The BFF's OpenAPI file (YAML or JSON, any extension), e.g. npm run gen:bff-types -- ../kokio-bff-openapi-3.1.md
SPEC="${1:-kokio-bff-openapi-source.json}"
OUT="src/lib/api/bff/generated/kokio-bff.d.ts"

if [ ! -f "$SPEC" ]; then
  echo "Error: $SPEC not found. Pass the BFF's OpenAPI file: npm run gen:bff-types -- <path>" >&2
  exit 1
fi

node_modules/.bin/openapi-typescript "$SPEC" -o "$OUT"
echo "Generated $OUT"
