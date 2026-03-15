#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

echo "Generating lexicon types..."
npx lex build \
  --lexicons ./lexicons \
  --out ./packages/common/src/lexicon \
  --override \
  --importExt="" \
  --indexFile

echo "Done."
