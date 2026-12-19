#!/usr/bin/env bash
# Usage: scripts/amplify-deploy.sh [preview|production]   (default: preview)
# Builds in a scratch copy with a flat node_modules (the Amplify Next.js adapter cannot package proxy.ts from pnpm's
# symlinked layout) and uploads the build with --prebuilt. No Amplify build minutes are used (free Basic plan).
# Needs: `aws sso login --profile vaaro`, and NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY in the environment
# (public values only, SEC-12; never print them). Production needs the founders' yes.
set -euo pipefail
ENVIRONMENT="${1:-preview}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
: "${NEXT_PUBLIC_SUPABASE_URL:?set NEXT_PUBLIC_SUPABASE_URL}" "${NEXT_PUBLIC_SUPABASE_ANON_KEY:?set NEXT_PUBLIC_SUPABASE_ANON_KEY}"
WORK="$(mktemp -d)"; trap 'rm -rf "$WORK"' EXIT
export AWS_PROFILE=vaaro AWS_REGION=ap-south-1 AWS_DEFAULT_REGION=ap-south-1 CI=true
rsync -a --exclude node_modules --exclude .next --exclude .amplify --exclude .git "$ROOT/" "$WORK/"
cd "$WORK"
# Only in this scratch copy (the repo's package.json, lockfile and pnpm settings stay untouched): flat node_modules,
# esbuild's install script allowed, and the Amplify Next.js adapter added.
printf 'nodeLinker: hoisted\nallowBuilds:\n  esbuild: true\n' > pnpm-workspace.yaml
git init -q # the `prepare` script runs `git config core.hooksPath`, which needs a repository
pnpm install --frozen-lockfile
pnpm add -D @aws-amplifygen3/adapter-nextjs@1.1.0
pnpm exec adapter-nextjs
aws amplifygen3 deploy --prebuilt --env "$ENVIRONMENT"
