import { randomBytes } from 'node:crypto';
import { openAccounts, normalizeEmail, normalizeName, roles, validEmail, validName } from '../lib/contas.js';

const argumentsList = process.argv.slice(2);
const demo = [
  ['cliente@stocklab.test', 'cliente', 'Cliente de teste'],
  ['funcionario@stocklab.test', 'funcionario', 'Funcionário de teste'],
  ['admin@stocklab.test', 'administrador', 'Administrador de teste']
];
const batch = argumentsList.length === 1 && argumentsList[0] === '--demo' ? demo : [argumentsList];
const valid = batch.every(([email, role, name, extra]) =>
  extra === undefined && validEmail(normalizeEmail(email)) &&
  validName(normalizeName(name)) && Object.hasOwn(roles, role)
);
if (!valid) {
  console.error('Uso: npm run conta -- <e-mail> <cliente|funcionario|administrador> "<nome>"');
  process.exitCode = 1;
} else {
  const accounts = openAccounts();
  try {
    for (const [email, role, name] of batch) {
      if (accounts.hasEmail(email)) {
        console.log(`${email} já possui conta.`);
        continue;
      }
      const password = randomBytes(18).toString('base64url');
      await accounts.create({ email, role, name, password });
      console.log(`${roles[role]} | ${email} | senha inicial: ${password}`);
    }
  } finally {
    accounts.close();
  }
}
