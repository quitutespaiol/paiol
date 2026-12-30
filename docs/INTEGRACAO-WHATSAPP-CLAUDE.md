# Preparação para pedidos sugeridos por WhatsApp e Claude

**Estado:** preparada para desenvolvimento futuro; nenhuma conversa é lida ou enviada atualmente.

O Paiol é publicado como página estática no GitHub Pages e sincroniza os dados do negócio pelo Dropbox. A futura integração precisa de um serviço privado, sob controle do Paiol, para receber os avisos de mensagens novas da plataforma oficial WhatsApp Business, chamar a API do Claude e guardar credenciais. Nenhuma chave deve entrar no repositório, no arquivo HTML publicado ou no backup YAML.

## Fluxo desejado

1. Receber mensagens novas do número comercial por webhook oficial. Guardar o identificador da mensagem para impedir processamento duplicado. Agrupar mensagens da mesma conversa antes de interpretar um pedido; respostas de correção ou cancelamento devem atualizar a sugestão, não criar outra venda.
2. Enviar ao Claude somente o contexto necessário. Solicitar uma proposta estruturada com cliente, telefone, produtos, quantidades, data, entrega, observações e trechos de origem. Sem dados suficientes, marcar a informação como pendente; nunca inventar preço, pagamento ou produto.
3. Comparar a proposta com o catálogo e os clientes atuais. `src/order-import.js` contém `prepareOrderSuggestion(store, proposal)`, que faz correspondência estrita e somente leitura. Ambiguidade ou ausência aparecem em `issues`. A função indica `existingOrderId` quando já existe pedido aberto do mesmo cliente para o mesmo dia.
4. Mostrar uma caixa de **Pedidos sugeridos** para revisão humana. A usuária escolhe o cliente/produto correto, confirma data, quantidade, preço, embalagem/kit, entrega e situação do pagamento. Só após **Confirmar pedido** chamar o fluxo normal de encomenda e gerar comanda/ficha/contas a receber. Pedido entregue continua fechado e uma nova encomenda forma outro pedido.
5. Manter um registro de sugestão aceita, recusada ou corrigida e os IDs das mensagens de origem no serviço privado para auditoria e prevenção de duplicidade. Evitar guardar a conversa completa no pedido do Paiol.

## Contrato inicial no código

Entrada de `prepareOrderSuggestion`:

```json
{
  "customer": { "name": "Cliente", "phone": "+55 31 99999-1234" },
  "deliveryDate": "2026-11-20",
  "deliveryMethod": "retirada",
  "items": [{ "productName": "Pão de queijo", "qty": 2 }]
}
```

A saída inclui correspondências de cliente/produto, `issues`, `existingOrderId` e `requiresReview: true`. A função **não salva pedidos** e não faz chamadas externas. O adaptador futuro do Claude deve produzir esse contrato; a interface de revisão deve transformar a proposta aprovada no formato de `Encomenda`, usando a precificação e as regras já existentes no cadastro de pedidos.

## Trabalho ainda necessário quando a operação estiver adaptada

- Confirmar a titularidade e a elegibilidade da conta Meta Business para usar o aplicativo WhatsApp Business e a API no mesmo número.
- Criar o serviço privado com verificação de webhook, fila, tratamento de mensagens repetidas, limites de custo e credenciais da Meta e Claude.
- Adicionar a caixa de revisão ao Paiol e testar alterações de pedido, mensagens em sequência, clientes homônimos, kits/cestas, datas ambíguas e falha de conexão.
- Definir com a usuária quais mensagens podem ser enviadas ao Claude e por quanto tempo os dados de origem serão conservados.

O número comercial e qualquer chave de acesso devem ser configurados no serviço privado quando a integração for ativada; nenhum segredo está salvo neste projeto.
