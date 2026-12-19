import { brl, data, statusLoja, buscar } from './lib.js';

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
const links = { mapa: L.mapaUrl, whatsapp: L.whatsapp, instagram: L.instagram, discord: L.discord,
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
$('#horarios').innerHTML = [2, 3, 4, 5, 6, 0, 1].map((d) => {
  const h = L.horarios.find((x) => x.dia === d);
  const atual = d === agora.getDay() ? ' class="hoje"' : '';
  return `<tr${atual}><th scope="row">${NOMES_DIA[d]}</th><td>${h?.abre ? `${h.abre}–${h.fecha}` : 'Fechado'}</td></tr>`;
}).join('');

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

// ---------- Carrinho (só o contador; o carrinho de verdade é da plataforma) ----------
let itensCarrinho = 0;
const avisoCarrinho = Object.assign(document.createElement('p'), { className: 'sr', role: 'status' });
document.body.append(avisoCarrinho);
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-add]');
  if (!b) return;
  // Quantidade escolhida num campo ligado ao botão (data-qtd = id do campo); sem campo, soma 1.
  itensCarrinho += Number(b.dataset.qtd && document.getElementById(b.dataset.qtd)?.value) || 1;
  $('#carrinho-qtd').hidden = false;
  $('#carrinho-qtd').textContent = itensCarrinho;
  avisoCarrinho.textContent = `${b.dataset.add} adicionado ao carrinho. ${itensCarrinho} ${itensCarrinho === 1 ? 'item' : 'itens'} no carrinho.`;
  b.textContent = 'Adicionado ✓';
  setTimeout(() => { b.textContent = b.dataset.rotulo; }, 1500);
});
const botaoAdd = (nome, rotulo = 'Adicionar ao carrinho') =>
  `<button type="button" class="btn btn-add" data-add="${esc(nome)}" data-rotulo="${rotulo}" aria-label="${rotulo}: ${esc(nome)}">${rotulo}</button>`;

// ---------- Chips de filtro por jogo ----------
function chips(nome, aoMudar) {
  const box = $(`[data-filtro="${nome}"]`);
  const opcoes = [{ id: 'todos', nome: 'Todos' }, ...D.jogos.filter((j) => j.id !== 'outros')];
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

export { carregarEstoque, $, esc, cor, tag, imagem, CONDICAO, IDIOMA, D, jogo, agora, botaoAdd, chips };
