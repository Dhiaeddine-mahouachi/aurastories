#!/usr/bin/env node
// Produce an ADMIN_PASSWORD_HASH for `wrangler secret put ADMIN_PASSWORD_HASH`.
// Usage: node scripts/hash-password.mjs '<password>'   (min 12 characters)
import { webcrypto as crypto } from "node:crypto";
const pw = process.argv[2];
if (!pw || pw.length < 12) { console.error("Password must be at least 12 characters."); process.exit(1); }
const salt = crypto.getRandomValues(new Uint8Array(16)), iterations = 100000;
const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256));
const b64 = (u) => Buffer.from(u).toString("base64");
console.log(`pbkdf2$${iterations}$${b64(salt)}$${b64(bits)}`);
