#!/bin/bash

# baby-tip cron setup
# 새벽 4시: 꿀팁 생성
# 아침 9시: 텔레그램 발송

NODE=$(which node)
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
GENERATE="$SCRIPT_DIR/src/generate.js"
SEND="$SCRIPT_DIR/src/send.js"
LOG_DIR="$SCRIPT_DIR/data"

if [ -z "$NODE" ]; then
  echo "Error: node not found in PATH"
  exit 1
fi

mkdir -p "$LOG_DIR"

(crontab -l 2>/dev/null | grep -v 'baby-tip'; \
 echo "0 4 * * * $NODE $GENERATE >> $LOG_DIR/generate.log 2>&1  # baby-tip"; \
 echo "0 9 * * * $NODE $SEND >> $LOG_DIR/send.log 2>&1  # baby-tip" \
) | crontab -

echo "Cron jobs registered:"
crontab -l | grep baby-tip
