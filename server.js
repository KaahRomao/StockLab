import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { openAccounts, normalizeName, validName, validPassword } from './lib/contas.js';

const cookieName = 'stocklab_session';
const maxPhotoBytes = 512 * 1024;
const maxProfileBody = 710 * 1024;
const assets = new Map([
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ['/acesso.css', ['acesso.css', 'text/css; charset=utf-8']],
  ['/acesso.js', ['acesso.js', 'text/javascript; charset=utf-8']]
]);
const html = 'text/html; charset=utf-8';

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function respond(res, status, type, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': type, ...headers });
  res.end(body);
}

function json(res, status, body, headers) {
  respond(res, status, 'application/json; charset=utf-8', JSON.stringify(body), headers);
}

function redirect(res, to) {
  res.writeHead(303, { Location: to });
  res.end();
}

async function serve(res, file, type) {
  const body = await readFile(new URL(file, import.meta.url));
  respond(res, 200, type, body);
}

function tokenFrom(req) {
  return req.headers.cookie?.match(/(?:^|;\s*)stocklab_session=([a-f0-9]{64})(?=;|$)/)?.[1];
}

function sessionCookie(token, seconds, secure) {
  return `${cookieName}=${token}; Path=/; Max-Age=${seconds}; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`;
}

function requireOrigin(req, configuredOrigin) {
  const expected = configuredOrigin ?? `http://${req.headers.host}`;
  if (req.headers.origin !== expected) throw new RequestError(403, 'Origem da solicitação inválida.');
}

async function readJson(req, maxBytes = 8192) {
  if (req.headers['content-type']?.split(';')[0]?.trim().toLowerCase() !== 'application/json') {
    throw new RequestError(415, 'Envie os dados em JSON.');
  }
  if (Number(req.headers['content-length']) > maxBytes) {
    throw new RequestError(413, 'O arquivo ou os dados excedem o limite permitido.');
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > maxBytes) {
      req.resume();
      throw new RequestError(413, 'O arquivo ou os dados excedem o limite permitido.');
    }
    chunks.push(chunk);
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks, size).toString('utf8'));
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error();
    return value;
  } catch {
    throw new RequestError(400, 'Os dados enviados são inválidos.');
  }
}

function readPhoto(input) {
  if (input === undefined || input === null) return input;
  const match = typeof input === 'string' && input.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/);
  if (!match) throw new RequestError(400, 'Escolha uma imagem JPG, PNG ou WebP.');
  const [, type, encoded] = match;
  const data = Buffer.from(encoded, 'base64');
  if (data.length > maxPhotoBytes) throw new RequestError(413, 'A foto deve ter até 512 KB.');
  const validHeader = {
    'image/png': data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
    'image/jpeg': data.subarray(0, 3).equals(Buffer.from([255, 216, 255])),
    'image/webp': data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP'
  };
  if (!validHeader[type] || data.toString('base64') !== encoded) {
    throw new RequestError(400, 'A foto enviada está inválida.');
  }
  return { data, type };
}

function limitLoginAttempts(attempts, address) {
  const now = Date.now();
  if (attempts.size >= 1000) {
    for (const [key, attempt] of attempts) {
      if (attempt.until <= now) attempts.delete(key);
    }
    if (attempts.size >= 1000 && !attempts.has(address)) {
      throw new RequestError(429, 'Muitas tentativas. Aguarde antes de tentar novamente.');
    }
  }
  const current = attempts.get(address);
  const attempt = current?.until > now ? current : { count: 0, until: now + 60_000 };
  if (attempt.count >= 20) throw new RequestError(429, 'Muitas tentativas. Aguarde um minuto.');
  attempt.count++;
  attempts.set(address, attempt);
}

