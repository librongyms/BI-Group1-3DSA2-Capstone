#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
for file in app.js config.js assets/gifts.js assets/gift-data.js assets/orders.js assets/product-images.js assets/product-files.js assets/shop.js dashboard/dashboard.js; do
  node --check "$file"
done
test -s index.html
test -s store.css
rm -rf deploy/site
mkdir -p deploy/site
# Page files in the top folder
cp index.html app.js config.js store.css pages.css gifts.css deploy/site/
# Dashboard (opened from the Insights tab)
mkdir -p deploy/site/dashboard
cp dashboard/index.html dashboard/dashboard.css dashboard/dashboard.js dashboard/data.js deploy/site/dashboard/
# Everything the pages load from assets/: scripts, styles, effects, UI pieces, icons and photos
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
