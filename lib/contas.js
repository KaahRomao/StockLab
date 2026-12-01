import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { promisify } from 'node:util';

const deriveKey = promisify(scrypt);
const sessionDuration = 8 * 60 * 60;
const dummySalt = randomBytes(16);
const dummyKey = randomBytes(64);

export const roles = Object.freeze({
  cliente: 'Cliente',
  funcionario: 'Funcionário',
  administrador: 'Administrador'
});

export function validPassword(password) {
  return typeof password === 'string' && password.length >= 12 && password.length <= 128;
}

export function normalizeEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

export function validEmail(email) {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function normalizeName(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function validName(name) {
  return name.length >= 1 && name.length <= 70;
}

async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await deriveKey(password, salt, 64);
  return [salt.toString('hex'), key.toString('hex')];
}

async function matchesPassword(user, password) {
  if (typeof password !== 'string' || password.length > 128 || password.length === 0) return false;
  const salt = user ? Buffer.from(user.salt, 'hex') : dummySalt;
  const expected = user ? Buffer.from(user.password_hash, 'hex') : dummyKey;
  const candidate = await deriveKey(password, salt, 64);
  return timingSafeEqual(candidate, expected) && Boolean(user);
}

function sessionHash(token) {
  return createHash('sha256').update(token).digest('hex');
}

function publicAccount(user) {
  return { name: user.name, email: user.email, role: user.role, roleLabel: roles[user.role], hasPhoto: Boolean(user.has_photo) };
}

export function openAccounts(filename = process.env.STOCKLAB_DB || resolve('.stocklab/contas.sqlite')) {
  if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(filename);
  db.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS accounts (
      id INTEGER PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('cliente','funcionario','administrador')),
      salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      photo BLOB,
      photo_type TEXT
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      expires INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS sessions_account ON sessions(account_id);
  `);
  const byEmail = db.prepare('SELECT id, salt, password_hash FROM accounts WHERE email = ?');
  const accountById = db.prepare('SELECT id, name, email, role, photo IS NOT NULL AS has_photo FROM accounts WHERE id = ?');
  const getSession = db.prepare(`
    SELECT a.id, a.name, a.email, a.role, a.photo IS NOT NULL AS has_photo
    FROM sessions s JOIN accounts a ON a.id = s.account_id
    WHERE s.token_hash = ? AND s.expires > ?
  `);
  const removeExpired = db.prepare('DELETE FROM sessions WHERE expires <= ?');
  const removeSession = db.prepare('DELETE FROM sessions WHERE token_hash = ?');
  const removeAccountSessions = db.prepare('DELETE FROM sessions WHERE account_id = ?');

  return {
    close: () => db.close(),
    hasEmail: email => Boolean(byEmail.get(normalizeEmail(email))),
    async create({ email, name, role, password }) {
      email = normalizeEmail(email);
      name = normalizeName(name);
      if (!validEmail(email) || !validName(name) || !Object.hasOwn(roles, role) || !validPassword(password)) {
        throw new Error('Informe um e-mail, nome, perfil e senha válidos.');
      }
      const [salt, hash] = await hashPassword(password);
      db.prepare('INSERT INTO accounts (email, name, role, salt, password_hash) VALUES (?, ?, ?, ?, ?)')
        .run(email, name, role, salt, hash);
    },
    async login(email, password, previousToken) {
      const user = byEmail.get(normalizeEmail(email));
      if (!await matchesPassword(user, password)) return null;
      // A senha pode ter mudado enquanto o scrypt estava em execução.
      if (byEmail.get(normalizeEmail(email))?.password_hash !== user.password_hash) return null;
      const now = Math.floor(Date.now() / 1000);
      const token = randomBytes(32).toString('hex');
      removeExpired.run(now);
      if (previousToken) removeSession.run(sessionHash(previousToken));
      db.prepare('INSERT INTO sessions (token_hash, account_id, expires) VALUES (?, ?, ?)')
        .run(sessionHash(token), user.id, now + sessionDuration);
      return { token, maxAge: sessionDuration, account: publicAccount(accountById.get(user.id)) };
    },
    session(token) {
      if (!token) return null;
      const user = getSession.get(sessionHash(token), Math.floor(Date.now() / 1000));
      return user ? { id: user.id, ...publicAccount(user) } : null;
    },
    logout(token) {
      if (token) removeSession.run(sessionHash(token));
    },
    saveProfile(id, name, photo) {
      if (photo === undefined) db.prepare('UPDATE accounts SET name = ? WHERE id = ?').run(name, id);
      else db.prepare('UPDATE accounts SET name = ?, photo = ?, photo_type = ? WHERE id = ?')
        .run(name, photo?.data ?? null, photo?.type ?? null, id);
      return publicAccount(accountById.get(id));
    },
    photo(id) {
      return db.prepare('SELECT photo, photo_type FROM accounts WHERE id = ?').get(id);
    },
    async changePassword(id, current, next, token) {
      const user = db.prepare('SELECT salt, password_hash FROM accounts WHERE id = ?').get(id);
      if (!await matchesPassword(user, current)) return false;
      const [salt, hash] = await hashPassword(next);
      db.exec('BEGIN IMMEDIATE');
      try {
        const active = getSession.get(sessionHash(token), Math.floor(Date.now() / 1000));
        if (active?.id !== id) {
          db.exec('ROLLBACK');
          return false;
        }
        const result = db.prepare('UPDATE accounts SET salt = ?, password_hash = ? WHERE id = ? AND password_hash = ?')
          .run(salt, hash, id, user.password_hash);
        if (result.changes === 1) removeAccountSessions.run(id);
        db.exec('COMMIT');
        return result.changes === 1;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    list() {
      return db.prepare('SELECT name, email, role FROM accounts ORDER BY name COLLATE NOCASE').all()
        .map(({ name, email, role }) => ({ name, email, roleLabel: roles[role] }));
    }
  };
}
