import { brl, data, filtrarCartas, paginas } from './lib.js';
import { carregarEstoque, $, esc, cor, imagem, CONDICAO, IDIOMA, D, jogo, agora, botaoAdd } from './comum.js';

const cartas = await carregarEstoque();
const form = $('#est-filtros');
const grade = $('#est-grade');
const navs = document.querySelectorAll('.paginacao');

// Estado da página. Vem do endereço (?jogo=magic&colecao=...), para os links do menu e para poder compartilhar a busca.
const PADRAO = { jogo: 'pokemon', busca: '', ordem: 'az', raridade: 'todos', tipo: 'todos', colecao: 'todos',
  idioma: 'todos', condicao: 'todos', porPagina: '30', estoque: '', pagina: '1', visao: 'grade' };
const url = new URLSearchParams(location.search);
const f = Object.fromEntries(Object.entries(PADRAO).map(([k, v]) => [k, url.get(k) ?? v]));
// Busca vinda do topo sem jogo: abre no jogo que tem resultado.
if (f.busca && !url.has('jogo')) f.jogo = filtrarCartas(cartas, { busca: f.busca })[0]?.jogo ?? f.jogo;

const jogosComCartas = D.jogos.filter((j) => cartas.some((c) => c.jogo === j.id));
const semanaAtras = new Date(agora); semanaAtras.setDate(semanaAtras.getDate() - 7);
const ROTULOS = { raridade: 'Todas', tipo: 'Todos', colecao: 'Todas', idioma: 'Todos', condicao: 'Todas' };
const NOME_OPCAO = { idioma: (v) => IDIOMA[v] ?? v, condicao: (v) => `${v} – ${CONDICAO[v] ?? v}` };

function salvarNoEndereco() {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) if (v && v !== PADRAO[k]) q.set(k, v);
  history.replaceState(null, '', `${location.pathname}${q.size ? `?${q}` : ''}`);
}

// ---------- Abas por jogo, com a quantidade de cartas de cada um ----------
function renderAbas() {
  $('#est-jogos').innerHTML = jogosComCartas.map((j) => {
    const n = cartas.filter((c) => c.jogo === j.id).length;
    return `<button type="button" class="aba" data-jogo="${esc(j.id)}" aria-pressed="${f.jogo === j.id}" ${cor(j)}>${esc(j.nome)} <small>${n}</small></button>`;
  }).join('');
}
$('#est-jogos').addEventListener('click', (e) => {
  const b = e.target.closest('[data-jogo]');
  if (!b) return;
  // Trocar de jogo zera os filtros que dependem dele (coleção, raridade, tipo).
  Object.assign(f, { jogo: b.dataset.jogo, raridade: 'todos', tipo: 'todos', colecao: 'todos', pagina: '1' });
  renderAbas(); renderOpcoes(); render();
});

