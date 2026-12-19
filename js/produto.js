import { brl, data } from './lib.js';
import { $, esc, imagem, botaoAdd, botaoFav } from './comum.js';

// Detalhe de um produto das páginas de produtos: produto.html?dados=selados&id=s3.
const SECOES = {
  selados: ['Produtos selados', 'selados.html'], prevendas: ['Pré-vendas', 'prevendas.html'], acessorios: ['Acessórios', 'acessorios.html'],
  boardgames: ['Boardgames', 'boardgames.html'], funko: ['Funko Pops', 'funko.html'], mangas: ['Mangás', 'mangas.html'],
  figures: ['Action figures', 'figures.html'], cosplay: ['Cosplay e acessórios', 'cosplay.html'], outros: ['Outros jogos', 'outros.html'],
};
const url = new URLSearchParams(location.search);
const dados = url.get('dados');
const secao = SECOES[dados]; // só arquivos conhecidos: o parâmetro vem do endereço
const itens = secao ? (await (await fetch(`data/${dados}.json`)).json()).itens : [];
const p = itens.find((i) => i.id === url.get('id'));
const link = (i) => `produto.html?dados=${dados}&id=${encodeURIComponent(i.id)}`;

if (!p) {
  $('#pr-corpo').innerHTML = `<div class="vazio"><h1>Produto não encontrado</h1><p>O link pode estar desatualizado. <a href="busca.html">Buscar no site</a> ou <a href="./">voltar para a Home</a>.</p></div>`;
} else {
  document.title = `${p.nome} · Ilusões Industriais`;
  $('#pr-migalhas').insertAdjacentHTML('beforeend', `<li><a href="${secao[1]}">${esc(secao[0])}</a></li><li><a href="${secao[1]}?categoria=${esc(encodeURIComponent(p.categoria))}">${esc(p.categoria)}</a></li><li><span aria-current="page">${esc(p.nome)}</span></li>`);
  const tem = p.quantidade > 0;
  const det = p.jogadoresMin
    ? [`${p.jogadoresMin === p.jogadoresMax ? p.jogadoresMin : `${p.jogadoresMin}–${p.jogadoresMax}`} jogadores`, `${p.tempo} min`, `${p.idade}+ anos`]
    : (p.detalhes ?? []);
  const item = { id: p.id, nome: p.nome, preco: p.preco, imagem: p.imagem, max: p.quantidade };
  // shortcut: sem descrição no dado, monta uma frase a partir dos campos; trocar pela descrição real do cadastro.
  const descricao = p.descricao ?? `${p.nome}${p.editora ? ` (${p.editora})` : ''}, da categoria ${p.categoria}. Produto original, vendido pela Ilusões Industriais em Porto Alegre, com retirada no balcão ou envio para todo o Brasil.`;
  $('#pr-corpo').innerHTML = `<article class="pr">
    <div class="pr-foto bg-img-caixa">${imagem(p.imagem, p.nome, 'bg-img', 'foto do produto')}${botaoFav(item, secao[0], [p.categoria, p.editora].join(' · '))}</div>
    <div class="pr-info">
      <span class="bg-cat">${esc(p.categoria)}</span>
      <h1>${esc(p.nome)}</h1>
      ${p.editora ? `<p class="bg-editora">${esc(p.editora)}</p>` : ''}
      ${det.length ? `<ul class="bg-meta">${det.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}
      ${p.lancamento ? `<p class="bg-lanc">Lançamento: <time datetime="${esc(p.lancamento)}">${data(p.lancamento).toLocaleDateString('pt-BR')}</time></p>` : ''}
      <p class="pr-desc">${esc(descricao)}</p>
      <span class="disp ${tem ? 'disp-ok' : 'disp-sem'}">${tem ? (p.quantidade === 1 ? 'Última unidade' : `Em estoque: ${p.quantidade} un.`) : 'Sem estoque'}</span>
      <p class="preco pr-preco">${brl(p.preco)}</p>
      ${tem ? `<div class="pr-comprar">
          <label>Quantidade <input id="pr-qtd" type="number" min="1" max="${p.quantidade}" value="1" inputmode="numeric"></label>
          ${botaoAdd(item, p.lancamento ? 'Reservar' : 'Adicionar ao carrinho', 'data-qtd="pr-qtd"')}
        </div>`
        : `<button type="button" class="btn btn-sec" data-avise="${esc(p.nome)}">Avise-me quando chegar</button>`}
    </div>
  </article>`;
  const assoc = itens.filter((i) => i.id !== p.id && i.categoria === p.categoria).slice(0, 4);
  if (assoc.length) {
    $('.pr-assoc').hidden = false;
    $('#pr-assoc').innerHTML = assoc.map((i) => `<li class="bg">
      <div class="bg-img-caixa">${imagem(i.imagem, i.nome, 'bg-img', 'foto')}</div>
      <div class="bg-txt"><span class="bg-cat">${esc(i.categoria)}</span><h3><a href="${esc(link(i))}">${esc(i.nome)}</a></h3><p class="preco">${brl(i.preco)}</p></div>
    </li>`).join('');
  }
}
$('#pr-corpo').addEventListener('click', (e) => {
  const a = e.target.closest('[data-avise]');
  // shortcut: só confirma na tela; o aviso de verdade depende de cadastro/e-mail na plataforma da loja.
  if (a) { a.textContent = 'Vamos avisar você ✓'; a.disabled = true; }
});
