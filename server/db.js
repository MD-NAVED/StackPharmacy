const { Pool, types } = require('pg');
const crypto = require('crypto');
const fs = require('fs');

// Return PostgreSQL DATE (OID 1082) as raw 'YYYY-MM-DD' string to avoid local timezone offsets
types.setTypeParser(1082, (str) => str);

const connectionString = process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/medistock';

// TLS to the database only when the host is remote (e.g. Supabase on Vercel or AWS RDS).
// Local dev servers don't speak SSL, so connecting to localhost stays plain.
const isLocalHost = /@(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(connectionString);
const useSsl = !!process.env.DATABASE_URL && !isLocalHost;

// Certificate-chain verification for remote Postgres (Supabase or AWS RDS).
// DATABASE_SSL_CA accepts either raw PEM contents or a file path (e.g. /app/certs/global-bundle.pem).
function loadSslCa(raw) {
  if (!raw) return null;
  if (raw.includes('BEGIN CERTIFICATE')) return raw;
  try {
    if (fs.existsSync(raw)) return fs.readFileSync(raw, 'utf8');
  } catch { /* ignore invalid path */ }
  return null;
}

let sslOptions = false;
if (useSsl) {
  const ca = loadSslCa(process.env.DATABASE_SSL_CA);
  const verify = !!ca || process.env.DATABASE_SSL_MODE === 'verify';
  sslOptions = { rejectUnauthorized: verify, ...(ca ? { ca } : {}) };
}

// Allow up to 3 concurrent queries per serverless instance so auth/cache/catalog checks don't serialize behind 1 socket.
const defaultPoolMax = process.env.VERCEL ? 3 : 10;

const pool = new Pool({
  connectionString,
  ssl: sslOptions,
  max: Number(process.env.DATABASE_POOL_MAX) || defaultPoolMax,
  idleTimeoutMillis: 10_000,
  connectionTimeoutMillis: 15_000,
});

async function transaction(callback) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// ---------------------------------------------------------------------------
// Passwords — scrypt (built into Node, no native build step)
// ---------------------------------------------------------------------------
const SCRYPT_OPTS = { N: 16384, r: 8, p: 1, keylen: 64 };

function scryptHash(password, salt) {
  return crypto.scryptSync(password, salt, SCRYPT_OPTS.keylen, {
    N: SCRYPT_OPTS.N, r: SCRYPT_OPTS.r, p: SCRYPT_OPTS.p,
  }).toString('hex');
}

function legacySha256(password, salt) {
  return crypto.createHash('sha256').update(salt + password).digest('hex');
}

function timingSafeEqualHex(a, b) {
  const ba = Buffer.from(String(a), 'hex');
  const bb = Buffer.from(String(b), 'hex');
  if (ba.length !== bb.length || ba.length === 0) return false;
  return crypto.timingSafeEqual(ba, bb);
}

async function setUserPassword(userId, password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = scryptHash(password, salt);
  await pool.query(
    'UPDATE users SET password_hash = $1, salt = $2, algo = $3 WHERE id = $4',
    [hash, salt, 'scrypt', userId]
  );
}

async function verifyPassword(user, password) {
  if (user.algo === 'scrypt') {
    return timingSafeEqualHex(scryptHash(password, user.salt), user.password_hash);
  }
  const ok = timingSafeEqualHex(legacySha256(password, user.salt), user.password_hash);
  if (ok) await setUserPassword(user.id, password);
  return ok;
}

async function addUser(username, password, name, role, storeId = null) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = scryptHash(password, salt);
  const res = await pool.query(
    'INSERT INTO users (username, password_hash, salt, name, role, algo, store_id) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id',
    [username, hash, salt, name, role, 'scrypt', storeId]
  );
  return res.rows[0].id;
}

module.exports = {
  pool,
  transaction,
  addUser,
  verifyPassword,
  setUserPassword,
  scryptHash,
};