export function createStockLabServer({ accounts = openAccounts(), origin = process.env.STOCKLAB_ORIGIN } = {}) {
  const configuredOrigin = origin ? new URL(origin).origin : undefined;
  const secure = configuredOrigin?.startsWith('https://') ?? false;
  const attempts = new Map();

  return createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
    try {
      const { pathname } = new URL(req.url, 'http://localhost');
      const token = tokenFrom(req);
      const account = accounts.session(token);
      const route = `${req.method} ${pathname}`;
      const isStockOperator = account && account.role !== 'cliente';
      const landing = account?.role === 'cliente' ? '/conta' : '/';
      const clearCookie = sessionCookie('', 0, secure);

      if (req.method === 'GET' && assets.has(pathname)) return await serve(res, ...assets.get(pathname));
      switch (route) {
        case 'GET /entrar':
          if (account) return redirect(res, landing);
          return await serve(res, 'entrar.html', html);
        case 'GET /':
        case 'GET /index.html':
          if (!account) return redirect(res, '/entrar');
          if (!isStockOperator) return redirect(res, '/conta');
          return await serve(res, 'index.html', html);
        case 'GET /app.js':
          if (!isStockOperator) throw new RequestError(account ? 403 : 401, 'Acesso ao estoque restrito.');
          return await serve(res, 'app.js', 'text/javascript; charset=utf-8');
        case 'GET /conta':
          if (!account) return redirect(res, '/entrar');
          return await serve(res, 'conta.html', html);
        case 'POST /api/entrar': {
          requireOrigin(req, configuredOrigin);
          const { email, password } = await readJson(req);
          const address = req.socket.remoteAddress;
          limitLoginAttempts(attempts, address);
          const result = await accounts.login(email, password, token);
          if (!result) throw new RequestError(401, 'E-mail ou senha inválidos.');
          return json(res, 200, result.account, { 'Set-Cookie': sessionCookie(result.token, result.maxAge, secure) });
        }
        case 'POST /api/sair':
          requireOrigin(req, configuredOrigin);
          accounts.logout(token);
          return json(res, 200, { ok: true }, { 'Set-Cookie': clearCookie });
      }

      if (!pathname.startsWith('/api/')) throw new RequestError(404, 'Página não encontrada.');
      if (!account) throw new RequestError(401, 'Entre no StockLab para continuar.');
      switch (route) {
        case 'GET /api/conta': {
          const { id, ...details } = account;
          return json(res, 200, details);
        }
        case 'PUT /api/conta': {
          requireOrigin(req, configuredOrigin);
          const fields = await readJson(req, maxProfileBody);
          const name = normalizeName(fields.name);
          if (!validName(name)) throw new RequestError(400, 'Informe um nome de até 70 caracteres.');
          const photo = readPhoto(fields.photo);
          if (!accounts.session(token)) throw new RequestError(401, 'Entre no StockLab para continuar.');
          return json(res, 200, accounts.saveProfile(account.id, name, photo));
        }
        case 'GET /api/conta/foto': {
          const { photo, photo_type: type } = accounts.photo(account.id);
          if (!photo) throw new RequestError(404, 'Foto de perfil não cadastrada.');
          return respond(res, 200, type, Buffer.from(photo));
        }
        case 'PUT /api/conta/senha': {
          requireOrigin(req, configuredOrigin);
          const { current, next, confirmation } = await readJson(req);
          if (!validPassword(next)) throw new RequestError(400, 'Use de 12 a 128 caracteres na nova senha.');
          if (next !== confirmation) throw new RequestError(400, 'A confirmação precisa ser igual à nova senha.');
          if (next === current) throw new RequestError(400, 'Escolha uma senha diferente da atual.');
          if (!accounts.session(token)) throw new RequestError(401, 'Entre no StockLab para continuar.');
          limitLoginAttempts(attempts, req.socket.remoteAddress);
          if (!await accounts.changePassword(account.id, current, next, token)) {
            throw new RequestError(400, 'A senha atual está incorreta.');
          }
          return json(res, 200, { ok: true }, { 'Set-Cookie': clearCookie });
        }
        case 'GET /api/admin/contas':
          if (account.role !== 'administrador') throw new RequestError(403, 'Acesso restrito a administradores.');
          return json(res, 200, accounts.list());
        default:
          throw new RequestError(404, 'Recurso não encontrado.');
      }
    } catch (error) {
      if (error instanceof RequestError) return json(res, error.status, { error: error.message });
      console.error(error);
      if (!res.headersSent) json(res, 500, { error: 'Não foi possível concluir a operação.' });
      else res.end();
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const accounts = openAccounts();
  const server = createStockLabServer({ accounts });
  const port = Number(process.env.PORT || 3000);
  const host = process.env.STOCKLAB_HOST || '127.0.0.1';
  server.listen(port, host, () => {
    const address = server.address();
    const displayHost = address.family === 'IPv6' ? `[${address.address}]` : address.address;
    console.log(`StockLab em http://${displayHost}:${address.port}`);
  });
  server.on('close', () => accounts.close());
}
