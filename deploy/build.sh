#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
for file in app.js assets/orders.js assets/product-images.js assets/shop.js; do
  node --check "$file"
done
test -s index.html
test -s style.css
mkdir -p deploy/site
cp index.html style.css app.js config.js store.css pages.css deploy/site/
mkdir -p deploy/site/dashboard
cp dashboard/index.html dashboard/dashboard.css dashboard/dashboard.js dashboard/data.js deploy/site/dashboard/
git ls-files -z -- assets | while IFS= read -r -d '' file; do
  case "$file" in
    assets/ui/_lab/*|*/demo.html|*/_hover-test.html) continue ;;
  esac
  case "$file" in
    *.js|*.css|*.html|*.json|*.svg|*.jpg|*.jpeg|*.png|*.webp)
      install -D -m 0644 "$file" "deploy/site/$file"
      ;;
  esac
done
