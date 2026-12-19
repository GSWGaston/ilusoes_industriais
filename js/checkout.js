import { brl, totais, FRETE_EXEMPLO } from './lib.js';
import { $, esc, D, nomeItem, getCarrinho, salvarCarrinho, usuario } from './comum.js';

// Checkout (demonstração): identificação, entrega e forma de pagamento. Não há campo de cartão:
// o pagamento real acontece no ambiente seguro do meio de pagamento, depois de confirmar.
// shortcut: o pedido fica no navegador (localStorage "pedidos"); com backend, enviar para a plataforma da loja.
const SLEEVE = D.loja.sleevePreco ?? 1;
const sleeve = localStorage.getItem('sleeve') === '1';
const q = new URLSearchParams(location.search);
const form = $('#co-form');
const correios = () => form.entrega.value === 'correios';

if (!getCarrinho().length) $('#co-vazio').hidden = false;
else {
  form.hidden = false;
  if (usuario?.email) {
    $('#co-logado').hidden = false;
    $('#co-logado').innerHTML = `Comprando como <b>${esc(usuario.nome)}</b> (${esc(usuario.email)}). <a href="entrar.html?volta=checkout.html">Trocar de conta</a>`;
    $('#co-ident').hidden = true;
    for (const k of ['nome', 'email', 'telefone']) { form[k].value = usuario[k] ?? ''; form[k].required = false; }
    const e = usuario.enderecos?.[0];
    if (e) for (const [k, v] of Object.entries(e)) if (form[k]) form[k].value = v;
  }
  if (q.get('entrega') === 'correios') form.entrega.value = 'correios';
  if (q.get('cep')) form.cep.value = q.get('cep').replace(/^(\d{5})(\d{3})$/, '$1-$2');
  render();
}

function render() {
  const lista = getCarrinho();
  const t = totais(lista, { sleeve: sleeve ? SLEEVE : 0, frete: correios() ? FRETE_EXEMPLO : 0 });
  $('#co-endereco').hidden = !correios();
  // Endereço só é obrigatório para envio pelos Correios.
  for (const k of ['cep', 'rua', 'numero', 'bairro', 'cidade', 'uf']) form[k].required = correios();
  $('#co-itens').innerHTML = lista.map((i) => `<li><span>${i.qtd}× ${esc(nomeItem(i))}</span><span>${brl(i.preco * i.qtd)}</span></li>`).join('');
  $('#co-totais').innerHTML = `
    <div><dt>Subtotal (${t.itens} ${t.itens === 1 ? 'item' : 'itens'})</dt><dd>${brl(t.subtotal)}</dd></div>
    ${sleeve && t.cartas ? `<div><dt>Sleeves (${t.cartas})</dt><dd>${brl(t.sleeves)}</dd></div>` : ''}
    <div><dt>Entrega</dt><dd>${correios() ? brl(FRETE_EXEMPLO) : 'Grátis (balcão)'}</dd></div>
    <div class="cart-total"><dt>Total</dt><dd>${brl(t.total)}</dd></div>`;
  return t;
}
form.addEventListener('change', (e) => { if (e.target.name === 'entrega') render(); });

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const lista = getCarrinho();
  if (!lista.length) return;
  const t = render();
  const f = Object.fromEntries(new FormData(form));
  const pedido = {
    numero: Date.now().toString().slice(-7), data: new Date().toISOString(), status: 'Aguardando pagamento',
    itens: lista.map(({ id, nome, preco, qtd }) => ({ id, nome, preco, qtd })), total: t.total, pagamento: f.pagamento,
    entrega: correios() ? `Correios – ${f.rua}, ${f.numero}, ${f.cidade}/${f.uf.toUpperCase()}, CEP ${f.cep}` : 'Retirada no balcão',
  };
  let pedidos = [];
  try { pedidos = JSON.parse(localStorage.getItem('pedidos')) ?? []; } catch { /* histórico estragado: recomeça */ }
  localStorage.setItem('pedidos', JSON.stringify([pedido, ...pedidos]));
  salvarCarrinho([]);
  form.hidden = true;
  const passo = { Pix: 'Na versão real, aqui aparecem o QR code e o código Pix copia e cola, válidos por 30 minutos.',
    'Cartão de crédito': 'Na versão real, você seria levado ao ambiente seguro do meio de pagamento para digitar os dados do cartão.',
    Boleto: 'Na versão real, aqui aparece o boleto para imprimir ou copiar o código de barras.' }[f.pagamento];
  $('#co-ok').hidden = false;
  $('#co-ok').innerHTML = `<h2 id="co-ok-t">Pedido ${esc(pedido.numero)} recebido!</h2>
    <p>Total: <b>${brl(pedido.total)}</b> · Pagamento: ${esc(pedido.pagamento)} · ${esc(pedido.entrega)}</p>
    <p class="co-seguro">${passo}</p>
    <p>${usuario?.email ? 'Acompanhe em <a href="conta.html?aba=compras">Minhas compras</a>.' : `Enviaremos as atualizações para ${esc(f.email)}.`} <a href="./">Voltar para a Home</a></p>`;
  $('#co-ok').focus();
});
