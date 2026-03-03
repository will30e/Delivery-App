#!/bin/bash
set -e

NODE_DIR="$HOME/node-v24.14.0-linux-x64"

if [ ! -d "$NODE_DIR" ]; then
  echo "Extracting Node from nvm cache..."
  tar -xJvf "$HOME/.nvm/.cache/bin/node-v24.14.0-linux-x64/node-v24.14.0-linux-x64.tar.xz" -C "$HOME"
fi

chmod +x "$NODE_DIR/bin/"*
export PATH="$NODE_DIR/bin:$PATH"

echo "Node: $(node --version)"
echo "npm:  $(npm --version)"

REPO_DIR="$(cd "$(dirname "$0")" && pwd)"
FRONTEND_DIR="$REPO_DIR/frontend"
WEB_ROOT="/data/web/CSE442/2026-Spring/cse-442e"

cd "$FRONTEND_DIR"

echo "Installing dependencies..."
npm install

echo "Building..."
npm run build

echo "Deploying to $WEB_ROOT..."
cp -r dist/* "$WEB_ROOT/"

echo "Done. App deployed to $WEB_ROOT"
