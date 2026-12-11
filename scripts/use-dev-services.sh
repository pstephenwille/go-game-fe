#!/usr/bin/env bash
set -euo pipefail

published() {
  aws ssm get-parameter --region us-east-1 --name "/go-game/dev/$1" --query Parameter.Value --output text
}

players_api_url="$(published players/api-url)"
gameplay_api_url="$(published gameplay/api-url)"
gameplay_websocket_url="$(published gameplay/websocket-url)"
alert_public_key="$(published gameplay/alert-public-key)"
user_pool_id="$(published players/user-pool-id)"
web_client_id="$(published players/web-client-id)"

cat > "$(dirname "${BASH_SOURCE[0]}")/../.env.local" <<SETTINGS
VITE_PLAYERS_API_URL=${players_api_url%/}
VITE_GAMEPLAY_API_URL=${gameplay_api_url%/}
VITE_GAMEPLAY_WEBSOCKET_URL='${gameplay_websocket_url//\$/\\\$}'
VITE_ALERT_PUBLIC_KEY=${alert_public_key}
VITE_USER_POOL_ID=${user_pool_id}
VITE_WEB_CLIENT_ID=${web_client_id}
SETTINGS
