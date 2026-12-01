import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

test('Inicia no endereço local mesmo se HOST já estiver definido no terminal', { timeout: 5_000 }, async t => {
  const script = fileURLToPath(new URL('../server.js', import.meta.url));
  const child = spawn(process.execPath, [script], {
    env: { ...process.env, HOST: 'nome-do-computador.invalid', STOCKLAB_HOST: '', PORT: '0', STOCKLAB_DB: ':memory:' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  const closed = once(child, 'close');
  t.after(async () => {
    child.kill();
    await closed;
  });
  let stderr = '';
  child.stderr.on('data', chunk => { stderr += chunk; });
  const lines = createInterface({ input: child.stdout });
  const line = await Promise.race([
    once(lines, 'line').then(([value]) => value),
    closed.then(() => { throw new Error(`O servidor encerrou antes de iniciar: ${stderr}`); })
  ]);
  assert.match(line, /^StockLab em http:\/\/127\.0\.0\.1:[1-9]\d*$/);
  const url = line.slice('StockLab em '.length);
  const response = await fetch(`${url}/entrar`);
  assert.equal(response.status, 200);
  assert.match(await response.text(), /Entrar no StockLab/);
});
