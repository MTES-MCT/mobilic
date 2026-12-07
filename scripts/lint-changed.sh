#!/bin/bash
# Lint only the files changed since the merge-base with a base ref.
# Mirrors the lint-staged config (package.json), in check mode:
#   - *.{js,jsx,ts,tsx,mjs}           -> eslint (no warnings allowed)
#   - *.{html,json,md,mdx,css,yaml}   -> prettier --check
#
# Usage: scripts/lint-changed.sh [base-ref]   (default: origin/master)
set -uo pipefail

BASE_REF="${1:-origin/master}"
export NODE_ENV=development
export BABEL_ENV=development

if ! MERGE_BASE=$(git merge-base "$BASE_REF" HEAD); then
  echo "Unable to find merge-base between $BASE_REF and HEAD" >&2
  exit 2
fi

mapfile -t CHANGED < <(git diff --name-only --diff-filter=ACMR "$MERGE_BASE" HEAD)

ESLINT_FILES=()
PRETTIER_FILES=()
for f in "${CHANGED[@]}"; do
  case "$f" in
    *.js|*.jsx|*.ts|*.tsx|*.mjs) ESLINT_FILES+=("$f") ;;
    *.html|*.json|*.md|*.mdx|*.css|*.yaml) PRETTIER_FILES+=("$f") ;;
  esac
done

echo "Base: $BASE_REF ($MERGE_BASE)"
echo "${#CHANGED[@]} changed file(s), ${#ESLINT_FILES[@]} for eslint, ${#PRETTIER_FILES[@]} for prettier"

STATUS=0

if [ ${#ESLINT_FILES[@]} -gt 0 ]; then
  echo "::group::eslint"
  printf '  %s\n' "${ESLINT_FILES[@]}"
  pnpm exec eslint --config eslint.config.mjs --max-warnings 0 --no-warn-ignored "${ESLINT_FILES[@]}" || STATUS=1
  echo "::endgroup::"
fi

if [ ${#PRETTIER_FILES[@]} -gt 0 ]; then
  echo "::group::prettier"
  pnpm exec prettier --check "${PRETTIER_FILES[@]}" || STATUS=1
  echo "::endgroup::"
fi

if [ $STATUS -ne 0 ]; then
  echo ""
  echo "❌ Some changed files are not correctly linted."
  echo "   Fix them locally with: ./scripts/lint-fix.sh <files>  and/or  pnpm exec prettier --write <files>"
fi

exit $STATUS
