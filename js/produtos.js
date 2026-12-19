import { brl, data, filtrarTabuleiro, paginas } from './lib.js';
import { $, esc, imagem, agora, botaoAdd, botaoFav } from './comum.js';

// Páginas de produtos (boardgames, Funko Pops, mangás, figures): categorias em abas, filtros, paginação.
// Cada página diz no <main> de onde vêm os dados e como chamar os itens (data-dados, data-um, data-varios, data-foto).
const cfg = document.querySelector('main').dataset;
const { itens: jogos } = await (await fetch(cfg.dados)).json();
// Página de detalhe: produto.html?dados=<arquivo sem .json>&id=<id>.
const pagina = (j) => `produto.html?dados=${cfg.dados.split('/').pop().replace('.json', '')}&id=${encodeURIComponent(j.id)}`;
const qtd = (n) => `${n} ${n === 1 ? cfg.um : cfg.varios}`;
const form = $('#bg-filtros');
const grade = $('#bg-grade');
const navs = document.querySelectorAll('.paginacao');

// Estado no endereço (?categoria=Party&jogadores=4), para compartilhar a busca.
const PADRAO = { categoria: 'todos', busca: '', ordem: 'az', jogadores: '', editora: 'todos', porPagina: '30', estoque: '', mini: '', pagina: '1' };
const url = new URLSearchParams(location.search);
const f = Object.fromEntries(Object.entries(PADRAO).map(([k, v]) => [k, url.get(k) ?? v]));
const semanaAtras = new Date(agora); semanaAtras.setDate(semanaAtras.getDate() - 7);
const categorias = [...new Set(jogos.map((j) => j.categoria))].sort((a, b) => a.localeCompare(b, 'pt-BR'));

function salvarNoEndereco() {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) if (v && v !== PADRAO[k]) q.set(k, v);
  history.replaceState(null, '', `${location.pathname}${q.size ? `?${q}` : ''}`);
}

// ---------- Abas por categoria ----------
function renderAbas() {
  $('#bg-categorias').innerHTML = ['todos', ...categorias].map((c) => {
    const n = c === 'todos' ? jogos.length : jogos.filter((j) => j.categoria === c).length;
    return `<button type="button" class="aba aba-sem-cor" data-categoria="${esc(c)}" aria-pressed="${f.categoria === c}">${c === 'todos' ? 'Todos' : esc(c)} <small>${n}</small></button>`;
  }).join('');
}
$('#bg-categorias').addEventListener('click', (e) => {
  const b = e.target.closest('[data-categoria]');
  if (!b) return;
  Object.assign(f, { categoria: b.dataset.categoria, pagina: '1' });
  renderAbas(); preencherEditoras(); render();
});

