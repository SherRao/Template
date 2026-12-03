#!/usr/bin/env bash
# Applies the GitHub settings that "Use this template" doesn't copy: merge options, Actions permissions, security
# features, the live branch, the "Default" branch ruleset (required CI checks) and Dependabot's labels.
# Safe to run again: every step sets a state rather than adding to it.
#
# Usage: scripts/setup-github.sh [owner/repo] [--description "..."] [--homepage https://...]
# Needs the GitHub CLI (gh), signed in with admin rights on the repo.
set -euo pipefail

usage() {
    echo "Usage: scripts/setup-github.sh [owner/repo] [--description \"...\"] [--homepage https://...]" >&2
    exit 2
}

repo=""
description=""
homepage=""
while [[ $# -gt 0 ]]; do
    case "$1" in
        --description)
            [[ $# -ge 2 ]] || usage
            description="$2"
            shift 2
            ;;
        --homepage)
            [[ $# -ge 2 ]] || usage
            homepage="$2"
            shift 2
            ;;
        -h | --help) usage ;;
        -*) usage ;;
        *)
            [[ -z "$repo" ]] || usage
            repo="$1"
            shift
            ;;
    esac
done

command -v gh >/dev/null || {
    echo "error: the GitHub CLI (gh) is not installed: https://cli.github.com" >&2
    exit 1
}
if [[ -z "$repo" ]]; then
    repo="$(gh repo view --json nameWithOwner --jq .nameWithOwner)" || {
        echo "error: no repo given and none found for this directory" >&2
        exit 1
    }
fi

warnings=0
ok() { echo "  ok: $1"; }
warn() {
    echo "  warning: $1" >&2
    warnings=$((warnings + 1))
}

# The CI job names (.github/workflows/ci.yml) the ruleset requires. 15368 is GitHub Actions' app id.
required_checks=(
    "Static Checks - Linting"
    "Static Checks - Formatting"
    "Testing - Unit & Integration"
    "Build - Type Checking"
    "Testing - End-to-End"
    "Lint commit message"
)

echo "Configuring $repo"

echo "Repository settings"
args=(
    -X PATCH "repos/$repo" --silent
    -F has_wiki=false -F has_projects=false -F has_discussions=false -F has_issues=true
    -F allow_squash_merge=true -F allow_merge_commit=false -F allow_rebase_merge=false
    -F allow_auto_merge=true -F delete_branch_on_merge=true -F allow_update_branch=true
    -f squash_merge_commit_title=PR_TITLE -f squash_merge_commit_message=PR_BODY
)
[[ -n "$description" ]] && args+=(-f "description=$description")
[[ -n "$homepage" ]] && args+=(-f "homepage=$homepage")
gh api "${args[@]}"
ok "merge options, features${description:+, description}${homepage:+, homepage}"

echo "Actions"
# release-please opens its release PR with the workflow's token.
gh api -X PUT "repos/$repo/actions/permissions/workflow" --silent \
    -f default_workflow_permissions=write -F can_approve_pull_request_reviews=true
ok "workflows can write and open pull requests"

echo "Security"
try() {
    local label="$1"
    shift
    local out
    if out="$(gh api --silent "$@" 2>&1)"; then ok "$label"; else warn "$label: ${out//$'\n'/ }"; fi
}
try "vulnerability alerts" -X PUT "repos/$repo/vulnerability-alerts"
try "automated security fixes" -X PUT "repos/$repo/automated-security-fixes"
try "private vulnerability reporting" -X PUT "repos/$repo/private-vulnerability-reporting"
# Free for public repos; private ones need GitHub Secret Protection.
try "secret scanning and push protection" -X PATCH "repos/$repo" --input - <<'JSON'
{
    "security_and_analysis": {
        "secret_scanning": { "status": "enabled" },
        "secret_scanning_push_protection": { "status": "enabled" }
    }
}
JSON

echo "Branches"
default_branch="$(gh api "repos/$repo" --jq .default_branch)"
if gh api "repos/$repo/branches/live" --silent >/dev/null 2>&1; then
    ok "live exists"
else
    sha="$(gh api "repos/$repo/git/ref/heads/$default_branch" --jq .object.sha)"
    gh api -X POST "repos/$repo/git/refs" --silent -f ref=refs/heads/live -f sha="$sha"
    ok "created live from $default_branch"
fi

echo "Ruleset"
checks_json=""
for check in "${required_checks[@]}"; do
    checks_json+="${checks_json:+,}{\"context\": \"$check\", \"integration_id\": 15368}"
done
ruleset="$(
    cat <<JSON
{
    "name": "Default",
    "target": "branch",
    "enforcement": "active",
    "bypass_actors": [],
    "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },
    "rules": [
        { "type": "deletion" },
        { "type": "non_fast_forward" },
        {
            "type": "required_status_checks",
            "parameters": {
                "strict_required_status_checks_policy": false,
                "do_not_enforce_on_create": false,
                "required_status_checks": [$checks_json]
            }
        },
        { "type": "code_quality", "parameters": { "severity": "errors" } }
    ]
}
JSON
)"
# Rulesets need a public repo or GitHub Pro; on a private free repo the API answers 403.
if ruleset_id="$(gh api "repos/$repo/rulesets" --jq '.[] | select(.name == "Default") | .id' 2>&1)"; then
    if [[ -n "$ruleset_id" ]]; then
        try "updated ruleset Default (#$ruleset_id)" -X PUT "repos/$repo/rulesets/$ruleset_id" --input - <<<"$ruleset"
    else
        try "created ruleset Default" -X POST "repos/$repo/rulesets" --input - <<<"$ruleset"
    fi
else
    warn "rulesets unavailable (they need a public repo or GitHub Pro): ${ruleset_id//$'\n'/ }"
fi

echo "Labels"
# Dependabot labels its PRs javascript or github_actions; accessibility marks barriers in issues and PRs.
label() {
    if gh label create "$1" --repo "$repo" --color "$2" --description "$3" --force >/dev/null; then
        ok "$1"
    else
        warn "label $1"
    fi
}
label accessibility f143ab "Barrier affecting people with disabilities"
label javascript 168700 "Pull requests that update javascript code"
label github_actions 000000 "Pull requests that update GitHub Actions code"

echo
if [[ $warnings -gt 0 ]]; then
    echo "Done, with $warnings warning(s) above."
else
    echo "Done."
fi
