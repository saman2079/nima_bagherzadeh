// Usage: npm run admin:hash -- "your password"
// Prints a value for the ADMIN_PASSWORD_HASH env var.
import { randomBytes, scrypt } from "node:crypto";

const password = process.argv[2];
if (!password || password.length < 8) {
  console.error('Usage: npm run admin:hash -- "password (min 8 chars)"');
  process.exit(1);
}
const N = 16384, r = 8, p = 1;
const salt = randomBytes(16);
scrypt(password, salt, 64, { N, r, p, maxmem: 256 * 1024 * 1024 }, (err, key) => {
  if (err) throw err;
  console.log(`scrypt:${N}:${r}:${p}:${salt.toString("base64url")}:${key.toString("base64url")}`);
});
