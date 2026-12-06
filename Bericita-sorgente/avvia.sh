#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
python3 worker/build.py --originali
exec node locale.mjs
