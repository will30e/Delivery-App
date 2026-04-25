#!/bin/bash
set -e

NODE_DIR="/data/web/CSE442/2026-Spring/cse-442e/shallow/node-v24.14.0-linux-x64"
NODE="$NODE_DIR/bin/node"
NPM="$NODE $NODE_DIR/lib/node_modules/npm/bin/npm-cli.js"

if [ ! -d "$NODE_DIR" ]; then
  echo "Extracting Node from nvm cache..."
  tar -xJvf "$HOME/.nvm/.cache/bin/node-v24.14.0-linux-x64/node-v24.14.0-linux-x64.tar.xz" -C "$HOME"
fi

export PATH="$NODE_DIR/bin:$PATH"

echo "Node: $($NODE --version)"
echo "npm:  $($NPM --version)"

REPO_DIR="$(cd "$(dirname "$0")" && pwd)"
FRONTEND_DIR="$REPO_DIR/frontend"
WEB_ROOT="/data/web/CSE442/2026-Spring/cse-442e"

cd "$FRONTEND_DIR"

echo "Installing dependencies..."
$NPM install

echo "Building..."
$NPM run build

echo "Deploying to $WEB_ROOT..."
cp -r dist/. "$WEB_ROOT/"

echo "Setting group+write permissions..."
chmod -R g+w "$WEB_ROOT" 2>/dev/null || true

echo "Done. App deployed to $WEB_ROOT"
