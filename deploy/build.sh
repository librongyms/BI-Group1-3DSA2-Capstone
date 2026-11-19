#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
for file in app.js assets/orders.js assets/product-images.js assets/shop.js; do
  node --check "$file"
done
test -s index.html
test -s style.css
mkdir -p deploy/site
cp index.html style.css app.js deploy/site/
git ls-files -z -- assets | while IFS= read -r -d '' file; do
  case "$file" in
    *.js|*.jpg|*.jpeg|*.png|*.svg|*.webp)
      install -D -m 0644 "$file" "deploy/site/$file"
      ;;
  esac
done
