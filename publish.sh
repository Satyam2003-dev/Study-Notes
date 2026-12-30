#!/bin/bash
# Puts the notes online, but only if the address asks for a login.
# Run it from Terminal:   bash ~/"My Notes"/publish.sh
# Take the site offline:  cd ~/"My Notes" && npx wrangler@latest deploy

cd "$(dirname "$0")" || exit 1
name=my-notes-library
memory=.live-address
temp=$(mktemp -d) || exit 1

# deploy_with FOLDER: publish FOLDER at the public address and remember that address.
deploy_with() {
  printf '{ "name": "%s", "compatibility_date": "2026-12-30", "workers_dev": true, "preview_urls": false, "assets": { "directory": "%s" } }\n' "$name" "$1" > "$temp/wrangler.jsonc"
  WRANGLER_OUTPUT_FILE_PATH="$temp/result" npx --yes wrangler@latest deploy --config "$temp/wrangler.jsonc" || return 1
  local found
  found=$(grep -oE 'https://[A-Za-z0-9.-]+\.workers\.dev' "$temp/result" | tail -1)
  [ -n "$found" ] && echo "$found" > "$memory"
  [ -s "$memory" ]
}

# asks_login URL: true when a visitor who isn't signed in is sent to the Cloudflare login page.
asks_login() {
  curl -s -o /dev/null --max-time 20 -w '%{http_code} %{redirect_url}' "$1" | grep -qE '^30[1-8] https://[A-Za-z0-9-]+\.cloudflareaccess\.com/'
}
wait_login() {
  local try
  for try in 1 2 3 4 5 6 7 8; do asks_login "$1" && return 0; sleep "${PAUSE:-8}"; done
  return 1
}
offline() {
  npx --yes wrangler@latest deploy --config wrangler.jsonc && return 0
  echo; echo "WARNING: the site could not be taken offline. In Cloudflare open Workers & Pages > $name > Settings and turn off workers.dev."
  exit 1
}

if ! { [ -s "$memory" ] && asks_login "$(cat "$memory")/"; }; then
  echo "Step 1 of 2: checking the login with an empty page. Your notes are not online yet."
  mkdir "$temp/empty"
  echo '<!DOCTYPE html><title>Not ready</title><p>Nothing here yet.</p>' > "$temp/empty/index.html"
  deploy_with "$temp/empty" || { echo; echo "STOPPED: Cloudflare did not accept the test page. Your notes are not online. Copy the error above to Claude."; exit 1; }
  if ! wait_login "$(cat "$memory")/"; then
    offline
    echo; echo "STOPPED: the address does not ask for a login, so your notes were not published."
    echo "In Cloudflare open Workers & Pages > $name > Access, choose \"All traffic\", apply it, and run this again."
    exit 1
  fi
fi

echo "The login works. Step 2 of 2: publishing your notes."
deploy_with "$PWD" || { echo; echo "STOPPED: the notes were not published. Copy the error above to Claude."; exit 1; }
address=$(cat "$memory")
if wait_login "$address/" && wait_login "$address/notes/Linux/index.html"; then
  echo; echo "DONE. Your notes are online and ask for a login: $address"
else
  offline
  echo; echo "STOPPED: the login could not be confirmed, so the site was taken offline again. Copy this to Claude."
  exit 1
fi
