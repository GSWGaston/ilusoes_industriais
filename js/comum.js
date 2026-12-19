import { brl, data, statusLoja, buscar, adicionar, mudarQtd, totais } from './lib.js';

// Partes comuns a todas as páginas: dados da loja, topo, menu, carrinho, filtros por jogo e busca.

// ?hoje=2026-12-19T15:00 simula outra data (útil para testar com os dados de exemplo).
const param = new URLSearchParams(location.search).get('hoje');
const agora = param ? data(param) : new Date();

const $ = (s) => document.querySelector(s);
// Os dados virão de fora no futuro: todo texto passa por esc() antes de virar HTML.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const cor = (j) => `style="--c:${esc(j.cor)};--ct:${esc(j.corTexto)}"`;
const tag = (j) => `<span class="tag" ${cor(j)}>${esc(j.nome)}</span>`;

// Imagem real quando houver; senão, um espaço reservado do mesmo tamanho.
const imagem = (src, alt, classe, rotulo = 'imagem') => src
  ? `<img class="${classe}" src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async">`
  : `<div class="${classe} ph" aria-hidden="true">${rotulo}</div>`;

const CONDICAO = { NM: 'Near Mint', SP: 'Slightly Played', MP: 'Moderately Played', HP: 'Heavily Played', D: 'Danificada' };
const IDIOMA = { PT: 'Português', EN: 'Inglês', JP: 'Japonês' };

const resp = await fetch('data/home.json');
const D = await resp.json();
const jogo = Object.fromEntries(D.jogos.map((j) => [j.id, j]));

// ---------- Loja: endereço, contato, horário ----------
const L = D.loja;
const links = { mapa: L.mapaUrl, whatsapp: L.whatsapp, instagram: L.instagram, facebook: L.facebook,
  telefone: 'tel:' + L.telefone.replace(/\D/g, ''), email: 'mailto:' + L.email };
document.querySelectorAll('[data-loja]').forEach((el) => {
  const k = el.dataset.loja;
  if (el.tagName === 'A') el.href = links[k];
  if (['endereco', 'cidade', 'telefone', 'email'].includes(k)) el.textContent = L[k];
});
const st = statusLoja(L.horarios, agora);
$('#status-loja').textContent = st.texto;
$('#status-loja').classList.toggle('aberta', st.aberta);
const NOMES_DIA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
$('#horarios').innerHTML = [1, 2, 3, 4, 5, 6, 0].map((d) => {
  const h = L.horarios.find((x) => x.dia === d);
  const atual = d === agora.getDay() ? ' class="hoje"' : '';
  return `<tr${atual}><th scope="row">${NOMES_DIA[d]}</th><td>${h?.abre ? `${h.abre}–${h.fecha}` : 'Fechado'}</td></tr>`;
}).join('');

// ---------- Conta (demonstração: o login real é da plataforma da loja) ----------
let usuario = null;
try { usuario = JSON.parse(localStorage.getItem('usuario')); } catch { /* dado estragado: sem login */ }
if (usuario?.nome) $('#conta-nome').textContent = `Olá, ${usuario.nome.split(' ')[0]}`;

