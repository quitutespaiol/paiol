import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PaiolStore } from '../src/store.js';
import { prepareOrderSuggestion } from '../src/order-import.js';

test('resolves a clear suggestion and points to an existing open order without changing data', () => {
  const store = new PaiolStore();
  store.upsertClient({ id: 'c1', name: 'Natália', phone: '(31) 99999-1234' });
  store.upsertProduct({ id: 'p1', name: 'Pão de queijo', salePrice: 20 });
  store.upsertEncomenda({ id: 'e1', clienteId: 'c1', deliveryDate: '2026-11-20T12:00:00Z', itens: [] });
  const before = store.state.encomendas.length;
  const result = prepareOrderSuggestion(store, {
    customer: { name: 'Natália', phone: '+55 31 99999-1234' },
    deliveryDate: '2026-11-20', items: [{ productName: 'pao de queijo', qty: 2 }],
  });
  assert.deepEqual(result.issues, []);
  assert.equal(result.customer.clientId, 'c1');
  assert.equal(result.items[0].productId, 'p1');
  assert.equal(result.existingOrderId, 'e1');
  assert.equal(result.requiresReview, true);
  assert.equal(store.state.encomendas.length, before);
});

test('keeps uncertain customers, dates, products and quantities for human review', () => {
  const store = new PaiolStore();
  store.upsertProduct({ id: 'p1', name: 'Bolo', salePrice: 20 });
  store.upsertProduct({ id: 'p2', name: 'Bolo', salePrice: 30 });
  const result = prepareOrderSuggestion(store, {
    customer: { name: 'Ana' }, deliveryDate: '2026-02-30',
    items: [{ productName: 'Bolo', qty: 0 }], deliveryMethod: 'correios',
  });
  assert.deepEqual(result.issues, ['cliente_nao_identificado', 'data_invalida_ou_ausente', 'produto_ambiguo:0', 'quantidade_invalida:0', 'entrega_invalida']);
  assert.equal(result.existingOrderId, null);
  assert.equal(store.state.encomendas.length, 0);
});
