#!/bin/sh
# Install Demucs (voice/accompaniment separation) in its own venv for lip-sync-edit's `sfx --separate`.
# About 2 GB (PyTorch). Ask the user before running it. Needs Python 3.10-3.12 (PyTorch has no wheels for newer).
# Usage: sh .agents/skills/lip-sync-edit/scripts/setup-demucs.sh [--check]
set -e
VENV="${DEMUCS_VENV:-$HOME/.cache/lip-sync-edit/demucs-venv}"
if [ "${1-}" = "--check" ]; then
  if [ -f /opt/homebrew/opt/expat/lib/libexpat.1.dylib ]; then DYLD_LIBRARY_PATH="/opt/homebrew/opt/expat/lib"; export DYLD_LIBRARY_PATH; fi
  if [ -x "$VENV/bin/python" ] && "$VENV/bin/python" -c "import demucs" 2>/dev/null; then echo "OK: demucs in $VENV"; exit 0; fi
  echo "Demucs not installed ($VENV)."; exit 1
fi
# Homebrew Python on macOS 26.0.x: pyexpat is built against a newer libexpat than the system's
# (Symbol not found: _XML_SetAllocTrackerActivationThreshold), so plistlib, platform.mac_ver() and pip all fail.
# Homebrew's own expat has the symbol: put it first. edit.mjs does the same when it runs Demucs.
if [ -f /opt/homebrew/opt/expat/lib/libexpat.1.dylib ]; then
  DYLD_LIBRARY_PATH="/opt/homebrew/opt/expat/lib${DYLD_LIBRARY_PATH:+:$DYLD_LIBRARY_PATH}"; export DYLD_LIBRARY_PATH
fi
PY=""
for c in python3.12 python3.11 python3.10; do
  if command -v "$c" >/dev/null 2>&1 && "$c" -c "import pyexpat" 2>/dev/null; then PY=$(command -v "$c"); break; fi
done
[ -n "$PY" ] || { echo "Need a working Python 3.10-3.12 (macOS: brew install python@3.12 expat). If it is installed, its pyexpat is broken: brew install expat." >&2; exit 1; }
mkdir -p "$(dirname "$VENV")"
"$PY" -m venv "$VENV"
"$VENV/bin/python" -m pip install --quiet --upgrade pip
"$VENV/bin/python" -m pip install --quiet demucs soundfile
"$VENV/bin/python" -c "import demucs; print('OK: demucs', demucs.__version__, 'in $VENV')"
