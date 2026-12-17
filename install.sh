#!/bin/sh
# Installs the video skills and Claude plugins for every AI app on this Mac or Linux computer.
# Usage: sh install.sh   (extra options pass through, for example: sh install.sh --dry-run)
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is not installed. Get it from https://nodejs.org, then run this again."
  exit 1
fi
exec node install.mjs "$@"
