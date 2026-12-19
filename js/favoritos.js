import { brl } from './lib.js';
import { $, esc, imagem, botaoAdd, getFavoritos, salvarFavoritos, aoMudarFavoritos, salvarCarrinho, getCarrinho, coracao } from './comum.js';
import { adicionar } from './lib.js';

// Favoritos: abas por categoria (o jogo, para cartas; a seção da loja, para os outros produtos).
const f = { categoria: 'todos', estoque: false, ordem: 'recentes' };
const ORDEM = {
  recentes: (a, b) => b.quando - a.quando,
  menor: (a, b) => a.preco - b.preco,
  maior: (a, b) => b.preco - a.preco,
  az: (a, b) => a.nome.localeCompare(b.nome, 'pt-BR'),
};
const tem = (i) => !(i.max <= 0);
const link = (i) => i.url ?? (i.carta ? `estoque.html?jogo=${encodeURIComponent(i.jogo)}&busca=${encodeURIComponent(i.nome)}` : '#');

function render() {
  const todos = getFavoritos();
  const cats = [...new Set(todos.map((i) => i.categoria))];
  if (f.categoria !== 'todos' && !cats.includes(f.categoria)) f.categoria = 'todos';
  $('#fav-qtd').textContent = todos.length ? `(${todos.length} ${todos.length === 1 ? 'item' : 'itens'})` : '';
  $('#fav-abas').innerHTML = ['todos', ...cats].map((c) => {
    const n = c === 'todos' ? todos.length : todos.filter((i) => i.categoria === c).length;
    return `<button type="button" class="aba aba-sem-cor" data-cat="${esc(c)}" aria-pressed="${f.categoria === c}">${c === 'todos' ? 'Todos' : esc(c)} <small>${n}</small></button>`;
  }).join('');
  const lista = todos.filter((i) => f.categoria === 'todos' || i.categoria === f.categoria).filter((i) => !f.estoque || tem(i)).sort(ORDEM[f.ordem]);
  $('#fav-todos').disabled = !todos.some(tem);
  $('#fav-grade').innerHTML = lista.map((i) => `<li class="bg">
      <div class="bg-img-caixa">
        ${imagem(i.imagem, i.nome, 'bg-img', 'foto')}
        ${i.foil ? '<span class="selo-foil">Foil</span>' : ''}
        <button type="button" class="fav" data-tirar-fav="${esc(i.id)}" aria-pressed="true" aria-label="Tirar dos favoritos: ${esc(i.nome)}">${coracao}</button>
      </div>
      <div class="bg-txt">
        <span class="bg-cat">${esc(i.categoria)}</span>
        <h2><a href="${esc(link(i))}">${esc(i.nome)}</a></h2>
        ${i.det ? `<p class="bg-editora">${esc(i.det)}</p>` : ''}
        <span class="disp ${tem(i) ? 'disp-ok' : 'disp-sem'}">${!tem(i) ? 'Sem estoque' : i.max === 1 ? 'Última unidade' : i.max ? `Em estoque: ${i.max} un.` : 'Disponível'}</span>
        <p class="preco">${brl(i.preco)}</p>
        ${tem(i) ? botaoAdd(Object.fromEntries(Object.entries(i).filter(([k]) => !['categoria', 'det', 'quando', 'url'].includes(k))), 'Adicionar ao carrinho')
          : `<button type="button" class="btn btn-sec btn-add" data-avise="${esc(i.nome)}" aria-label="Avise-me quando chegar: ${esc(i.nome)}">Avise-me</button>`}
      </div>
    </li>`).join('') || (todos.length
    ? '<li class="vazio">Nada nesta categoria com os filtros escolhidos.</li>'
    : '<li class="vazio">Você ainda não tem favoritos. Toque no coração de uma carta ou produto para guardar aqui. <a href="estoque.html">Ver o estoque de cartas</a>.</li>');
}

$('#fav-abas').addEventListener('click', (e) => { const b = e.target.closest('[data-cat]'); if (b) { f.categoria = b.dataset.cat; render(); } });
$('#fav-estoque').addEventListener('change', (e) => { f.estoque = e.target.checked; render(); });
$('#fav-ordem').addEventListener('change', (e) => { f.ordem = e.target.value; render(); });
$('#fav-grade').addEventListener('click', (e) => {
  const t = e.target.closest('[data-tirar-fav]');
  if (t) { const i = getFavoritos().find((x) => x.id === t.dataset.tirarFav); salvarFavoritos(getFavoritos().filter((x) => x !== i)); $('#fav-msg').textContent = `${i.nome} saiu dos favoritos.`; }
  const a = e.target.closest('[data-avise]');
  // shortcut: só confirma na tela; o aviso de verdade depende de cadastro/e-mail na plataforma da loja.
  if (a) { a.textContent = 'Vamos avisar você ✓'; a.disabled = true; }
});
$('#fav-todos').addEventListener('click', () => {
  const disp = getFavoritos().filter(tem);
  salvarCarrinho(disp.reduce((c, i) => adicionar(c, Object.fromEntries(Object.entries(i).filter(([k]) => !['categoria', 'det', 'quando', 'url'].includes(k))), 1), getCarrinho()));
  $('#fav-msg').textContent = `${disp.length} ${disp.length === 1 ? 'item adicionado' : 'itens adicionados'} ao carrinho.`;
});
aoMudarFavoritos(render);
render();
