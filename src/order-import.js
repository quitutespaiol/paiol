import { findOpenOrderForClientDate } from './orders.js';

// Provider-neutral boundary for future WhatsApp/Claude order suggestions.
// This module only resolves references. It never writes to the store.
const compact = (value) => String(value || '').trim().replace(/\s+/g, ' ');
const nameKey = (value) => compact(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
const phoneKey = (value) => {
  const digits = String(value || '').replace(/\D/g, '');
  return digits.startsWith('55') && (digits.length === 12 || digits.length === 13) ? digits.slice(2) : digits;
};
const validDay = (value) => {
  const day = String(value || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const parsed = new Date(`${day}T12:00:00Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === day;
};

/**
 * Resolve a structured suggestion against the current catalog and clients.
 * Input: { customer: { name?, phone? }, deliveryDate: YYYY-MM-DD,
 *          items: [{ productName?, productId?, qty }], deliveryMethod? }.
 * Output must be shown to a person before creating/editing an order. The
 * original conversation and provider credentials do not belong in the store.
 */
export function prepareOrderSuggestion(store, proposal) {
  const issues = [];
  const customer = proposal?.customer || {};
  const phone = phoneKey(customer.phone);
  const clients = phone ? store.state.clients.filter((client) => phoneKey(client.phone) === phone && !client.inactive) : [];
  let clientId = null;
  if (clients.length === 1) clientId = clients[0].id;
  else issues.push(clients.length > 1 ? 'cliente_ambiguo' : 'cliente_nao_identificado');

  const deliveryDate = proposal?.deliveryDate;
  if (!validDay(deliveryDate)) issues.push('data_invalida_ou_ausente');
  const sourceItems = Array.isArray(proposal?.items) ? proposal.items : [];
  if (!sourceItems.length) issues.push('sem_produtos');
  const items = sourceItems.map((item, index) => {
    const qty = Number(item?.qty);
    const candidates = item?.productId
      ? store.state.products.filter((product) => product.id === item.productId && product.active !== false)
      : store.state.products.filter((product) => product.active !== false && nameKey(product.name) === nameKey(item?.productName));
    if (candidates.length !== 1) issues.push(candidates.length > 1 ? `produto_ambiguo:${index}` : `produto_nao_identificado:${index}`);
    if (!Number.isFinite(qty) || qty <= 0) issues.push(`quantidade_invalida:${index}`);
    return {
      productId: candidates.length === 1 ? candidates[0].id : null,
      productName: compact(item?.productName) || candidates[0]?.name || '',
      qty: Number.isFinite(qty) && qty > 0 ? qty : null,
    };
  });
  const deliveryMethod = proposal?.deliveryMethod;
  if (deliveryMethod != null && !['retirada', 'motoboy'].includes(deliveryMethod)) issues.push('entrega_invalida');

  return {
    customer: { name: compact(customer.name), phone: compact(customer.phone), clientId },
    deliveryDate: validDay(deliveryDate) ? deliveryDate : null,
    deliveryMethod: ['retirada', 'motoboy'].includes(deliveryMethod) ? deliveryMethod : null,
    items,
    existingOrderId: clientId && validDay(deliveryDate) ? findOpenOrderForClientDate(store, clientId, deliveryDate)?.id || null : null,
    issues,
    requiresReview: true,
  };
}
