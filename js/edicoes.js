import { $, esc, chips, carregarEstoque } from './comum.js';

// Lista de edições de um jogo, agrupadas pela letra inicial, com quantas cartas temos de cada.
const cartas = await carregarEstoque();
let jogoAtual = new URLSearchParams(location.search).get('jogo') ?? 'pokemon';
const letra = (nome) => { const l = nome.normalize('NFD')[0].toUpperCase(); return /[A-Z]/.test(l) ? l : '#'; };

function render() {
  const contagem = new Map();
  for (const c of cartas.filter((x) => x.jogo === jogoAtual)) contagem.set(c.colecao, (contagem.get(c.colecao) ?? 0) + 1);
  const eds = [...contagem].sort(([a], [b]) => a.localeCompare(b, 'pt-BR'));
  const grupos = Map.groupBy(eds, ([nome]) => letra(nome));
  $('#ed-total').textContent = `${eds.length} ${eds.length === 1 ? 'edição' : 'edições'}`;
  $('#ed-letras').innerHTML = [...grupos.keys()].map((l) => `<a href="#ed-${l === '#' ? 'num' : l}">${l}</a>`).join('');
  $('#ed-lista').innerHTML = [...grupos].map(([l, itens]) => `
    <section class="ed-grupo" id="ed-${l === '#' ? 'num' : l}" aria-labelledby="ed-t-${l === '#' ? 'num' : l}">
      <h2 id="ed-t-${l === '#' ? 'num' : l}">${l}</h2>
      <ul>${itens.map(([nome, n]) => `<li><a href="estoque.html?jogo=${esc(jogoAtual)}&amp;colecao=${esc(encodeURIComponent(nome))}">${esc(nome)}</a> <small>${n} ${n === 1 ? 'carta' : 'cartas'}</small></li>`).join('')}</ul>
    </section>`).join('') || '<p class="vazio">Nenhuma edição deste jogo no estoque.</p>';
  history.replaceState(null, '', `?jogo=${jogoAtual}`);
}
chips('edicoes', (j) => { jogoAtual = j; render(); });
// Edições são sempre de um jogo: sem o botão "Todos"; marca o jogo vindo do endereço.
document.querySelector('[data-filtro="edicoes"] [data-jogo="todos"]').remove();
document.querySelectorAll('[data-filtro="edicoes"] button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.jogo === jogoAtual));
render();
