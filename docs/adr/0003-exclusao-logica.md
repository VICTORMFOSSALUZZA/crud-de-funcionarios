# 3. Exclusão lógica de funcionários

Data: 2026-12-01

## Contexto

O requisito pede excluir funcionários, e a exclusão aparece ao usuário como "o registro sumiu da
lista". Apagar o documento do MongoDB resolve isso, mas é irreversível: um clique errado, mesmo
depois da confirmação, perde o cadastro, e não sobra rastro de quem existiu nem de quando saiu
do sistema. Para um cadastro de pessoas com vínculo de trabalho, esse histórico costuma importar
para consulta, suporte e eventual auditoria.

## Decisão

- `DELETE /api/employees/:id` não remove o documento: grava `deletedAt` com o instante da
  exclusão e responde 204. O instante vem de um relógio injetado no caso de uso (`Clock`), o que
  deixa o teste determinístico.
- O repositório marca apenas funcionários ainda não excluídos (`softDelete`) e informa se
  encontrou algum. Id inexistente, malformado ou já excluído vira 404 em `application/problem+json`,
  sem distinguir os casos para o cliente.
- Toda leitura e escrita ignora excluídos com `deletedAt: null`: listagem, consulta por id e
  edição, que respondem 404 para um funcionário excluído.
- O campo é opcional e não faz parte da entidade do domínio: é detalhe de persistência, que não
  vaza pela API nem pelo mapper.
- A interface pede confirmação num modal que identifica o funcionário por nome e data de admissão;
  só depois da confirmação a requisição é enviada, e a listagem é recarregada em seguida.

## Consequências

- O histórico fica preservado e a exclusão é reversível por quem acessa o banco. O autor
  (`deletedBy`) é gravado junto com os demais campos de auditoria.
- Toda consulta nova precisa filtrar `deletedAt: null`, senão um excluído reaparece. O filtro é uma
  constante única do repositório, e cada consulta tem um teste de integração com um documento
  excluído.
- Não há expurgo nem "desfazer" na interface: o armazenamento só cresce, e restrições de
  unicidade futuras terão de ignorar excluídos (índice parcial com `deletedAt: null`).
