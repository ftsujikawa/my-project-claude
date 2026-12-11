#!/bin/bash
# Behavior tests for .claude/hooks/format-code.sh
# Usage: bash tests/hooks/format-code.test.sh

set -u

ROOT=$(cd "$(dirname "$0")/../.." && pwd)
HOOK="$ROOT/.claude/hooks/format-code.sh"
WORK=$(mktemp -d)
BIN="$WORK/bin"
mkdir -p "$BIN"
trap 'rm -rf "$WORK"' EXIT

PASS=0
FAIL=0

# assert <name> <command...>: passes when the command succeeds
assert() {
  local name=$1
  shift
  if "$@"; then
    PASS=$((PASS + 1)); echo "ok   - $name"
  else
    FAIL=$((FAIL + 1)); echo "FAIL - $name"
  fi
}

# Run the hook with a stub-only PATH so results don't depend on what is installed.
run_hook() {
  local file=$1
  printf '{"tool_name":"Write","tool_input":{"file_path":"%s"}}' "$file" \
    | PATH="$BIN:/usr/bin:/bin" "$HOOK" 2>"$WORK/stderr"
}

stub() {
  printf '#!/bin/bash\n%s\n' "$2" > "$BIN/$1"
  chmod +x "$BIN/$1"
}

reset_stubs() { rm -f "$BIN"/*; }

not() { ! "$@"; }

# --- Python: ruff is preferred over black ---
reset_stubs
stub ruff 'echo "ruff $*" >> "'"$WORK"'/calls"'
stub black 'echo "black $*" >> "'"$WORK"'/calls"'
touch "$WORK/a.py"; : > "$WORK/calls"
run_hook "$WORK/a.py"; code=$?
assert "py: exit 0 on success" [ "$code" -eq 0 ]
assert "py: uses ruff format" grep -q "^ruff format" "$WORK/calls"
assert "py: does not call black when ruff exists" not grep -q "^black" "$WORK/calls"

# --- Python: falls back to black ---
reset_stubs
stub black 'echo "black $*" >> "'"$WORK"'/calls"'
: > "$WORK/calls"
run_hook "$WORK/a.py"; code=$?
assert "py: falls back to black" grep -q "^black" "$WORK/calls"

# --- No formatter installed: skip quietly with a log line ---
reset_stubs
run_hook "$WORK/a.py"; code=$?
assert "missing formatter: exit 0" [ "$code" -eq 0 ]
assert "missing formatter: logs skip to stderr" grep -q "skip" "$WORK/stderr"

# --- Formatter failure: reported, not swallowed ---
reset_stubs
stub prettier 'echo "SyntaxError: Unexpected token" >&2; exit 2'
touch "$WORK/a.ts"
run_hook "$WORK/a.ts"; code=$?
assert "failure: exit 1 (non-blocking error)" [ "$code" -eq 1 ]
assert "failure: includes formatter output" grep -q "SyntaxError" "$WORK/stderr"
assert "failure: includes file path" grep -q "a.ts" "$WORK/stderr"
assert "failure: has timestamped prefix" \
  grep -Eq '^\[format-code\] [0-9]{4}-[0-9]{2}-[0-9]{2}T' "$WORK/stderr"

# --- Unrelated / missing input ---
run_hook "$WORK/a.unknown"; code=$?
assert "unknown extension: exit 0" [ "$code" -eq 0 ]
run_hook "$WORK/does-not-exist.ts"; code=$?
assert "missing file: exit 0" [ "$code" -eq 0 ]

echo "---"
echo "passed: $PASS, failed: $FAIL"
[ "$FAIL" -eq 0 ]
