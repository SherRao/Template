#!/usr/bin/env bash
# Turns a fresh copy of the template into a project. Run it once, right after "Use this template":
#
#   scripts/init-project.sh <name> "<one-line description>"
#
# It names the project (package.json, the site's name, the README and the OpenSpec context), resets the version to
# 0.0.0, drops the template's changelog and this README's "Using this template" section. It refuses to run again once
# package.json is no longer named "template".
set -euo pipefail

cd "$(dirname "$0")/.."

if [[ $# -ne 2 || -z "$2" ]]; then
    echo "Usage: scripts/init-project.sh <name> \"<one-line description>\"" >&2
    exit 2
fi
name="$1"
description="$2"

# npm package rules: lowercase, no spaces, at most 214 characters.
if [[ ! "$name" =~ ^[a-z0-9][a-z0-9._-]*$ || ${#name} -gt 214 ]]; then
    echo "error: \"$name\" isn't a valid package name (lowercase letters, digits, '.', '_' and '-')" >&2
    exit 2
fi
if [[ "$description" == *$'\n'* ]]; then
    echo "error: the description must be one line" >&2
    exit 2
fi

if ! grep -q '^    "name": "template",$' package.json; then
    echo "error: this project is already set up (package.json isn't named \"template\"); nothing changed" >&2
    exit 1
fi

# Replaces the first occurrence of a literal string in a file, or fails naming what's missing. Plain bash rather than
# sed, so the description can hold any character, and it works the same with BSD and GNU tools.
replace() {
    local file="$1" old="$2" new="$3" content
    content="$(cat "$file")"
    if [[ "$content" != *"$old"* ]]; then
        echo "error: expected to find \"$old\" in $file" >&2
        exit 1
    fi
    # Split around the match rather than ${content/old/new}: the replacement's quoting and "&" differ across bash versions.
    printf '%s%s%s\n' "${content%%"$old"*}" "$new" "${content#*"$old"}" >"$file"
}

# Escapes a string for a double-quoted TypeScript or JSON string literal.
quoted() {
    printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g'
}

template_description="A blank full-stack starting point."

# Check every file first, so a missing placeholder stops the script before anything changes.
for file in package.json .release-please-manifest.json src/lib/site.ts README.md openspec/config.yaml; do
    [[ -f "$file" ]] || {
        echo "error: $file is missing" >&2
        exit 1
    }
done
grep -q '<!-- BEGIN:template -->' README.md && grep -q '<!-- END:template -->' README.md || {
    echo "error: README.md has no \"Using this template\" markers" >&2
    exit 1
}

# package.json: the name, and the version back to 0.0.0 (the template's own releases bump it).
replace package.json '"name": "template",' "\"name\": \"$name\","
awk '!done && /^    "version": "/ { print "    \"version\": \"0.0.0\","; done = 1; next } { print }' package.json >package.json.tmp
mv package.json.tmp package.json
printf '{\n    ".": "0.0.0"\n}\n' >.release-please-manifest.json
rm -f CHANGELOG.md

# The site's name and description: page titles, metadata and the home page.
replace src/lib/site.ts 'name: "template",' "name: \"$name\","
replace src/lib/site.ts "description: \"$template_description\"," "description: \"$(quoted "$description")\","

# README: the title and tagline, and without the "Using this template" section.
replace README.md "# template" "# $name"
replace README.md "**$template_description**" "**$description**"
# The blank line after the section goes too, so the headings around it keep one blank line between them.
awk '/<!-- BEGIN:template -->/ { skip = 1 } skip == 2 && /^$/ { skip = 0; next } !skip { print } /<!-- END:template -->/ { skip = 2 }' README.md >README.md.tmp
mv README.md.tmp README.md

# OpenSpec: what the project is, for every proposal.
replace openspec/config.yaml "  TODO: describe the project (what it is, who it's for, what it must never do)." \
    "  $description
  TODO: who it's for, and what it must never do."

# The description may need different quoting than the template's to match the formatter.
if [[ -x node_modules/.bin/oxfmt ]]; then
    node_modules/.bin/oxfmt src/lib/site.ts README.md package.json >/dev/null
fi

echo "Set up $name: $description"
echo
echo "Next steps:"
echo "  1. pnpm install && pnpm format && pnpm test"
echo "  2. git commit -am \"chore: set up $name from the template\""
echo "  3. scripts/setup-github.sh          # merge options, security, the live branch, the ruleset, labels"
echo "  4. Create the Vercel project: production branch \"live\", then add the Neon integration (DATABASE_URL)"
echo "     and run DATABASE_URL=... pnpm db:migrate"
echo "  5. Finish the TODO in openspec/config.yaml, then start with /opsx:explore and /opsx:propose"
