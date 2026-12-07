#!/usr/bin/env bash
# Restarts the chain if it stops making blocks. Anvil mines every 2 seconds, so 12 seconds with no
# new block (or no answer at all) means it is stuck, not slow. Run every minute by stokvel-watchdog.timer.
set -uo pipefail
RPC=http://127.0.0.1:8545
head() { curl -s -m 4 -H 'content-type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"eth_blockNumber"}' $RPC | sed -n 's/.*"result":"\(0x[0-9a-f]*\)".*/\1/p'; }

systemctl is-active -q stokvel-anvil || exit 0          # stopped on purpose (reset, arm): not ours to start
since=$(systemctl show stokvel-anvil -p ActiveEnterTimestampMonotonic --value)
now=$(awk '{print int($1*1000000)}' /proc/uptime)
(( now - since < 90000000 )) && exit 0                  # still loading its state file after a start

a=$(head); sleep 12; b=$(head)
if [[ -n $a && -n $b && $a != "$b" ]]; then exit 0; fi
echo "chain stuck (block $a -> $b): restarting stokvel-anvil"
systemctl restart stokvel-anvil
