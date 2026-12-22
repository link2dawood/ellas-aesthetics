'use strict';
const fs = require('node:fs');
const {spawnSync} = require('node:child_process');
if (process.env.BOOKING_EMAIL_ENABLED !== '1') {
  process.stdout.write('Booking mail disabled.\n');
} else {
  try {
    let ca;
    if (!process.env.BOOKING_BRIDGE_URL) {
      const caPath = process.env.BOOKING_DATABASE_CA_PATH;
    if (!caPath || !caPath.startsWith('/')) throw Error();
    const cert = fs.lstatSync(caPath);
    if (!cert.isFile() || cert.uid !== process.getuid() || (cert.mode & 0o077) || cert.size > 65536) throw Error();
    ca = fs.readFileSync(caPath,'utf8');
    if (!ca.includes('-----BEGIN CERTIFICATE-----')) throw Error();
    }
    const {status} = spawnSync(process.execPath,[require.resolve('./booking-email-worker.cjs')],{
      env:ca ? {...process.env,BOOKING_DATABASE_CA_PEM:ca} : process.env,stdio:'inherit',cwd:__dirname,timeout:180000,
    });
    process.exitCode = status === 0 ? 0 : 1;
  } catch {
    process.stderr.write('Private mail worker configuration could not be verified.\n');
    process.exitCode = 1;
  }
}
