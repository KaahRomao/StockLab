# Arquitetura do StockLab 1.5.1

Documento técnico da Aula 06, revisado em 02/12/2026. Responsável registrada no projeto, KaahRomão. O documento descreve a demonstração local disponível na branch principal do [repositório StockLab](https://github.com/KaahRomao/StockLab/commit/07b6c527f46dcad9107f0cc6d48f09fc21e7c419).

## Objetivo e escopo

O StockLab ajuda funcionários e administradores a consultar produtos, acompanhar pedidos e registrar movimentações de estoque. A aplicação web também oferece login e edição da própria conta nos três perfis. Cliente acessa **Minha conta**, funcionário acessa o estoque e administrador também pode consultar a lista de contas.

A versão foi integrada e testada para demonstração local com dados fictícios. Para os requisitos e comandos de execução, consulte o [README](../README.md).

## Componentes e fluxo de dados

```mermaid
flowchart LR
    U["Pessoa usuária"] --> N["Navegador"]
    N --> I["Telas HTML e CSS"]
    I --> A["app.js<br/>Produtos, pedidos e movimentos"]
    A --> L[("localStorage<br/>Dados de estoque da origem")]
    I --> S["acesso.js<br/>Entrada e Minha conta"]
    N -->|"Solicitação de página e cookie de sessão"| H["server.js<br/>Node.js e API HTTP"]
    S -->|"Requisições autenticadas de conta"| H
    H -->|"Página ou dados da conta"| N
    H --> C["lib/contas.js<br/>Validação de contas e sessões"]
    C --> B[("SQLite<br/>Contas, fotos e sessões")]
```

1. A pessoa abre o endereço do servidor no navegador. O servidor encaminha para a tela de login ou para a área permitida pela sessão.
2. `acesso.js` envia e-mail e senha à API. O servidor verifica as credenciais, registra a sessão e devolve um cookie `HttpOnly`. O papel da conta controla a entrega da tela de estoque e o acesso à lista de contas.
3. `app.js` abre os dados fictícios no primeiro uso. Cadastro de produtos, pedidos e movimentações passam pelo JavaScript da tela, que atualiza o saldo e grava o resultado no `localStorage`.
4. Alterações de nome, foto e senha passam pela API e são gravadas no SQLite da instalação. Trocar a senha encerra as sessões da própria conta.

## Arquivos principais

| Arquivo | Responsabilidade |
| --- | --- |
| `index.html` e `styles.css` | Estrutura e estilos da Visão geral, Produtos, Movimentações e Sobre o sistema. |
| `app.js` | Regras de produto, SKU e estoque mínimo, cálculo do valor, pedidos, movimentações, filtragem e armazenamento de demonstração. |
| `entrar.html`, `conta.html`, `acesso.css` e `acesso.js` | Telas e comportamento de login e conta. |
| `server.js` | Inicialização do servidor, entrega das telas, rotas de sessão e validação de permissões. |
| `lib/contas.js` | Edição de contas, hashes de senha, persistência de foto, criação e invalidação de sessões. |
| `scripts/conta.js` | Criação de contas e geração das senhas iniciais. |
| `package.json` e `test/` | Requisitos de Node.js, comandos npm e testes de inicialização, sessão, permissões e conta. |

## Persistência e regras

| Dado | Onde fica | Efeito |
| --- | --- | --- |
| Produtos, pedidos e movimentações | `localStorage` da origem no navegador | A recarga preserva as alterações. Limpar os dados do site ou escolher **Restaurar dados** pode apagar alterações fictícias. Outros navegadores ou origens têm dados próprios. |
| Contas, foto de perfil e sessões | SQLite em `.stocklab/contas.sqlite` por padrão | A conta permanece disponível na mesma instalação. Senhas são tratadas no servidor com hash e salt. Apagar a base remove as contas existentes. |

- O valor em estoque soma preço unitário vezes saldo. A demonstração usa o preço de venda do catálogo.
- O SKU precisa ser único. A comparação ignora espaços nas pontas e diferenças entre maiúsculas e minúsculas.
- Há alerta para saldo zerado ou abaixo do mínimo configurado. Uma saída superior ao saldo disponível é bloqueada.
- As permissões de acesso e a edição da própria conta são verificadas no servidor. O responsável pela movimentação é preenchido pelo operador no formulário.
- Os pedidos são registros locais de acompanhamento. O saldo muda pelo cadastro, pela edição do produto ou por uma movimentação registrada.

## Decisões, limites e critérios de conclusão

O estoque ficou no navegador para manter o funcionamento da demonstração. Isso permite ensaiar os fluxos em cada computador, com dados independentes. As credenciais e as sessões ficaram no servidor para aplicar as permissões por perfil e preservar as contas entre execuções.

A validação com o cliente ainda inclui a base de avaliação do estoque, a regra de comparação dos códigos e o momento do alerta de reposição. Para uso em equipe com dados compartilhados, ainda é preciso definir a persistência central do estoque. Para disponibilizar o servidor em HTTPS, configure `STOCKLAB_ORIGIN` com o endereço público.

A conferência da Aula 06 incluiu início do servidor, login de funcionário, cadastro de um produto, registro de saída e persistência do saldo após recarregar. Os cinco testes automatizados da versão também passaram. [Resultados e mudanças](../CHANGELOG.md) · [Plano e evidências no Notion](https://app.notion.com/p/42409d7f65708130b2e4dcaae255b1e1)