// ---------- Opções dos filtros: só as que existem no jogo escolhido ----------
function renderOpcoes() {
  const doJogo = cartas.filter((c) => c.jogo === f.jogo);
  for (const k of Object.keys(ROTULOS)) {
    const valores = [...new Set(doJogo.map((c) => c[k]))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    if (!valores.includes(f[k])) f[k] = 'todos';
    form.elements[k].innerHTML = `<option value="todos">${ROTULOS[k]}</option>` +
      valores.map((v) => `<option value="${esc(v)}">${esc(NOME_OPCAO[k]?.(v) ?? v)}</option>`).join('');
  }
  for (const k of ['busca', 'ordem', 'porPagina', ...Object.keys(ROTULOS)]) form.elements[k].value = f[k];
  form.elements.estoque.checked = !!f.estoque;
}
form.addEventListener('input', (e) => {
  const el = e.target;
  f[el.name] = el.type === 'checkbox' ? (el.checked ? '1' : '') : el.value;
  f.pagina = '1';
  render();
});
form.addEventListener('submit', (e) => e.preventDefault());
form.addEventListener('reset', (e) => {
  e.preventDefault();
  Object.assign(f, { ...PADRAO, jogo: f.jogo, visao: f.visao, porPagina: f.porPagina });
  renderOpcoes(); render();
});

// ---------- Grade / lista ----------
document.querySelector('.visoes').addEventListener('click', (e) => {
  const b = e.target.closest('[data-visao]');
  if (!b) return;
  f.visao = b.dataset.visao;
  render();
});

// ---------- Paginação ----------
navs.forEach((nav) => nav.addEventListener('click', (e) => {
  const b = e.target.closest('[data-pagina]');
  if (!b) return;
  f.pagina = b.dataset.pagina;
  render();
  grade.scrollIntoView({ block: 'start' });
  grade.querySelector('a')?.focus({ preventScroll: true });
}));
function renderPaginacao(total, atual) {
  const botao = (n, rotulo, conteudo = n) => `<button type="button" data-pagina="${n}" aria-label="${rotulo}">${conteudo}</button>`;
  const html = total <= 1 ? '' : `<span class="pag-rotulo">Páginas:</span>
    ${atual > 1 ? botao(atual - 1, 'Página anterior', '‹') : ''}
    ${paginas(total, atual).map((n) => (n === '…' ? '<span aria-hidden="true">…</span>'
      : n === atual ? `<span class="atual" aria-current="page">${n}</span>` : botao(n, `Página ${n}`))).join('')}
    ${atual < total ? botao(atual + 1, 'Próxima página', '›') : ''}`;
  navs.forEach((nav) => { nav.innerHTML = html; });
}

// ---------- Cartas ----------
function cartaHTML(c) {
  const j = jogo[c.jogo];
  const tem = c.quantidade > 0;
  const nova = data(c.entrada) >= semanaAtras;
  return `<li class="ecarta" ${cor(j)}>
    <div class="ecarta-in">
      <div class="ecarta-img">
        ${imagem(c.imagem, `${c.nome} – ${c.colecao}`, 'carta-img', 'imagem da carta')}
        ${c.foil ? '<span class="selo-foil">Foil</span>' : ''}${nova ? '<span class="nova">Nova</span>' : ''}
      </div>
      <div class="ecarta-txt">
        <h2><a href="${esc(c.url)}">${esc(c.nome)}</a></h2>
        <p class="carta-ed">${esc(c.colecao)} · ${esc(c.numero)}</p>
        <ul class="atributos">
          <li>${esc(c.raridade)}</li>
          <li>${esc(c.tipo)}</li>
          <li><abbr title="${esc(IDIOMA[c.idioma] ?? c.idioma)}">${esc(c.idioma)}</abbr></li>
        </ul>
        <div class="ecarta-linha">
          <span class="disp ${tem ? 'disp-ok' : 'disp-sem'}">${tem ? `Em estoque: ${c.quantidade} un.` : 'Sem estoque'}</span>
          <abbr class="cond" title="${esc(CONDICAO[c.condicao] ?? c.condicao)}">${esc(c.condicao)}</abbr>
        </div>
        <p class="preco">${brl(c.preco)}</p>
        ${tem ? botaoAdd(c.nome, 'Adicionar')
          : `<button type="button" class="btn btn-sec btn-add" data-avise="${esc(c.nome)}" aria-label="Avise-me quando chegar: ${esc(c.nome)}">Avise-me</button>`}
      </div>
    </div>
  </li>`;
}

function render() {
  const lista = filtrarCartas(cartas, f);
  const por = Number(f.porPagina);
  const total = Math.max(1, Math.ceil(lista.length / por));
  const atual = Math.min(Math.max(1, Number(f.pagina) || 1), total);
  f.pagina = String(atual);
  const ini = (atual - 1) * por;
  const nomeJogo = jogo[f.jogo]?.nome;
  const plural = (n) => `${n} ${n === 1 ? 'carta' : 'cartas'}`;

  $('#est-total').textContent = `${lista.length} ${lista.length === 1 ? 'carta encontrada' : 'cartas encontradas'}`;
  $('#est-exibindo').textContent = lista.length
    ? `Exibindo ${ini + 1}–${Math.min(ini + por, lista.length)} de ${plural(lista.length)} de ${nomeJogo}` : '';
  grade.className = `est-grade ${f.visao === 'lista' ? 'est-lista' : ''}`;
  document.querySelectorAll('[data-visao]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.visao === f.visao));
  grade.innerHTML = lista.slice(ini, ini + por).map(cartaHTML).join('')
    || (nomeJogo
      ? `<li class="vazio">Nenhuma carta de ${esc(nomeJogo)} com esses filtros. <button type="button" class="link-seta" data-limpar>Limpar filtros</button></li>`
      : '<li class="vazio">Ainda não há cartas deste jogo no estoque. Escolha outro jogo acima.</li>');
  renderPaginacao(total, atual);
  salvarNoEndereco();
}

grade.addEventListener('click', (e) => {
  if (e.target.closest('[data-limpar]')) form.reset();
  const b = e.target.closest('[data-avise]');
  if (!b) return;
  // shortcut: só confirma na tela; o aviso de verdade depende de cadastro/e-mail na plataforma da loja.
  b.textContent = 'Vamos avisar você ✓';
  b.disabled = true;
});

// No celular os filtros começam fechados, para as cartas aparecerem logo.
if (matchMedia('(max-width: 639px)').matches) $('#est-filtros-box').open = false;
if (f.busca) $('#busca').value = f.busca;

renderAbas();
renderOpcoes();
render();
