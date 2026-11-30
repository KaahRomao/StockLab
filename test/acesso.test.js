import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { openAccounts } from '../lib/contas.js';
import { createStockLabServer } from '../server.js';

const credentials = [
  { email: 'cliente@example.test', name: 'Cliente de teste', role: 'cliente' },
  { email: 'funcionario@example.test', name: 'Funcionário de teste', role: 'funcionario' },
  { email: 'admin@example.test', name: 'Administrador de teste', role: 'administrador' }
];
const password = 'senha-de-teste-2026';
const nextPassword = 'senha-alterada-2026';
const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aVxkAAAAASUVORK5CYII=';

test('Autenticação e configuração de conta', async t => {
  const accounts = openAccounts(':memory:');
  const server = createStockLabServer({ accounts });
  t.after(async () => {
    if (server.listening) {
      const closed = once(server, 'close');
      server.close();
      await closed;
    }
    accounts.close();
  });
  for (const account of credentials) await accounts.create({ ...account, password });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port;
  const request = (path, { method = 'GET', body, cookie } = {}) => fetch(url + path, {
    method,
    redirect: 'manual',
    headers: {
      ...(method !== 'GET' ? { Origin: url } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {})
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  async function login(email, value = password) {
    return request('/api/entrar', { method: 'POST', body: { email, password: value } });
  }
  const session = response => response.headers.get('set-cookie')?.split(';')[0];
  const sessions = {};
  const get = (path, role) => request(path, { cookie: sessions[role] });
  const put = (path, role, body) => request(path, { method: 'PUT', cookie: sessions[role], body });

  await t.test('Login, logout e permissões dos três perfis', async () => {
    assert.equal((await request('/')).headers.get('location'), '/entrar');
    assert.equal((await request('/api/conta')).status, 401);
    assert.equal((await login('cliente@example.test', 'senha-incorreta')).status, 401);

    for (const { email, role } of credentials) {
      const response = await login(email.toUpperCase());
      assert.equal(response.status, 200);
      assert.equal((await response.json()).role, role);
      assert.match(response.headers.get('set-cookie'), /HttpOnly; SameSite=Lax/);
      sessions[role] = session(response);
      assert.equal((await get('/conta', role)).status, 200);
    }
    assert.equal((await get('/', 'cliente')).headers.get('location'), '/conta');
    assert.equal((await get('/app.js', 'cliente')).status, 403);
    assert.equal((await get('/', 'funcionario')).status, 200);
    assert.equal((await get('/', 'administrador')).status, 200);
    assert.equal((await get('/api/admin/contas', 'funcionario')).status, 403);
    assert.equal((await get('/api/admin/contas', 'cliente')).status, 403);
    const adminResponse = await get('/api/admin/contas', 'administrador');
    const rows = await adminResponse.json();
    assert.equal(rows.length, 3);
    assert.deepEqual(Object.keys(rows[0]).sort(), ['email', 'name', 'roleLabel']);

    const employee = sessions.funcionario;
    await request('/api/sair', { method: 'POST', cookie: employee });
    assert.equal((await get('/api/conta', 'funcionario')).status, 401);
  });

  await t.test('Nome e foto persistem na conta da sessão', async () => {
    const updated = await put('/api/conta', 'cliente', { name: '  Cliente atualizado  ', photo: 'data:image/png;base64,' + png });
    assert.equal(updated.status, 200);
    const profile = await (await get('/api/conta', 'cliente')).json();
    assert.equal(profile.name, 'Cliente atualizado');
    assert.equal(profile.hasPhoto, true);
    const admin = await (await get('/api/conta', 'administrador')).json();
    assert.equal(admin.name, 'Administrador de teste');
    const photo = await get('/api/conta/foto', 'cliente');
    assert.equal(photo.headers.get('content-type'), 'image/png');
    assert.deepEqual(Buffer.from(await photo.arrayBuffer()), Buffer.from(png, 'base64'));
    assert.equal((await put('/api/conta', 'cliente', { name: '', photo: null })).status, 400);
    assert.equal((await put('/api/conta', 'cliente', { name: profile.name, photo: 'data:image/png;base64,dGVzdGU=' })).status, 400);
    await put('/api/conta', 'cliente', { name: profile.name, photo: null });
    assert.equal((await get('/api/conta/foto', 'cliente')).status, 404);
  });

  await t.test('Troca de senha invalida as sessões daquela conta', async () => {
    const anotherSession = session(await login('cliente@example.test'));
    const update = { current: password, next: nextPassword, confirmation: nextPassword };
    assert.equal((await put('/api/conta/senha', 'cliente', { ...update, confirmation: 'senha-diferente' })).status, 400);
    assert.equal((await put('/api/conta/senha', 'cliente', { ...update, current: 'senha-incorreta' })).status, 400);
    assert.equal((await put('/api/conta/senha', 'cliente', update)).status, 200);
    assert.equal((await get('/api/conta', 'cliente')).status, 401);
    assert.equal((await request('/api/conta', { cookie: anotherSession })).status, 401);
    assert.equal((await login('cliente@example.test')).status, 401);
    assert.equal((await login('cliente@example.test', nextPassword)).status, 200);
    assert.equal((await get('/api/conta', 'administrador')).status, 200);
  });
});
