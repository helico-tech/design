#!/bin/zsh
# Usage: ./run.sh [all|colors|typography|metrics|materials|controls [filter]|windows|transient|legacy]
# Reads the system, writes only to ./output and ./.build. Changes no settings and needs no permissions.
set -euo pipefail
cd "${0:A:h}"
mkdir -p .build
export TZ=UTC
loc=(-AppleLocale en_US -AppleLanguages "(en)")   # argument domain: this process only
out=output; bin=.build/native-reference

swiftc -O Sources/*.swift -o $bin
sdk=$(xcrun --show-sdk-version)
mode=${1:-all}

case $mode in
  all)
    rm -rf $out; mkdir -p $out
    for m in colors typography metrics materials controls windows transient; do echo "== $m"; $bin $out $m "" $loc; done
    # accent variants (AppleAccentColor values as used by System Settings)
    for a in blue:4 purple:5 pink:6 red:0 orange:1 yellow:2 green:3 graphite:-1; do $bin $out accent ${a%%:*} ${a##*:}; done
    $bin $out manifest $sdk
    ;;
  legacy)
    # Same sources, but the binary claims the macOS 15 SDK, so AppKit draws its pre-Liquid-Glass style.
    swiftc -O Sources/*.swift -Xlinker -platform_version -Xlinker macos -Xlinker 26.0 -Xlinker 15.0 -o $bin-sdk15
    for m in metrics controls windows; do echo "== legacy $m"; $bin-sdk15 $out/legacy-sdk15 $m "" $loc; done
    $bin-sdk15 $out/legacy-sdk15 manifest 15.0
    ;;
  *) $bin $out $mode "${2:-}" $loc ;;
esac
