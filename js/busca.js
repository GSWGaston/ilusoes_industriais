import { brl, filtrarCartas, filtrarTabuleiro } from './lib.js';
import { $, esc, tag, jogo, D, CONDICAO, IDIOMA, carregarEstoque, botaoAdd, itemDeCarta, detalhe } from './comum.js';

// Busca avançada: o formulário é GET, então a busca vive no endereço (busca.html?busca=...&onde=...).
const ARQUIVOS = ['selados', 'prevendas', 'acessorios', 'boardgames', 'funko', 'mangas', 'figures', 'cosplay', 'outros'];
const MAX = 60;
const form = $('.form');
const q = Object.fromEntries(new URLSearchParams(location.search));

const opcoes = (sel, pares) => sel.insertAdjacentHTML('beforeend', pares.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join(''));
opcoes($('#bu-jogo'), D.jogos.filter((j) => j.id !== 'outros').map((j) => [j.id, j.nome]));
opcoes($('#bu-idioma'), Object.entries(IDIOMA));
opcoes($('#bu-condicao'), Object.entries(CONDICAO).map(([k, v]) => [k, `${v} (${k})`]));
for (const [k, v] of Object.entries(q)) { const el = form.elements[k]; if (el) el.type === 'checkbox' ? (el.checked = true) : (el.value = v); }
$('#busca').value = q.busca ?? '';

const termo = (q.busca ?? '').trim();
const onde = q.onde ?? 'tudo';
if (!termo && !q.jogo) {
  $('#bu-resumo').textContent = 'Digite um nome ou escolha um jogo para buscar.';
} else {
  const f = { busca: termo, estoque: q.estoque, jogo: q.jogo, idioma: q.idioma, condicao: q.condicao };
  const cartas = onde === 'produtos' ? [] : filtrarCartas(await carregarEstoque(), { ...f, ordem: 'az' });
  // Produtos não têm jogo/idioma/condição: esses filtros valem só para cartas.
  const listas = onde === 'cartas' || !termo ? [] : await Promise.all(ARQUIVOS.map((a) =>
    fetch(`data/${a}.json`).then((r) => (r.ok ? r.json() : { itens: [] })).then((d) => d.itens.map((i) => ({ ...i, dados: a })))));
  const produtos = filtrarTabuleiro(listas.flat(), { busca: termo, estoque: q.estoque, ordem: 'az' });

  const linhaCarta = (c) => `<li class="bu-item">
    ${tag(jogo[c.jogo])}
    <div><a href="estoque.html?jogo=${esc(c.jogo)}&amp;busca=${esc(encodeURIComponent(c.nome))}">${esc(c.nome)}</a>
      <small>${esc(c.colecao)} · ${esc(IDIOMA[c.idioma] ?? c.idioma)} · ${esc(detalhe(c))}</small></div>
    <p class="preco">${brl(c.preco)}</p>
    ${c.quantidade > 0 ? botaoAdd(itemDeCarta(c), 'Adicionar') : '<span class="disp disp-sem">Sem estoque</span>'}
  </li>`;
  const linhaProduto = (p) => `<li class="bu-item">
    <span class="bg-cat">${esc(p.categoria)}</span>
    <div><a href="produto.html?dados=${p.dados}&amp;id=${esc(encodeURIComponent(p.id))}">${esc(p.nome)}</a>
      <small>${esc(p.editora ?? '')}</small></div>
    <p class="preco">${brl(p.preco)}</p>
    ${p.quantidade > 0 ? botaoAdd({ id: p.id, nome: p.nome, preco: p.preco, imagem: p.imagem, max: p.quantidade }, p.lancamento ? 'Reservar' : 'Adicionar') : '<span class="disp disp-sem">Sem estoque</span>'}
  </li>`;
  for (const [sec, lista, linha] of [['#bu-cartas', cartas, linhaCarta], ['#bu-produtos', produtos, linhaProduto]]) {
    $(sec).hidden = !lista.length;
    $(`${sec} ul`).innerHTML = lista.slice(0, MAX).map(linha).join('');
    if (lista.length > MAX) $(`${sec} ul`).insertAdjacentHTML('afterend', `<p class="bu-mais">Mostrando ${MAX} de ${lista.length}. Refine a busca para ver menos resultados.</p>`);
  }
  const total = cartas.length + produtos.length;
  $('#bu-resumo').innerHTML = total
    ? `${total} resultado${total > 1 ? 's' : ''}${termo ? ` para <b>“${esc(termo)}”</b>` : ''}: ${cartas.length} carta${cartas.length === 1 ? '' : 's'} e ${produtos.length} produto${produtos.length === 1 ? '' : 's'}.`
    : `Nada encontrado${termo ? ` para <b>“${esc(termo)}”</b>` : ''}. Tente outro nome ou tire algum filtro.`;
}
