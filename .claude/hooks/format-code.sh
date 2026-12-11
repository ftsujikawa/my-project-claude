#!/bin/bash
# Auto-format code after Claude writes or edits a file
# Hook: PostToolUse (matcher: Write|Edit)
#
# Reads the target file path from stdin JSON and runs the appropriate formatter
# in-place on the file.
#
# Exit codes (Claude Code hook protocol):
#   0 - formatted, or nothing to do (unsupported type / formatter not installed)
#   1 - formatter failed; shown to the user as a non-blocking error. Not 2,
#       because a formatting failure should not block or redirect Claude.
#
# Compatible with: macOS, Linux, Windows (Git Bash)

log() {
  # stderr, so the message reaches Claude Code's hook output instead of the tool result
  echo "[format-code] $(date -u +%Y-%m-%dT%H:%M:%SZ) $*" >&2
}

# Run a formatter and surface its output on failure instead of discarding it.
run_formatter() {
  local output
  if ! output=$("$@" 2>&1); then
    log "ERROR: '$1' failed on $FILE_PATH"
    [ -n "$output" ] && echo "$output" >&2
    exit 1
  fi
}

skip() {
  log "skip: no formatter for $FILE_PATH ($1 not installed)"
  exit 0
}

# Read JSON input from stdin (Claude Code hook protocol)
INPUT=$(cat)

# Extract file_path using sed (compatible with all platforms, no jq dependency)
FILE_PATH=$(echo "$INPUT" | sed -n 's/.*"file_path"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' | head -1)

if [ -z "$FILE_PATH" ] || [ ! -f "$FILE_PATH" ]; then
  exit 0
fi

case "$FILE_PATH" in
  *.js|*.jsx|*.ts|*.tsx)
    command -v prettier &> /dev/null || skip prettier
    run_formatter prettier --write --log-level warn "$FILE_PATH"
    ;;
  *.py)
    # ruff first: it is what this repo's pre-commit uses, so formatting stays consistent
    if command -v ruff &> /dev/null; then
      run_formatter ruff format --quiet "$FILE_PATH"
    elif command -v black &> /dev/null; then
      run_formatter black --quiet "$FILE_PATH"
    else
      skip "ruff/black"
    fi
    ;;
  *.go)
    command -v gofmt &> /dev/null || skip gofmt
    run_formatter gofmt -w "$FILE_PATH"
    ;;
  *.rs)
    command -v rustfmt &> /dev/null || skip rustfmt
    run_formatter rustfmt "$FILE_PATH"
    ;;
  *.java)
    command -v google-java-format &> /dev/null || skip google-java-format
    run_formatter google-java-format -i "$FILE_PATH"
    ;;
esac

exit 0
