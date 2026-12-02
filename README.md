# StockLab 1.5.1

O StockLab é uma aplicação de demonstração para pequenas lojas. Quem opera o estoque pode cadastrar produtos, acompanhar saldos e pedidos e registrar entradas e saídas.

Projeto de Projetos de Software do SENAI-SP. A responsável registrada é KaahRomão. A documentação da Aula 06 foi revisada em 02/12/2026 sobre o código integrado no commit [07b6c52](https://github.com/KaahRomao/StockLab/commit/07b6c527f46dcad9107f0cc6d48f09fc21e7c419).

## O que funciona nesta versão

- Catálogo com cadastro e edição de produtos, validação de SKU único, filtro por preço, estoque mínimo e exportação CSV.
- Visão geral com valor em estoque, itens que precisam de reposição e acompanhamento de pedidos.
- Histórico de movimentações com responsável e validação do saldo para saídas.
- Login com três perfis. O cliente acessa Minha conta, o funcionário também acessa o estoque e o administrador pode consultar as contas cadastradas.
- Edição de nome e foto, remoção de foto e troca de senha na própria conta.

## Como executar

Use Git para obter o código, Node.js **22.13 ou superior** e um navegador atual. A aplicação usa módulos nativos do Node.js.

1. Abra o repositório StockLab no VS Code ou em um terminal. Use a versão disponível na branch principal. [Repositório](https://github.com/KaahRomao/StockLab)
2. No terminal da pasta do projeto, crie as contas fictícias e inicie a aplicação.

   ```bash
   node --version
   npm run contas:demo
   npm start
   ```

3. Deixe o terminal aberto e acesse [localhost:3000](http://localhost:3000). A página **Entrar no StockLab** indica que o servidor iniciou.
4. Para abrir o estoque, use `funcionario@stocklab.test` ou `admin@stocklab.test` e a senha gerada na primeira execução de `npm run contas:demo`. A conta `cliente@stocklab.test` abre **Minha conta**.

Nas próximas execuções, rode `npm start` e use as contas já criadas. Se precisar de outra conta fictícia, rode `npm run conta -- teste@exemplo.com funcionario "Operador de teste"`. O comando mostra a senha inicial no terminal.

### Se a tela não abrir ou o login falhar

- Se a conexão falhar, confira se `npm start` ainda está rodando e abra o endereço informado no terminal. O acesso padrão usa a porta 3000.
- Se a porta estiver ocupada, libere-a ou configure outra com a variável `PORT`. Em Bash, por exemplo, use `PORT=3001 npm start` e acesse a porta 3001. O navegador guarda os dados de estoque por endereço e porta.
- Se aparecer **E-mail ou senha inválidos**, use a senha gerada para aquela conta. Depois de trocar a senha, use a nova no próximo login.

## Testes e dados

Rode `npm test` para conferir inicialização, login, sessões, permissões e atualização de conta. Na auditoria, também foram reproduzidos o cadastro de produto e o registro de saída no Chromium.

O servidor guarda contas e sessões no SQLite. Os produtos, pedidos e movimentos ficam no navegador. Use dados fictícios na demonstração.

## Documentação

- [Arquitetura e decisões técnicas](docs/ARQUITETURA.md)
- [Manual do usuário com capturas](docs/MANUAL_USUARIO.md)
- [Histórico de versões e pendências](CHANGELOG.md)
- [Projeto no Notion](https://app.notion.com/p/42309d7f657080e69235e9e444f935e8)
- [Cartão da documentação da Aula 06](https://trello.com/c/o88eUqhj)
