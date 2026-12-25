#!/bin/sh
set -eu
cd "$(dirname "$0")"
echo 'Open http://127.0.0.1:8787 in Chrome. Stop with Ctrl+C.'
python3 -m http.server 8787 --bind 127.0.0.1 --directory dist