// ---------- Menu com submenus (botão abre/fecha; no desktop abre também ao passar o mouse) ----------
const seta = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>';
$('#menu').innerHTML = D.menu.map((m, i) => {
  const estilo = m.cor ? `style="--c:${esc(m.cor)}"` : '';
  if (!m.colunas) return `<li${m.destaque ? ' class="menu-destaque"' : ''}><a href="${esc(m.url)}" ${estilo}>${esc(m.nome)}</a></li>`;
  return `<li>
    <button type="button" class="menu-btn" aria-expanded="false" aria-controls="sub-${i}" ${estilo}>${esc(m.nome)}${seta}</button>
    <div class="sub" id="sub-${i}" ${estilo} hidden><div class="container sub-in">${m.colunas.map((c) => `
      <div><h3>${esc(c.titulo)}</h3><ul>${c.links.map((l) =>
        `<li><a href="${esc(l.url)}"${/^Todas/.test(l.nome) ? ' data-todas' : ''}>${esc(l.nome)}</a></li>`).join('')}</ul></div>`).join('')}
    </div></div>
  </li>`;
}).join('');
const menuBtns = [...document.querySelectorAll('.menu-btn')];
const abrirSub = (btn, abrir) => {
  menuBtns.forEach((b) => {
    const sim = b === btn && abrir;
    b.setAttribute('aria-expanded', sim);
    document.getElementById(b.getAttribute('aria-controls')).hidden = !sim;
  });
};
menuBtns.forEach((b) => b.addEventListener('click', () => abrirSub(b, b.getAttribute('aria-expanded') !== 'true')));
document.addEventListener('click', (e) => { if (!e.target.closest('.menu')) abrirSub(null, false); });
document.addEventListener('keydown', (e) => {
  const aberto = menuBtns.find((b) => b.getAttribute('aria-expanded') === 'true');
  if (e.key === 'Escape' && aberto) { abrirSub(null, false); aberto.focus(); }
});
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  let timer;
  menuBtns.forEach((b) => {
    const li = b.parentElement;
    li.addEventListener('mouseenter', () => { clearTimeout(timer); abrirSub(b, true); });
    li.addEventListener('mouseleave', () => { timer = setTimeout(() => abrirSub(null, false), 200); });
  });
}

// ---------- Carrinho (guardado no navegador; o pedido de verdade é da plataforma) ----------
// Item de carrinho a partir de uma carta do estoque ou dos destaques da home.
const itemDeCarta = (c) => ({ id: c.id, nome: c.nome, preco: c.preco, max: c.quantidade, carta: true, jogo: c.jogo,
  imagem: c.imagem, numero: c.numero, colecao: c.colecao ?? c.edicao, idioma: c.idioma, condicao: c.condicao, foil: !!c.foil, promo: !!c.promo });
