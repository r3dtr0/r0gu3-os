#!/bin/sh
DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
if command -v xdg-open >/dev/null 2>&1; then
  xdg-open "$DIR/R0GU3-OS/index.html"
else
  printf 'Open this file in your browser: %s\n' "$DIR/R0GU3-OS/index.html"
fi
