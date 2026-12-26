#!/usr/bin/env bash
# Manual operator-only action. No session creation, world cycle, model invocation,
# resident decision, campaign dispatch, or request to any other host.
set -euo pipefail
umask 077
test -n "${TOKEN:-}" || { echo "Sherlock bearer unavailable"; exit 1; }
scratch="$(mktemp -d)"
trap 'rm -rf -- "$scratch"' EXIT
printf 'Authorization: Bearer %s\n' "$TOKEN" > "$scratch/authorization"
unset TOKEN
readonly session_id=19de2707-4ec2-4aa2-ac15-c5b5669549b3
readonly base=https://blacklace-sherlock.benoitlubert.workers.dev
readonly endpoint="$base/api/sherlock/sessions/$session_id"
readonly mission="$endpoint/narrative?scope=public"

# Token stays in an owner-readable header file, not args, stdout or artifacts.
# No redirects or automatic retries (especially no second POST).
auth(){
  curl --fail --silent --show-error --proto '=https' --max-time 30 \
    --request "$1" --header "@$scratch/authorization" "$2" > "$3"
}
read_session(){
  auth GET "$endpoint" "$scratch/session.json"
  jq -e --arg id "$session_id" '
    . as $s |
    ($s.sessionId == $id) and
    ($s.state.cycle | type == "number" and . >= 1 and floor == .) and
    ($s.state.characters.natasha.id == "natasha") and ($s.state.characters.marty.id == "marty") and
    any($s.decisions[]?;
      . as $d |
      ($d.source == "octopus") and ($d.operationId | type == "string" and length > 0) and
      ($d.actorId == $d.action.actor) and ($d.cycle <= $s.state.cycle) and
      any($s.events[]?;
        .cycle == $d.cycle and .actor == $d.actorId and
        ((.type == "character.moved" and $d.action.kind == "move" and .to == $d.action.to) or
         (.type == "character.waited" and $d.action.kind == "wait" and .occupation == $d.action.occupation))
      )
    )
  ' "$scratch/session.json" > /dev/null
}
read_feed(){
  curl --fail --silent --show-error --proto '=https' --max-time 30 --request GET \
    --header 'Origin: https://benoitlub.github.io' "$base/api/sherlock/public-feed" > "$scratch/feed.json"
  jq -e --slurpfile previous "$scratch/session.json" '
    (.world.cycle | type == "number" and floor == .) and
    (.world.cycle >= $previous[0].state.cycle) and
    (.residents | type == "array") and
    any(.residents[]; .id == "natasha") and any(.residents[]; .id == "marty") and
    (has("sessionId") | not) and (has("decisions") | not) and
    (has("record") | not) and (has("progress") | not) and (has("preparedBrief") | not)
  ' "$scratch/feed.json" > /dev/null
}
validate_scope(){
  jq -e --arg id "$session_id" '.scope == "public" and .sessionId == $id' "$1" > /dev/null
}
validate_offer(){
  validate_scope "$1"
  jq -e '
    .mission.id == "frunch-drinks-sitcom-v1" and .mission.sponsor == "Frunch Drinks" and
    .mission.signature == "Soyez flex et feuch, buvez du frunch" and
    .mission.relay == {"carrier":"natasha","recipient":"marty","pickupScene":"natasha-loft"} and
    ([.mission.roles[] | {actor,letterAt}] == [{"actor":"natasha","letterAt":"natasha-loft"},{"actor":"marty","letterAt":"marty-studio"}]) and
    .offerSource == "authored-fiction" and .delivery == "physical-letter-fiction" and
    .handoffDispatched == false and
    (.record.offeredAtCycle | type == "number" and . >= 0 and floor == .) and
    (.record.entries | type == "array") and
    (.progress.statuses | keys == ["marty","natasha"]) and
    all(.progress.statuses[]; . == "pending" or . == "postponed" or . == "accepted" or . == "refused") and
    (.progress.relay | type == "object")
  ' "$1" > /dev/null
}
expected_props(){
  jq -c '
    (if .progress.statuses.natasha == "pending" then [{"scene":"natasha-loft","kind":"frunch-letter","recipient":"natasha"}] else [] end) +
    (if .progress.relay.pickedUpCycle == null and .progress.statuses.marty == "pending" then [{"scene":"natasha-loft","kind":"frunch-letter","recipient":"marty"}] else [] end)
    | sort_by(.recipient)
  ' "$1"
}

# Existing authenticated session, public projection and server-verified public
# scope must all be readable BEFORE any write. The feature may be deployed later.
read_session
read_feed
auth GET "$mission" "$scratch/offer.json"
mode=existing
validate_scope "$scratch/offer.json"
if jq -e 'type == "object" and keys == ["scope","sessionId","status"] and .status == "not-offered"' "$scratch/offer.json" >/dev/null; then
  jq -e '(.sceneProps // []) == []' "$scratch/feed.json" >/dev/null
  echo "Verified configured public session; no existing Frunch offer. Depositing authored letters only."
  # Idempotent backend INSERT ON CONFLICT; the caller attempts POST at most once.
  if ! auth POST "$mission" "$scratch/offer.json"; then
    echo "Offer write not confirmed. Read the same offer before a later manual retry." >&2
    exit 1
  fi
  mode=deposited
fi
validate_offer "$scratch/offer.json"
offered_cycle="$(jq -er '.record.offeredAtCycle' "$scratch/offer.json")"
readonly offered_cycle

# A normal independently scheduled world turn could run during GETs. Retry
# GET-only verification once if props differ; never repeat the write.
for attempt in 1 2; do
  read_session
  auth GET "$mission" "$scratch/reread.json"
  validate_offer "$scratch/reread.json"
  jq -e --argjson cycle "$offered_cycle" '.record.offeredAtCycle == $cycle' "$scratch/reread.json" >/dev/null
  jq -e --argjson cycle "$offered_cycle" '.state.cycle >= $cycle' "$scratch/session.json" >/dev/null
  read_feed
  expected="$(expected_props "$scratch/reread.json")"
  if jq -e --argjson expected "$expected" '(.sceneProps | type == "array") and ((.sceneProps | sort_by(.recipient)) == $expected)' "$scratch/feed.json" >/dev/null; then
    count="$(jq -er '.sceneProps | length' "$scratch/feed.json")"
    echo "PASS: authored offer ${mode}; GET verified persistent offer and ${count} current scene prop(s). No world cycle or resident decision requested; no campaign sent."
    exit 0
  fi
  sleep 1
done
echo "Offer was not re-verified against the public scene props. Read-only checks required; no second write was attempted." >&2
exit 1