const detalhe = (i) => [i.foil && 'Foil', i.promo && 'Promo', i.condicao && `${CONDICAO[i.condicao] ?? i.condicao} (${i.condicao})`].filter(Boolean).join(' · ');
const nomeItem = (i) => `${i.nome}${i.numero ? ` (#${i.numero})` : ''}`;

let carrinho = [];
try { carrinho = JSON.parse(localStorage.getItem('carrinho')) ?? []; } catch { /* dado estragado: começa vazio */ }
const ouvintes = [];
function salvarCarrinho(lista) {
  carrinho = lista;
  try { localStorage.setItem('carrinho', JSON.stringify(lista)); } catch { /* modo privado: vale só nesta página */ }
  renderCarrinho();
}
const aoMudarCarrinho = (fn) => ouvintes.push(fn);
const getCarrinho = () => carrinho;

const lixeira = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>';
const itens = (n) => `${n} ${n === 1 ? 'item' : 'itens'}`;

function renderCarrinho() {
  const t = totais(carrinho);
  const badge = $('#carrinho-qtd');
  badge.hidden = !t.itens;
  badge.textContent = t.itens;
  badge.setAttribute('aria-label', itens(t.itens));
  const mini = $('#mini-carrinho');
  mini.innerHTML = !carrinho.length
    ? `<h2 class="mini-titulo">Seu carrinho está vazio</h2><p class="mini-vazio">Que tal dar uma olhada no <a href="estoque.html">estoque de cartas</a>?</p>`
    : `<h2 class="mini-titulo">Resumo do carrinho <small>(${itens(t.itens)})</small></h2>
      <ul class="mini-lista">${carrinho.map((i) => `<li>
        ${imagem(i.imagem, '', 'mini-img', '')}
        <div><p class="mini-nome">${i.qtd}x ${esc(nomeItem(i))}</p><p class="mini-det">${esc(detalhe(i))}</p></div>
        <div class="mini-dir"><p class="preco">${brl(i.preco * i.qtd)}</p>
          <button type="button" class="lixo" data-remover="${esc(i.id)}" aria-label="Remover ${esc(i.nome)}">${lixeira}</button></div>
      </li>`).join('')}</ul>
      <dl class="mini-totais">
        <div><dt>Subtotal</dt><dd>${brl(t.subtotal)}</dd></div>
        <div><dt>Retirada no balcão</dt><dd>Disponível (grátis)</dd></div>
        <div class="mini-total"><dt>Total</dt><dd>${brl(t.total)}</dd></div>
      </dl>
      <a class="btn" href="carrinho.html#resumo">Finalizar compra</a>
      <a class="btn btn-sec" href="carrinho.html">Ver meu carrinho</a>
      <p class="mini-nota">✓ Compra segura · Retirada grátis na loja física</p>`;
  ouvintes.forEach((fn) => fn(carrinho));
}

const avisoCarrinho = Object.assign(document.createElement('p'), { className: 'sr', role: 'status' });
document.body.append(avisoCarrinho);
document.addEventListener('click', (e) => {
  const r = e.target.closest('[data-remover]');
  if (r) {
    const i = carrinho.find((x) => x.id === r.dataset.remover);
    salvarCarrinho(mudarQtd(carrinho, r.dataset.remover, 0));
    avisoCarrinho.textContent = `${i?.nome ?? 'Item'} removido do carrinho.`;
    return;
  }
  const b = e.target.closest('[data-item]');
  if (!b) return;
  const item = JSON.parse(b.dataset.item);
  // Quantidade escolhida num campo ligado ao botão (data-qtd = id do campo); sem campo, soma 1.
  const q = Number(b.dataset.qtd && document.getElementById(b.dataset.qtd)?.value) || 1;
  const antes = carrinho.find((x) => x.id === item.id)?.qtd ?? 0;
  salvarCarrinho(adicionar(carrinho, item, q));
  const depois = carrinho.find((x) => x.id === item.id).qtd;
  const t = totais(carrinho);
  avisoCarrinho.textContent = depois === antes
    ? `${item.nome}: você já tem todo o estoque disponível no carrinho.`
    : `${item.nome} adicionado ao carrinho. ${itens(t.itens)} no carrinho.`;
  b.textContent = depois === antes ? 'Limite do estoque' : 'Adicionado ✓';
  setTimeout(() => { b.textContent = b.dataset.rotulo; }, 1500);
});
// Outra aba mudou o carrinho.
addEventListener('storage', (e) => { if (e.key === 'carrinho') { try { carrinho = JSON.parse(e.newValue) ?? []; } catch { carrinho = []; } renderCarrinho(); } });

const botaoAdd = (item, rotulo = 'Adicionar ao carrinho', extra = '') =>
  `<button type="button" class="btn btn-add" data-item="${esc(JSON.stringify(item))}" data-rotulo="${rotulo}" ${extra} aria-label="${rotulo}: ${esc(item.nome)}">${rotulo}</button>`;

// ---------- Favoritos (guardados no navegador) ----------
// Cada favorito guarda o item do carrinho + categoria (aba da página de favoritos) + linha de detalhe + quando entrou.
// shortcut: guarda preço e estoque do momento em que favoritou; com API real, buscar o valor atual.
let favoritos = [];
try { favoritos = JSON.parse(localStorage.getItem('favoritos')) ?? []; } catch { /* dado estragado: começa vazio */ }
const ouvintesFav = [];
const getFavoritos = () => favoritos;
function salvarFavoritos(lista) {
  favoritos = lista;
  localStorage.setItem('favoritos', JSON.stringify(lista));
  document.querySelectorAll('[data-fav]').forEach((b) => b.setAttribute('aria-pressed', favoritos.some((f) => f.id === b.dataset.fav)));
  ouvintesFav.forEach((fn) => fn(lista));
}
const aoMudarFavoritos = (fn) => ouvintesFav.push(fn);
addEventListener('storage', (e) => { if (e.key === 'favoritos') salvarFavoritos(JSON.parse(e.newValue ?? '[]')); });
const coracao = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/></svg>';
const botaoFav = (item, categoria, det = '') => {
  const fav = { ...item, categoria, det };
  return `<button type="button" class="fav" data-fav="${esc(item.id)}" data-fav-item="${esc(JSON.stringify(fav))}" aria-pressed="${favoritos.some((f) => f.id === item.id)}" aria-label="Favoritar: ${esc(item.nome)}">${coracao}</button>`;
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-fav]');
  if (!b) return;
  const ja = favoritos.some((f) => f.id === b.dataset.fav);
  salvarFavoritos(ja ? favoritos.filter((f) => f.id !== b.dataset.fav) : [{ ...JSON.parse(b.dataset.favItem), quando: Date.now() }, ...favoritos]);
  avisoCarrinho.textContent = ja ? 'Removido dos favoritos.' : 'Adicionado aos favoritos.';
});

