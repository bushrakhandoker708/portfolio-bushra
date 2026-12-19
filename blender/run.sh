#!/usr/bin/env bash
# bash blender/run.sh [--preview|--draft] <exhibit>...   builds each exhibit headless.
here="$(cd "$(dirname "$0")" && pwd)"; flag=""
[[ "$1" == --* ]] && { flag="$1"; shift; }
blender="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.2/blender.exe}"
for name in "$@"; do "$blender" -b --factory-startup --python-exit-code 1 -P "$here/exhibits/$name.py" -- $flag 2>&1 | grep --line-buffered -E "STILL|BAKED|DONE|Error|error|Traceback|File|line" ; done
