import { brl, filtrarCartas, oferta, BUYLIST } from './lib.js';
import { $, esc, tag, imagem, IDIOMA, CONDICAO, jogo, chips, carregarEstoque, lixeira } from './comum.js';

// Buylist: busca nas cartas do estoque, mostra quanto a loja paga e monta a lista de venda (guardada no navegador).
const cartas = await carregarEstoque();
const POR_VEZ = 10;
const f = { jogo: 'pokemon', busca: '', colecao: 'todos', idioma: 'todos', condicao: 'todos' };
let mostrando = POR_VEZ;
const form = $('#venda-filtros');

let lista = [];
try { lista = JSON.parse(localStorage.getItem('vendaLista')) ?? []; } catch { /* lista corrompida: começa vazia */ }
const credito = (v) => Math.round(v * (1 + BUYLIST.bonusCredito) * 100) / 100;
const salvar = () => { localStorage.setItem('vendaLista', JSON.stringify(lista)); renderLista(); };
const detalheCarta = (c) => [c.foil && 'Foil', IDIOMA[c.idioma], CONDICAO[c.condicao] && `${CONDICAO[c.condicao]} (${c.condicao})`].filter(Boolean).join(' · ');

function preencherColecoes() {
  const cols = [...new Set(cartas.filter((c) => c.jogo === f.jogo).map((c) => c.colecao))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  form.elements.colecao.innerHTML = '<option value="todos">Todas</option>' + cols.map((c) => `<option>${esc(c)}</option>`).join('');
}

function render() {
  const achadas = filtrarCartas(cartas, { ...f, ordem: 'valor' });
  $('#venda-total').textContent = `${achadas.length} ${achadas.length === 1 ? 'carta' : 'cartas'}`;
  $('#venda-resultados').innerHTML = achadas.slice(0, mostrando).map((c) => {
    const o = oferta(c.preco);
    return `<li class="venda-carta">
      ${imagem(c.imagem, c.nome, 'venda-img', 'carta')}
      <div class="venda-info">
        <h3>${esc(c.nome)} <small>(${esc(c.numero)})</small> – ${esc(c.colecao)}</h3>
        <p class="venda-det">${esc(detalheCarta(c))}</p>
        <dl class="venda-precos">
          <div><dt>Em dinheiro/Pix</dt><dd>${brl(o.dinheiro)}</dd></div>
          <div><dt>Em crédito</dt><dd>${brl(o.credito)} <small>(+15%)</small></dd></div>
        </dl>
      </div>
      <div class="venda-acao">
        <label><span class="sr">Quantidade de ${esc(c.nome)}</span><input type="number" min="1" max="99" value="1" inputmode="numeric" data-qtd-de="${esc(c.id)}"></label>
        <button type="button" class="btn" data-vender="${esc(c.id)}" aria-label="Adicionar à venda: ${esc(c.nome)}">+ Adicionar à venda</button>
      </div>
    </li>`;
  }).join('') || '<li class="vazio">Nenhuma carta encontrada. Tente outro nome ou limpe os filtros; se não achar, traga à loja que avaliamos na hora.</li>';
  $('#venda-mais').hidden = achadas.length <= mostrando;
}

function renderLista() {
  const n = lista.reduce((s, i) => s + i.qtd, 0);
  const tot = lista.reduce((s, i) => s + i.dinheiro * i.qtd, 0);
  const cred = credito(tot);
  $('#venda-qtd').textContent = n ? `(${n} ${n === 1 ? 'carta' : 'cartas'})` : '';
  $('#venda-itens').innerHTML = lista.map((i) => `<li>
      <div><strong>${i.qtd}× ${esc(i.nome)}</strong><small>${esc(i.detalhe)}</small>
      <small>${brl(i.dinheiro * i.qtd)} (dinheiro) · ${brl(credito(i.dinheiro * i.qtd))} (crédito)</small></div>
      <button type="button" class="lixo" data-tirar="${esc(i.id)}" aria-label="Tirar da lista: ${esc(i.nome)}">${lixeira}</button>
    </li>`).join('') || '<li class="vazio">Sua lista está vazia. Busque as cartas e clique em “Adicionar à venda”.</li>';
  $('#tot-dinheiro').textContent = brl(tot);
  $('#tot-credito').textContent = brl(cred);
  const emCredito = document.querySelector('[name="receber"]:checked').value === 'credito';
  $('#venda-estimado').textContent = brl(emCredito ? cred : tot);
  $('#venda-enviar').disabled = !n;
}

chips('venda', (j) => { Object.assign(f, { jogo: j, colecao: 'todos' }); mostrando = POR_VEZ; preencherColecoes(); render(); });
// A buylist é sempre de um jogo: sem o botão "Todos".
document.querySelector('[data-filtro="venda"] [data-jogo="todos"]').remove();
document.querySelector('[data-filtro="venda"] [data-jogo="pokemon"]').setAttribute('aria-pressed', 'true');
form.addEventListener('input', (e) => { f[e.target.name] = e.target.value; mostrando = POR_VEZ; render(); });
form.addEventListener('submit', (e) => e.preventDefault());
$('#venda-mais').addEventListener('click', () => { mostrando += POR_VEZ; render(); });
$('#venda-resultados').addEventListener('click', (e) => {
  const b = e.target.closest('[data-vender]');
  if (!b) return;
  const c = cartas.find((x) => x.id === b.dataset.vender);
  const qtd = Math.min(99, Math.max(1, Math.round(document.querySelector(`[data-qtd-de="${c.id}"]`).value) || 1));
  const ja = lista.find((i) => i.id === c.id);
  if (ja) ja.qtd = Math.min(99, ja.qtd + qtd);
  else lista.push({ id: c.id, nome: `${c.nome} (${c.numero})`, detalhe: detalheCarta(c), dinheiro: oferta(c.preco).dinheiro, qtd });
  salvar();
  b.textContent = 'Adicionada ✓';
  setTimeout(() => { b.textContent = '+ Adicionar à venda'; }, 1500);
});
$('#venda-itens').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tirar]');
  if (b) { lista = lista.filter((i) => i.id !== b.dataset.tirar); salvar(); }
});
document.querySelectorAll('[name="receber"]').forEach((r) => r.addEventListener('change', renderLista));
// shortcut: o envio só confirma na tela; o real precisa de cadastro/e-mail ou WhatsApp da loja.
// A venda enviada fica no histórico da conta (Minhas vendas / Saldo de créditos).
$('#venda-enviar').addEventListener('click', () => {
  const receber = document.querySelector('[name="receber"]:checked').value;
  const tot = lista.reduce((s, i) => s + i.dinheiro * i.qtd, 0);
  let vendas = [];
  try { vendas = JSON.parse(localStorage.getItem('vendas')) ?? []; } catch { /* histórico estragado: recomeça */ }
  vendas.unshift({ numero: `V${Date.now().toString().slice(-6)}`, data: new Date().toISOString(), cartas: lista.reduce((s, i) => s + i.qtd, 0),
    receber, valor: receber === 'credito' ? credito(tot) : tot, status: 'Aguardando avaliação na loja' });
  localStorage.setItem('vendas', JSON.stringify(vendas));
  lista = [];
  salvar();
  $('#venda-msg').innerHTML = 'Lista enviada (demonstração)! Traga as cartas à loja para a avaliação final. Acompanhe em <a href="conta.html?aba=vendas">Minhas vendas</a>.';
});
addEventListener('storage', (e) => { if (e.key === 'vendaLista') { lista = JSON.parse(e.newValue ?? '[]'); renderLista(); } });

preencherColecoes(); render(); renderLista();
