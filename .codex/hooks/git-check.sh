#!/bin/bash
CMD=$(echo "${CLAUDE_TOOL_INPUT:-}" | jq -r '.command') 

# --no-verify禁止
if echo "$CMD" | grep -q "\-\-no\-verify"; then
  echo "Error: Skipping hooks is not allowed"
  exit 1
fi

# main/masterへのforce push禁止
if echo "$CMD" | grep -qE "git push.*main.*\-\-force"; then
  echo "Error: Force push to main is prohibited"
  exit 1
fi

exit 0
