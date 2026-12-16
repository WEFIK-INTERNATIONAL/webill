#!/usr/bin/env bash
# WEBILL — Unix backup.
set -e
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
DATA_DIR="${WEBILL_HOME:-$SCRIPT_DIR}/data"   # WEBILL_HOME: the .deb / AppImage keep data outside the app
# The folder WEBILL writes backups to. An install that predates the WEBILL name
# already has backups in the old folder, so keep using that one when it exists:
# a rename must not scatter someone's backups across two places.
BACKUPS_HOME="$HOME/Documents/WEBILL Backups"
[ -d "$HOME/Documents/FreeGSTBill Backups" ] && BACKUPS_HOME="$HOME/Documents/FreeGSTBill Backups"

if [ ! -d "$DATA_DIR" ]; then
  echo "  No data folder found — nothing to back up."
  exit 0
fi

mkdir -p "$BACKUPS_HOME"
STAMP=$(date +'%Y-%m-%d_%H-%M-%S')
OUT="$BACKUPS_HOME/backup-$STAMP.zip"

echo ""
echo "  Saving to: $BACKUPS_HOME"
# v1.10.90 (ERR-121) - only the books: the daily copies in data/backups made the
# ZIP up to 30 times bigger, and phone-access holds this computer's private key.
# The same list as server.js NOT_BACKED_UP.
( cd "$DATA_DIR" && zip -qr "$OUT" . -x 'backups/*' 'phone-access/*' errors.log port.txt server.lock )

SIZE=$(du -h "$OUT" | cut -f1)
echo ""
echo "  ✅ Backup created — $SIZE"
echo "  Saved: $OUT"

# Open the folder in the OS file manager (the app shows the place itself).
if [ -n "$WEBILL_FROM_APP" ]; then :
elif command -v open >/dev/null 2>&1; then open "$BACKUPS_HOME"
elif command -v xdg-open >/dev/null 2>&1; then xdg-open "$BACKUPS_HOME"
fi
