#!/bin/bash
# Runs a command in Linux with the browsers of Playwright: pnpm webkit '<command>'. WebKit on a Mac leaves graphics memory
# behind until the window system stops. In Docker it cannot.
#
# Git's files go into the volume `design-webkit`, changes included. Nothing comes back but the output. The rest of the
# container is read-only and has limits, so that a mistake cannot fill the disk or take the whole computer.
set -eu
cd "$(dirname "$0")/../.."

command=${1:-"pnpm test --project 'components (webkit)'"}
playwright=$(sed -n "s/^  playwright: //p" pnpm-workspace.yaml)
pnpm=$(sed -n 's/.*"packageManager": "pnpm@\([^"+]*\).*/\1/p' package.json)

# A deleted file can still be in the index.
git ls-files -z -co --exclude-standard |
  while IFS= read -r -d '' file; do [ -e "$file" ] && printf '%s\0' "$file"; done |
  COPYFILE_DISABLE=1 tar --null -T - -cf - |
  docker run -i --rm --name design-webkit --read-only --tmpfs /tmp:size=2g --shm-size 2g --memory 9g --cpus 4 \
    --pids-limit 4000 -e HOME=/w/home -e CI=1 -e PNPM="$pnpm" -e COMMAND="$command" -v design-webkit:/w \
    "mcr.microsoft.com/playwright:v$playwright-noble" bash -c '
      set -e
      mkdir -p /w/home /w/repo && cd /w/repo
      # What was deleted here must not stay there.
      find . -path "*/node_modules" -prune -o -type f -print0 | xargs -0 rm -f
      tar xf - --warning=no-unknown-keyword
      export npm_config_store_dir=/w/store PATH=/w/npm/bin:$PATH
      [ "$(pnpm --version 2>/dev/null)" = "$PNPM" ] || npm install --global --silent --prefix /w/npm "pnpm@$PNPM"
      pnpm install --frozen-lockfile >/tmp/install 2>&1 || { cat /tmp/install; exit 1; }
      eval "$COMMAND"'
