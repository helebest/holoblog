#!/usr/bin/env bash
# Squash-merge same-repo, non-draft PRs that target main, carry the automerge
# label, have all checks green, and have no unresolved review threads.
# DRY_RUN=1 prints the decision without merging.
set -euo pipefail

REPO="${REPO:-${GITHUB_REPOSITORY:?set REPO or GITHUB_REPOSITORY}}"
DRY_RUN="${DRY_RUN:-0}"
ONLY_PR="${ONLY_PR:-}"
# If set, only PRs whose current head equals this SHA are considered.
# Used so a workflow event about commit A cannot merge a later commit B.
EXPECTED_SHA="${EXPECTED_SHA:-}"

need_cmd() { command -v "$1" >/dev/null 2>&1 || { echo "missing $1" >&2; exit 2; }; }
need_cmd gh
need_cmd jq

echo "automerge: repo=$REPO dry_run=$DRY_RUN only_pr=${ONLY_PR:-all} expected_sha=${EXPECTED_SHA:-}"

list_candidates() {
  if [[ -n "$ONLY_PR" ]]; then
    printf '%s\n' "$ONLY_PR"
    return
  fi
  gh pr list --repo "$REPO" --base main --state open --label automerge --json number --jq '.[].number'
}

pr_graphql() {
  local number="$1"
  gh api graphql -f query='
    query($owner:String!,$name:String!,$number:Int!) {
      repository(owner:$owner, name:$name) {
        pullRequest(number:$number) {
          number
          title
          isDraft
          state
          isCrossRepository
          headRefOid
          baseRefName
          headRepository { nameWithOwner }
          baseRepository { nameWithOwner }
          labels(first:50) { nodes { name } }
          reviewThreads(first:100) { nodes { isResolved } }
        }
      }
    }
  ' -F owner="${REPO%/*}" -F name="${REPO#*/}" -F number="$number" \
    --jq '.data.repository.pullRequest'
}

is_fork_pr() {
  local json="$1"
  local is_cross head_repo base_repo
  is_cross=$(jq -r '.isCrossRepository' <<<"$json")
  head_repo=$(jq -r '.headRepository.nameWithOwner // empty' <<<"$json")
  base_repo=$(jq -r '.baseRepository.nameWithOwner // empty' <<<"$json")
  [[ "$is_cross" == "true" || -z "$head_repo" || "$head_repo" != "$base_repo" || "$base_repo" != "$REPO" ]]
}

has_automerge_label() {
  jq -e '.labels.nodes[] | select(.name == "automerge")' <<<"$1" >/dev/null
}

any_unresolved_threads() {
  jq -e '[.reviewThreads.nodes[] | select(.isResolved == false)] | length > 0' <<<"$1" >/dev/null
}

# Prints blocking check lines to stdout; empty means all green.
checks_blocking() {
  local number="$1"
  local json buckets
  json=$(gh pr checks "$number" --repo "$REPO" --json name,bucket,state 2>/dev/null || true)
  if [[ -z "$json" || "$json" == "[]" ]]; then
    echo "no checks reported yet"
    return
  fi
  buckets=$(jq -r '.[] | "\(.name)\t\(.bucket // .state)"' <<<"$json")
  while IFS=$'\t' read -r name bucket; do
    [[ -z "$name" ]] && continue
    case "$bucket" in
      pass|skipping|skip|skipped|neutral|SUCCESS|SKIPPED|NEUTRAL) ;;
      pending|queued|in_progress|expected|PENDING)
        echo "pending check: $name ($bucket)"
        ;;
      *)
        echo "check not green: $name ($bucket)"
        ;;
    esac
  done <<<"$buckets"
}

decided=0
merged=0
skipped=0
blocked=0

while IFS= read -r number; do
  [[ -z "$number" ]] && continue
  decided=$((decided + 1))
  echo "----- PR #${number} -----"
  pr=$(pr_graphql "$number")
  if [[ -z "$pr" || "$pr" == "null" ]]; then
    echo "skip: PR not found"
    skipped=$((skipped + 1))
    continue
  fi
  echo "$pr" | jq -r '"state=\(.state) draft=\(.isDraft) base=\(.baseRefName) head=\(.headRefOid) cross=\(.isCrossRepository)"'

  if [[ "$(jq -r '.state' <<<"$pr")" != "OPEN" ]]; then
    echo "skip: not open"; skipped=$((skipped + 1)); continue
  fi
  if [[ "$(jq -r '.isDraft' <<<"$pr")" == "true" ]]; then
    echo "skip: draft"; skipped=$((skipped + 1)); continue
  fi
  if [[ "$(jq -r '.baseRefName' <<<"$pr")" != "main" ]]; then
    echo "skip: base is not main"; skipped=$((skipped + 1)); continue
  fi
  if is_fork_pr "$pr"; then
    echo "skip: fork / cross-repository PR"; skipped=$((skipped + 1)); continue
  fi
  if ! has_automerge_label "$pr"; then
    echo "skip: no automerge label"; skipped=$((skipped + 1)); continue
  fi

  head=$(jq -r '.headRefOid' <<<"$pr")
  if [[ -n "$EXPECTED_SHA" && "$EXPECTED_SHA" != "$head" ]]; then
    echo "skip: event SHA $EXPECTED_SHA is not this PR head $head"
    skipped=$((skipped + 1))
    continue
  fi

  if any_unresolved_threads "$pr"; then
    echo "block: unresolved review threads remain; not merging"
    blocked=$((blocked + 1))
    continue
  fi

  blocking=$(checks_blocking "$number" || true)
  if [[ -n "$blocking" ]]; then
    echo "block: checks not all green:"
    printf '%s\n' "$blocking"
    blocked=$((blocked + 1))
    continue
  fi

  echo "decision: squash merge PR #${number} at $head and delete branch"
  if [[ "$DRY_RUN" == "1" ]]; then
    echo "dry-run: not merging"
    merged=$((merged + 1))
    continue
  fi
  gh pr merge "$number" --repo "$REPO" --squash --delete-branch --match-head-commit "$head"
  echo "merged PR #${number}"
  merged=$((merged + 1))
done < <(list_candidates)

echo "automerge summary: considered=$decided merged_or_dry=$merged skipped=$skipped blocked=$blocked"
