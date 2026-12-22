#!/bin/sh
set -eu
umask 077
SRC=$(CDPATH= cd -P -- "$(dirname -- "$0")" && pwd)
ROOT=$(CDPATH= cd -P -- "$SRC/../.." && pwd)
DEST="${HOME:?}/.ellas-booking-mail"
NODE_DIR=/opt/alt/alt-nodejs22/root/usr/bin
# Validate source bytes before installation. The bootstrap validates this script itself.
cd "$ROOT"
sha256sum -c <<'CHECKSUMS'
38b7a57aec67cf02c95011aca3e24c991be84ce2b4c2eb790b004052010df4f0  scripts/booking-email-worker.cjs
f05ed3a216485e6486ce65a22b7eacdf3123f1e7d6d5e8ef130b89757192ec28  scripts/booking-mail-cpanel-launch.cjs
205df48e35cff4454c2751af374fcd9a9838ac6f68a57e2b10570a6af13c5e9c  scripts/booking-mail-https-client.cjs
4e1e6e74d0fb968fc4139a9ad48cadb95e28435b555822f47ef2fdfdf59b9af2  deploy/booking-mail/package.json
b970a8cbee62539bb2aff5a93aed93721380c7c2fa1d8c0298d408757115fd5c  deploy/booking-mail/package-lock.json
372b2b4cf26b0c4debcbdd668d0e26a9a94aeb1c1b0d6ecbbbb2aec0508d948c  deploy/booking-mail/run.sh
b445a8e3003b46f91f1b3284f5d2c6225dbce6de6c5b79419235a2d93f319195  deploy/booking-mail/env.example
CHECKSUMS
test ! -e "$DEST" && test ! -L "$DEST" || { printf "%s\n" "Destination exists; nothing changed." >&2; exit 1; }
test -x "$NODE_DIR/node" && test -x "$NODE_DIR/npm" || exit 1
test "$("$NODE_DIR/node" -p 'process.versions.node.split(".")[0]')" = 22
unset NODE_OPTIONS NODE_PATH
WORK=$(mktemp -d "${HOME}/.ellas-booking-mail.install.XXXXXX")
trap 'rm -rf -- "$WORK"' EXIT
trap 'exit 1' HUP INT TERM
cp "$SRC"/package.json "$SRC"/package-lock.json "$SRC"/run.sh "$WORK/"
cp "$SRC/env.example" "$WORK/booking.env"
cp "$ROOT/scripts/booking-email-worker.cjs" "$ROOT/scripts/booking-mail-https-client.cjs" "$WORK/"
cp "$ROOT/scripts/booking-mail-cpanel-launch.cjs" "$WORK/run.cjs"
chmod 0700 "$WORK" "$WORK/run.sh"
chmod 0600 "$WORK/booking.env"
(
 cd "$WORK"
 PATH="$NODE_DIR:$PATH" "$NODE_DIR/npm" ci --omit=dev --ignore-scripts --no-audit --no-fund
 ./run.sh
)
# GNU mv -T prevents moving into an unexpectedly created target directory.
mv -nT -- "$WORK" "$DEST"
test ! -d "$WORK"
printf '%s\n' 'Private runtime installed with booking mail disabled; no cron was created.'
