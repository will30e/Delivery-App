#!/bin/bash
set -e

export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"

nvm use --lts --silent 2>/dev/null || {
  echo "Installing Node LTS via nvm..."
  nvm install --lts
}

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
