import { brl, mudarQtd, totais } from './lib.js';
import { $, esc, imagem, CONDICAO, IDIOMA, D, jogo, botaoAdd, nomeItem, getCarrinho, salvarCarrinho, aoMudarCarrinho, lixeira } from './comum.js';

// Página do carrinho: itens, sleeve, frete, cupom e resumo. Os itens vêm de comum.js (guardados no navegador).

const SLEEVE = D.loja.sleevePreco ?? 1;
// shortcut: frete fixo de exemplo; trocar pela cotação dos Correios/plataforma quando houver backend.
const FRETE_EXEMPLO = 24.9;
let cep = '';
let sleeve = localStorage.getItem('sleeve') === '1';
$('#sleeve').checked = sleeve;

const pilula = (t) => `<li>${esc(t)}</li>`;
const tags = (i) => [
  i.idioma && pilula(IDIOMA[i.idioma] ?? i.idioma),
  i.condicao && pilula(`${CONDICAO[i.condicao] ?? i.condicao} (${i.condicao})`),
  i.foil && '<li class="foil">Foil</li>',
  i.promo && '<li class="promo">Promo</li>',
  jogo[i.jogo] && pilula(jogo[i.jogo].nome),
].filter(Boolean).join('');

function renderLista(lista) {
  $('#cart-lista').innerHTML = !lista.length
    ? `<div class="vazio cart-vazio"><p>Seu carrinho está vazio.</p><a class="btn" href="estoque.html">Ver o estoque de cartas</a></div>`
    : `<table class="cart-tabela">
      <thead><tr><th scope="col">Produto</th><th scope="col">Quantidade</th><th scope="col">Preço unitário</th><th scope="col">Subtotal</th><th scope="col"><span class="sr">Remover</span></th></tr></thead>
      <tbody>${lista.map((i) => `<tr>
        <td class="cart-prod">${imagem(i.imagem, '', 'cart-img', '')}
          <div><p class="cart-nome">${esc(nomeItem(i))}${i.colecao ? ` – ${esc(i.colecao)}` : ''}</p><ul class="atributos">${tags(i)}</ul></div></td>
        <td data-rotulo="Quantidade"><div class="passo">
          <button type="button" data-menos="${esc(i.id)}" aria-label="Diminuir quantidade de ${esc(i.nome)}"${i.qtd <= 1 ? ' disabled' : ''}>−</button>
          <input type="number" min="1" ${i.max ? `max="${i.max}"` : ''} value="${i.qtd}" data-qtd-id="${esc(i.id)}" inputmode="numeric" aria-label="Quantidade de ${esc(i.nome)}">
          <button type="button" data-mais="${esc(i.id)}" aria-label="Aumentar quantidade de ${esc(i.nome)}"${i.max && i.qtd >= i.max ? ' disabled' : ''}>+</button>
        </div>${i.max ? `<small class="cart-max">${i.max} em estoque</small>` : ''}</td>
        <td data-rotulo="Preço unitário">${brl(i.preco)}</td>
        <td data-rotulo="Subtotal" class="preco">${brl(i.preco * i.qtd)}</td>
        <td><button type="button" class="lixo" data-remover="${esc(i.id)}" aria-label="Remover ${esc(i.nome)}">${lixeira}</button></td>
      </tr>`).join('')}</tbody></table>`;
}

function renderResumo(lista) {
  const correios = $('input[name=entrega][value=correios]').checked;
  const frete = correios ? (cep ? FRETE_EXEMPLO : null) : 0;
  const t = totais(lista, { sleeve: sleeve ? SLEEVE : 0, frete: frete ?? 0 });
  $('#cart-qtd').textContent = `(${t.itens} ${t.itens === 1 ? 'item' : 'itens'})`;
  $('#cart-sleeve').hidden = !t.cartas;
  $('#sleeve-info').textContent = `+ ${brl(SLEEVE)} por carta · ${t.cartas} ${t.cartas === 1 ? 'carta' : 'cartas'} = ${brl(SLEEVE * t.cartas)}`;
  $('#frete-correios').textContent = cep ? `(${brl(FRETE_EXEMPLO)})` : '(informe o CEP)';
  $('#cart-totais').innerHTML = `
    <div><dt>Subtotal</dt><dd>${brl(t.subtotal)}</dd></div>
    ${sleeve && t.cartas ? `<div><dt>Sleeves (${t.cartas})</dt><dd>${brl(t.sleeves)}</dd></div>` : ''}
    <div><dt>Entrega</dt><dd>${frete === 0 ? 'Grátis' : frete == null ? 'A definir' : brl(frete)}</dd></div>
    <div class="cart-total"><dt>Total</dt><dd>${brl(t.total)}</dd></div>`;
  $('#finalizar').disabled = !lista.length;
}

