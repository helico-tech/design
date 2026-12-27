#!/bin/bash
# Runs a command when no other one started by this script is running, in any worktree of this Mac. Whole test suites of
# several agents at once take the entire computer, and tests then fail for want of time.
#
# A few files of component tests go straight on. The lock goes away with its process, also after a crash.
set -eu
for part in "$@"; do
  case $part in components/* | tools/*) exec "$@" ;; esac
done
# Linux in Docker and on GitHub has a computer of its own, and no `lockf`.
if [ "$(uname)" != Darwin ]; then exec "$@"; fi
lock=/tmp/design-tests.lock
if ! lockf -k -t 0 "$lock" true 2>/dev/null; then
  echo "Waiting until another test run on this Mac is done. This can take 30 minutes: do not start it again." >&2
fi
exec lockf -k "$lock" "$@"
