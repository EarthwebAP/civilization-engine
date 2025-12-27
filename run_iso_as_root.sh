#!/bin/sh
set -euo pipefail

TARGET_DIR="/home/daveswo/glyph-os-prototype/glyphos-handoff-20251204/freebsd"

if [ "$(id -u)" != "0" ]; then
  echo "Run this script as root (sudo) or from a root shell." >&2
  exit 1
fi

if [ ! -d "$TARGET_DIR" ]; then
  echo "Directory not found: $TARGET_DIR" >&2
  exit 1
fi

export DEBIAN_FRONTEND=noninteractive

# Install ISO tooling using the available package manager
if command -v apt-get >/dev/null 2>&1; then
  apt-get update
  apt-get install -y xorriso genisoimage
elif command -v yum >/dev/null 2>&1; then
  yum install -y xorriso genisoimage || yum install -y genisoimage xorriso
elif command -v apk >/dev/null 2>&1; then
  apk add --no-cache xorriso genisoimage
else
  echo "No supported package manager found; please install xorriso or genisoimage manually." >&2
  exit 1
fi

# Run the CI ISO generator as root
cd "$TARGET_DIR"
export SCRIPT_DIR="$(pwd)"

# Run generator (cleans, builds, and runs smoke tests)
bash ./ci/generate_iso.sh --clean --smoke-test

echo "ISO generation script finished. Check dist/ and logs/ for artifacts and reports."
