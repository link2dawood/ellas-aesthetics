#!/bin/sh
set -eu
umask 077
DIR=$(CDPATH= cd -P -- "$(dirname -- "$0")" && pwd)
cd "$DIR"
test "$(stat -c '%a:%u' .)" = "700:$(id -u)"
test -f booking.env && test ! -L booking.env || exit 1
test "$(stat -c '%a:%u' booking.env)" = "600:$(id -u)"
exec /usr/bin/env -i PATH=/usr/bin:/bin /usr/bin/flock -n -E 0 "$DIR/worker.lock" /opt/alt/alt-nodejs22/root/usr/bin/node --env-file="$DIR/booking.env" "$DIR/run.cjs"