// ---------- Filtros ----------
// Opções de editora/marca/tipo só da aba atual, para não oferecer combinação vazia.
function preencherEditoras() {
  const daAba = jogos.filter((j) => f.categoria === 'todos' || j.categoria === f.categoria);
  const editoras = [...new Set(daAba.map((j) => j.editora))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  if (!editoras.includes(f.editora)) f.editora = 'todos';
  form.elements.editora.innerHTML = `<option value="todos">${esc(cfg.todas ?? 'Todas')}</option>` + editoras.map((e) => `<option>${esc(e)}</option>`).join('');
  form.elements.editora.value = f.editora;
}
function preencherForm() {
  preencherEditoras();
  for (const k of ['busca', 'ordem', 'jogadores', 'editora', 'porPagina']) if (form.elements[k]) form.elements[k].value = f[k];
  form.elements.estoque.checked = !!f.estoque;
  if (form.elements.mini) form.elements.mini.checked = !!f.mini;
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
  Object.assign(f, { ...PADRAO, categoria: f.categoria, porPagina: f.porPagina });
  preencherForm(); render();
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

// ---------- Jogos ----------
const jogadores = (j) => (j.jogadoresMin === j.jogadoresMax ? `${j.jogadoresMin}` : `${j.jogadoresMin}–${j.jogadoresMax}`);
// Boardgames: jogadores, duração e idade. Outros produtos trazem a lista pronta em "detalhes".
const detalhes = (j) => (j.jogadoresMin
  ? [`<span aria-hidden="true">👥</span> <span class="sr">Jogadores: </span>${jogadores(j)}`, `<span aria-hidden="true">⏱</span> <span class="sr">Duração: </span>${j.tempo} min`, `<span class="sr">Idade: </span>${j.idade}+`]
  : (j.detalhes ?? []).map(esc));
function jogoHTML(j) {
  const tem = j.quantidade > 0;
  const nova = data(j.entrada) >= semanaAtras;
  return `<li class="bg">
    <div class="bg-img-caixa">
      ${imagem(j.imagem, j.nome, 'bg-img', esc(cfg.foto ?? 'foto'))}
      ${nova ? '<span class="selo nova">Novidade</span>' : ''}
      ${botaoFav({ id: j.id, nome: j.nome, preco: j.preco, imagem: j.imagem, max: j.quantidade, url: pagina(j) }, $('h1').textContent, [j.categoria, j.editora].join(' · '))}
    </div>
    <div class="bg-txt">
      <span class="bg-cat">${esc(j.categoria)}</span>
      <h2><a href="${esc(pagina(j))}">${esc(j.nome)}</a></h2>
      <p class="bg-editora">${esc(j.editora)}</p>
      ${detalhes(j).length ? `<ul class="bg-meta">${detalhes(j).map((d) => `<li>${d}</li>`).join('')}</ul>` : ''}
      ${j.lancamento ? `<p class="bg-lanc">Lançamento: <time datetime="${esc(j.lancamento)}">${data(j.lancamento).toLocaleDateString('pt-BR')}</time></p>` : ''}
      <span class="disp ${tem ? 'disp-ok' : 'disp-sem'}">${tem ? (j.quantidade === 1 ? `Última ${j.lancamento ? 'reserva' : 'unidade'}` : `${j.lancamento ? 'Reservas' : 'Em estoque'}: ${j.quantidade} un.`) : (j.lancamento ? 'Reservas esgotadas' : 'Sem estoque')}</span>
      <p class="preco">${brl(j.preco)}</p>
      ${tem ? botaoAdd({ id: j.id, nome: j.nome, preco: j.preco, imagem: j.imagem, max: j.quantidade }, j.lancamento ? 'Reservar' : 'Adicionar')
        : `<button type="button" class="btn btn-sec btn-add" data-avise="${esc(j.nome)}" aria-label="Avise-me quando chegar: ${esc(j.nome)}">Avise-me</button>`}
    </div>
  </li>`;
}
grade.addEventListener('click', (e) => {
  if (e.target.closest('[data-limpar]')) form.reset();
  const b = e.target.closest('[data-avise]');
  // shortcut: só confirma na tela; o aviso de verdade depende de cadastro/e-mail na plataforma da loja.
  if (b) { b.textContent = 'Vamos avisar você ✓'; b.disabled = true; }
});

function render() {
  const lista = filtrarTabuleiro(jogos, f);
  const por = Number(f.porPagina) || 30;
  const total = Math.max(1, Math.ceil(lista.length / por));
  const pag = Math.min(Math.max(1, Number(f.pagina) || 1), total);
  f.pagina = String(pag);
  const ini = (pag - 1) * por, fim = Math.min(ini + por, lista.length);
  $('#bg-total').textContent = qtd(lista.length);
  $('#bg-exibindo').textContent = lista.length ? `Exibindo ${ini + 1}–${fim} de ${qtd(lista.length)}` : '';
  grade.innerHTML = lista.slice(ini, fim).map(jogoHTML).join('')
    || `<li class="vazio">Nenhum resultado com esses filtros. <button type="button" class="link-seta" data-limpar>Limpar filtros</button></li>`;
  renderPaginacao(total, pag);
  salvarNoEndereco();
}

if (matchMedia('(max-width: 639px)').matches) $('#bg-filtros-box').open = false;
renderAbas();
preencherForm();
render();
