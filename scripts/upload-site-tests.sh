#!/usr/bin/env bash
# Gives Help (go-game-help-bot) the tests it learns the site from, as ADR 0016 decides.
set -euo pipefail

stage="${1:?Usage: upload-site-tests.sh <stage>}"
bucket="$(aws ssm get-parameter --name "/go-game/${stage}/help-bot/sources-bucket" \
  --query Parameter.Value --output text)"

for folder in test e2e; do
  aws s3 sync "${folder}" "s3://${bucket}/site-tests/${folder}" --delete --only-show-errors \
    --exclude "*" --include "*.ts" --include "*.tsx" --exclude "node_modules/*"
done

echo "Uploaded the site's tests to ${bucket} for Help."
