# Histórico de versões do StockLab

Datas de integração na branch principal. A documentação foi atualizada em 02/12/2026 e descreve o código da versão 1.5.1.

## 1.5.1 · 01/12/2026 · Integrada

### Adicionado

| Mudança | Arquivos principais | Demanda |
| --- | --- | --- |
| Login com sessão no servidor e acesso de cliente, funcionário e administrador. | `entrar.html`, `acesso.js`, `server.js`, `lib/contas.js` | [Cartão de login](https://trello.com/c/ZbfftYtv) |
| Minha conta com nome, foto e troca de senha. | `conta.html`, `acesso.js`, `server.js`, `lib/contas.js` | [Cartão de configuração da conta](https://trello.com/c/BAuDeYLH) |
| Criação de contas fictícias com senhas geradas e persistência de contas e sessões em SQLite. | `scripts/conta.js`, `package.json`, `lib/contas.js` | [Cartão de login](https://trello.com/c/ZbfftYtv) |

### Alterado

- A execução local passa pelo servidor Node.js. O terminal indica o endereço de acesso. Os dados fictícios de estoque continuam no navegador. [PR #2](https://github.com/KaahRomao/StockLab/pull/2)

### Corrigido

- O servidor usa o endereço local como padrão e lê `STOCKLAB_HOST` quando configurado. A variável `HOST` do terminal deixa de interferir na inicialização. [Commit 605340e](https://github.com/KaahRomao/StockLab/commit/605340e8b34839809a491966d3f38df7e2e7935e)

**Situação.** Código integrado no commit [07b6c52](https://github.com/KaahRomao/StockLab/commit/07b6c527f46dcad9107f0cc6d48f09fc21e7c419). Os cinco testes automatizados passaram. As oito demandas implementadas estão na lista **Concluído** do quadro. [Trello](https://trello.com/b/0DTVPKzF/stocklab)

## 1.5 · 27/11/2026 · Integrada

### Adicionado

| Mudança | Arquivos principais | Demanda |
| --- | --- | --- |
| Mínimo editável por produto e alertas de reposição. | `app.js`, `index.html`, `styles.css` | [Estoque mínimo](https://trello.com/c/nR5kE9QQ) |
| Cadastro de pedidos e acompanhamento por situação na Visão geral. | `app.js`, `index.html`, `styles.css` | [Visão geral](https://trello.com/c/9fpHIxxG) |
| Faixa de preço e ordenação no catálogo. | `app.js`, `index.html`, `styles.css` | [Filtro de preços](https://trello.com/c/VFejtWRJ) |
| Exibição do responsável no histórico de movimentações. | `app.js`, `index.html` | [Responsável pela movimentação](https://trello.com/c/WlQcp324) |

### Corrigido

| Mudança | Arquivos principais | Demanda |
| --- | --- | --- |
| Valor total passa a considerar preço unitário e saldo. A edição atualiza o preço e as saídas reduzem o saldo. | `app.js` | [Valor em estoque](https://trello.com/c/gi0ybJ7X) |
| Bloqueio de códigos repetidos no cadastro e na edição. | `app.js`, `index.html`, `styles.css` | [Códigos duplicados](https://trello.com/c/jykqq1r7) |

**Situação.** Seis demandas integradas no commit [0286d0f](https://github.com/KaahRomao/StockLab/commit/0286d0f035cb49ce0d8180612048d424d8cf20a6). [PR #1](https://github.com/KaahRomao/StockLab/pull/1)

## Pendências registradas

- Confirmar com o cliente a base do valor em estoque, as regras de código e o limite de reposição. [Cartão de regras](https://trello.com/c/EpcHfEGh)
- Registrar a revisão da documentação por outra pessoa e a apresentação ou entrega ao professor. [Cartão da Aula 06](https://trello.com/c/o88eUqhj)
