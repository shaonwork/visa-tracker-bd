#!/bin/sh
# Sync GitHub Pages copy (docs/) from public/ after frontend changes
cp public/index.html docs/index.html
cp public/countries-fallback.json docs/countries-fallback.json
echo synced
