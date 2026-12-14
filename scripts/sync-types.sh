#!/bin/sh
# Copies the generated database types from a checkout of the main repo and records which database version they came from.
# Usage: pnpm sync-types ../vaaro   (run `pnpm dlx supabase gen types ...` there first, see docs/CONTRACT.md)
set -e
vaaro="${1:?path to the vaaro checkout}"
cp "$vaaro/tech/packages/api/src/database.types.ts" src/db/database.types.ts
commit=$(git -C "$vaaro" rev-parse HEAD)
last=$(ls "$vaaro/tech/backend/supabase/migrations" | sed 's/_.*//' | sort | tail -1)
printf '{\n  "vaaroCommit": "%s",\n  "lastMigration": "%s",\n  "syncedAt": "%s"\n}\n' "$commit" "$last" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" > db-contract.json
echo "Synced types at migration $last"