// ---------- Chips de filtro por jogo ----------
function chips(nome, aoMudar) {
  const box = $(`[data-filtro="${nome}"]`);
  const opcoes = [{ id: 'todos', nome: 'Todos' }, ...D.jogos.filter((j) => j.id !== 'outros' && j.home !== false)];
  box.innerHTML = opcoes.map((j) =>
    `<button type="button" class="chip" data-jogo="${j.id}" aria-pressed="${j.id === 'todos'}" ${j.cor ? cor(j) : ''}>${esc(j.nome)}</button>`).join('');
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    box.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    aoMudar(b.dataset.jogo);
  });
}


// ---------- Busca com autocomplete (combobox ARIA) ----------
const input = $('#busca'), caixa = $('#busca-lista');
let ativo = -1;
function abrir(itens) {
  ativo = -1;
  input.removeAttribute('aria-activedescendant');
  caixa.innerHTML = itens.map((c, i) => `<li role="option" id="sug-${i}" aria-selected="false" data-url="estoque.html?jogo=${esc(c.jogo)}&amp;busca=${esc(encodeURIComponent(c.nome))}">
      <span class="sug-nome">${esc(c.nome)}</span>
      <span class="sug-ed">${esc(c.colecao)} · ${esc(c.condicao)} · ${esc(c.idioma)}</span>
      <span class="sug-preco">${brl(c.preco)}</span>
    </li>`).join('');
  caixa.hidden = !itens.length;
  input.setAttribute('aria-expanded', String(!!itens.length));
}
function marcar(i) {
  const opcoes = [...caixa.children];
  if (!opcoes.length) return;
  ativo = (i + opcoes.length) % opcoes.length;
  opcoes.forEach((o, k) => o.setAttribute('aria-selected', k === ativo));
  input.setAttribute('aria-activedescendant', opcoes[ativo].id);
  opcoes[ativo].scrollIntoView({ block: 'nearest' });
}
const ir = (li) => { location.href = li.dataset.url; };
// As sugestões vêm do estoque inteiro, carregado só quando a pessoa começa a digitar.
let estoque;
const carregarEstoque = () => (estoque ??= fetch('data/estoque.json').then((r) => r.json()).then((d) => d.cartas));
input.addEventListener('input', async () => abrir(buscar(await carregarEstoque(), input.value)));
input.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown') { e.preventDefault(); marcar(ativo + 1); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); marcar(ativo - 1); }
  else if (e.key === 'Escape') abrir([]);
  else if (e.key === 'Enter' && ativo >= 0) { e.preventDefault(); ir(caixa.children[ativo]); }
});
caixa.addEventListener('mousedown', (e) => { const li = e.target.closest('li'); if (li) { e.preventDefault(); ir(li); } });
input.addEventListener('blur', () => abrir([]));

renderCarrinho();

export { usuario, getFavoritos, salvarFavoritos, aoMudarFavoritos, botaoFav, coracao, itemDeCarta, detalhe, nomeItem, getCarrinho, salvarCarrinho, aoMudarCarrinho, lixeira, carregarEstoque, $, esc, cor, tag, imagem, CONDICAO, IDIOMA, D, jogo, agora, botaoAdd, chips };
