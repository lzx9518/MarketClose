#!/bin/zsh
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
URL=http://127.0.0.1:4387
if curl -fsS "$URL/api/config" 2>/dev/null | grep -q '"studio":true'; then
  open "$URL"
  exit
fi
if ! command -v node >/dev/null; then
  open web/index.html
  exit
fi
unset PORT
node --env-file-if-exists=.env server.js &
pid=$!
trap 'kill $pid 2>/dev/null' EXIT
for i in {1..30}; do
  if curl -fsS "$URL/api/config" 2>/dev/null | grep -q '"studio":true'; then
    open "$URL"
    echo '保持该窗口开启。按 Control + C 停止本地服务。'
    wait $pid
    exit
  fi
  sleep .15
done
echo '未连接到本地服务，打开离线版。'
open web/index.html
