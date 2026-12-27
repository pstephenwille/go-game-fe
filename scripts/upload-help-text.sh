#!/usr/bin/env bash
# Gives Help (go-game-help-bot) the text it learns the site from, as ADR 0016 decides.
set -euo pipefail

stage="${1:?Usage: upload-help-text.sh <stage>}"
bucket="$(aws ssm get-parameter --name "/go-game/${stage}/help-bot/sources-bucket" \
  --query Parameter.Value --output text)"

folder="$(mktemp -d)"
trap 'rm -r "${folder}"' EXIT
node help-text/write-help-text-cli.ts "${folder}"

aws s3 sync "${folder}" "s3://${bucket}/site-tests" --only-show-errors
aws s3 sync "${folder}" "s3://${bucket}/site-tests" --only-show-errors --delete

echo "Uploaded the text about the site to ${bucket} for Help."
