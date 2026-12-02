# Manual do usuário do StockLab 1.5.1

O StockLab permite administrar o catálogo e acompanhar o estoque. Este manual usa uma conta fictícia de **Funcionário**. A conta de **Administrador** também pode executar os procedimentos. A conta de **Cliente** abre **Minha conta**.

Tenha o StockLab rodando e use o e-mail e a senha da sua conta para entrar pelo navegador. As instruções de execução e de criação de contas estão no [README](../README.md).

## 1. Cadastrar um produto

1. Entre no StockLab e clique em **Produtos**.
2. Clique em **Novo produto**.
3. Preencha nome, código (SKU), categoria, preço unitário, quantidade e estoque mínimo. No teste da Aula 06, o **Cabo de teste Aula 06** recebeu o código **AUD-06**, quantidade **4** e mínimo **2**.
4. Clique em **Salvar produto**.
5. Na busca do catálogo, digite o nome ou o código.

**Resultado esperado.** O catálogo mostra o produto recém-cadastrado, seu saldo e o mínimo. Se o sistema avisar que o código já está em uso, preencha um código livre e salve de novo.

![Catálogo filtrado pelo código AUD-06, com quatro unidades em estoque e mínimo de duas](imagens/cadastro-produto.png)

## 2. Registrar uma saída

1. Acesse **Movimentações** e clique em **Registrar movimentação**.
2. Selecione o produto cadastrado no procedimento anterior.
3. Em **Tipo de operação**, escolha **Saída** e informe a quantidade **1**.
4. Preencha **Responsável** com o nome ou perfil de quem registrou a saída. A observação é opcional.
5. Clique em **Registrar movimentação** e confira o registro no histórico.
6. Volte a **Produtos** e consulte o saldo do item.

**Resultado esperado.** O histórico registra a saída de uma unidade e mostra o responsável. O saldo do produto passa de **4 para 3** e permanece assim após recarregar. Se o sistema avisar que a quantidade supera o estoque disponível, confira o saldo e corrija a quantidade.

![Histórico com a saída de uma unidade do Cabo de teste Aula 06 registrada pelo Balcão de teste](imagens/registro-saida.png)

## Dúvidas e cuidados

- Depois que o projeto está no computador, o acesso em localhost funciona localmente com o servidor em execução.
- Use o mesmo navegador e endereço para reencontrar o estoque da demonstração. Limpar o armazenamento do site ou clicar em **Restaurar dados** pode apagar alterações feitas em produtos, pedidos e movimentações.
- O sistema autentica as contas no servidor. Em **Minha conta**, é possível alterar nome, foto e senha. Depois de trocar a senha, entre novamente com a nova.
- Se encontrar um problema, anote a tela, o que você fez e a mensagem exibida. Use o quadro do projeto para comunicar o problema. [Quadro StockLab](https://trello.com/b/0DTVPKzF/stocklab)