function renderSugestoes(lista) {
  const ids = new Set(lista.map((i) => i.id));
  $('#cart-sugestoes').innerHTML = D.lancamentos.filter((l) => !ids.has(l.id) && l.status !== 'pre-venda').slice(0, 3).map((l) => `
    <li class="produto">
      ${imagem(l.imagem, l.nome, 'produto-img')}
      <div class="produto-txt">
        <h3><a href="${esc(l.url)}">${esc(l.nome)}</a></h3>
        <div class="produto-pe"><p class="preco">${brl(l.preco)}</p>
        ${botaoAdd({ id: l.id, nome: l.nome, preco: l.preco, jogo: l.jogo, imagem: l.imagem }, 'Adicionar')}</div>
      </div>
    </li>`).join('');
}

function render(lista = getCarrinho()) {
  renderLista(lista);
  renderResumo(lista);
  renderSugestoes(lista);
}
aoMudarCarrinho(render);

// Quantidade: botões − / + e campo digitado (sempre entre 1 e o estoque).
const qtdDe = (id) => getCarrinho().find((i) => i.id === id)?.qtd ?? 0;
$('#cart-lista').addEventListener('click', (e) => {
  const b = e.target.closest('[data-menos], [data-mais]');
  if (!b) return;
  const id = b.dataset.menos ?? b.dataset.mais;
  salvarCarrinho(mudarQtd(getCarrinho(), id, Math.max(1, qtdDe(id) + (b.dataset.mais ? 1 : -1))));
  $(`[${b.dataset.mais ? 'data-mais' : 'data-menos'}="${CSS.escape(id)}"]`)?.focus();
});
$('#cart-lista').addEventListener('change', (e) => {
  const q = e.target.closest('[data-qtd-id]');
  if (q) salvarCarrinho(mudarQtd(getCarrinho(), q.dataset.qtdId, Math.max(1, Math.round(q.value) || 1)));
});

$('#sleeve').addEventListener('change', (e) => {
  sleeve = e.target.checked;
  localStorage.setItem('sleeve', sleeve ? '1' : '0');
  renderResumo(getCarrinho());
});
document.querySelectorAll('input[name=entrega]').forEach((r) => r.addEventListener('change', () => renderResumo(getCarrinho())));

$('#form-cep').addEventListener('submit', (e) => {
  e.preventDefault();
  const d = $('#cep').value.replace(/\D/g, '');
  if (d.length !== 8) { cep = ''; $('#cep-msg').textContent = 'Digite um CEP com 8 números.'; }
  else {
    cep = d;
    $('#cep').value = `${d.slice(0, 5)}-${d.slice(5)}`;
    $('#cep-msg').textContent = `Frete de exemplo para ${$('#cep').value}: ${brl(FRETE_EXEMPLO)}.`;
    $('input[name=entrega][value=correios]').checked = true;
  }
  renderResumo(getCarrinho());
});

$('#form-cupom').addEventListener('submit', (e) => {
  e.preventDefault();
  // shortcut: sem backend não há cupons válidos; a plataforma da loja valida no pedido real.
  $('#cupom-msg').textContent = $('#cupom').value.trim() ? 'Cupom não encontrado.' : 'Digite o código do cupom.';
});

$('#finalizar').addEventListener('click', () => {
  const sem = $('input[name=entrega][value=correios]').checked && !cep;
  // shortcut: o pagamento real fica na plataforma da loja; aqui só mostramos o próximo passo.
  $('#finalizar-msg').textContent = sem ? 'Informe o CEP para calcular o frete, ou escolha retirar no balcão.'
    : 'Site de demonstração: aqui o cliente seguiria para o pagamento.';
});

render();
