import { brl, data, diaCurto, ddmm, hora, statusVagas, statusLoja, futuros, buscar, filtrarCartas } from './lib.js';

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
  itensCarrinho++;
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

// ---------- Hero: evento em destaque ----------
const proximos = futuros(D.eventos, agora);
const dest = proximos.find((e) => e.destaque) ?? proximos[0];
if (dest) {
  const d = data(dest.data), s = statusVagas(dest);
  $('#destaque').innerHTML = `
    <p class="destaque-rotulo">Evento em destaque</p>
    <h2>${esc(dest.titulo)}</h2>
    <p class="destaque-quando"><time datetime="${esc(dest.data)}">${diaCurto(d)}, ${ddmm(d)} às ${hora(d)}</time> · ${esc(dest.formato)} · ${brl(dest.preco)}</p>
    ${dest.descricao ? `<p class="destaque-desc">${esc(dest.descricao)}</p>` : ''}
    <div class="destaque-pe">
      ${imagem(dest.imagem, dest.titulo, 'destaque-img', 'arte do evento')}
      <div>
        <p class="st-${s.classe}">${esc(s.rotulo)}</p>
        <a class="btn" href="${esc(dest.url)}" aria-label="Inscrever-se: ${esc(dest.titulo)}">Inscrever-se</a>
      </div>
    </div>`;
} else $('#destaque').remove();

// ---------- Agenda ----------
function renderAgenda(filtro = 'todos') {
  const lista = proximos.filter((e) => filtro === 'todos' || e.jogo === filtro || e.tipo === 'livre').slice(0, 6);
  $('#agenda-lista').innerHTML = lista.map((e) => {
    const d = data(e.data), j = jogo[e.jogo], s = statusVagas(e);
    const ocupacao = e.vagasTotal ? Math.round(100 * (1 - e.vagasRestantes / e.vagasTotal)) : 0;
    const quando = `${diaCurto(d)} ${ddmm(d)}`;
    const acao = s.classe === 'esgotado'
      ? `<a class="btn btn-sec" href="${esc(e.url)}" aria-label="Entrar na lista de espera: ${esc(e.titulo)}, ${quando}">Lista de espera</a>`
      : `<a class="btn" href="${esc(e.url)}" aria-label="${e.tipo === 'livre' ? 'Saiba mais' : 'Inscrever-se'}: ${esc(e.titulo)}, ${quando}">${e.tipo === 'livre' ? 'Saiba mais' : 'Inscrever-se'}</a>`;
    return `<li class="ev" ${cor(j)}>
      <time class="ev-data" datetime="${esc(e.data)}"><span>${diaCurto(d)}</span><b>${ddmm(d)}</b><span>${hora(d)}</span></time>
      <div class="ev-info">${tag(j)}<h3>${esc(e.titulo)}</h3><p>${esc(e.formato)}</p></div>
      <p class="ev-preco">${brl(e.preco)}</p>
      <div class="ev-vagas st-${s.classe}">
        <span>${esc(s.rotulo)}</span>
        ${e.vagasTotal ? `<span class="barra" aria-hidden="true"><span style="width:${ocupacao}%"></span></span>` : ''}
      </div>
      ${acao}
    </li>`;
  }).join('') || '<li class="vazio">Nenhum evento deste jogo marcado. Veja a agenda completa.</li>';
}
renderAgenda();
chips('agenda', renderAgenda);

// ---------- Atalhos por jogo (+ boardgames) ----------
const bg = D.outros.find((o) => o.id === 'boardgames');
const atalhos = [...D.jogos.filter((j) => j.id !== 'outros'),
  ...(bg ? [{ ...jogo.outros, id: 'atalho-boardgames', nome: bg.nome, url: bg.url, imagem: bg.imagem }] : [])];
$('#jogos-lista').innerHTML = atalhos.map((j) => `
  <li class="jogo" ${cor(j)} id="${esc(j.id)}">
    ${imagem(j.imagem, '', 'jogo-img', 'arte do jogo')}
    <a href="${esc(j.url)}">${esc(j.nome)}</a>
  </li>`).join('');

// ---------- Lançamentos e pré-vendas ----------
const porData = (a, b) => (a.status === b.status ? data(a.data) - data(b.data) : a.status === 'pre-venda' ? -1 : 1);
$('#lanc-lista').innerHTML = [...D.lancamentos].sort(porData).slice(0, 6).map((l) => {
  const j = jogo[l.jogo], d = ddmm(data(l.data)), pre = l.status === 'pre-venda';
  return `<li class="produto">
    ${imagem(l.imagem, l.nome, 'produto-img')}
    <div class="produto-txt">
      <span class="selos">${tag(j)}${pre ? '<span class="selo selo-pre">Pré-venda</span>' : ''}${l.ultimas ? '<span class="selo selo-alerta">Últimas unidades</span>' : ''}</span>
      <h3><a href="${esc(l.url)}">${esc(l.nome)}</a></h3>
      <p class="produto-data">${pre ? `Chega em ${d}` : `Lançado em ${d}`}</p>
      <div class="produto-pe">
        <p class="preco">${brl(l.preco)}</p>
        ${botaoAdd(l.nome, pre ? 'Reservar' : 'Adicionar')}
      </div>
    </div>
  </li>`;
}).join('');

// ---------- Cartas em destaque ----------
const POR_PAGINA = 8;
const filtro = { jogo: 'todos', idioma: 'todos', ordem: 'valor' };
let mostrando = POR_PAGINA;
const semanaAtras = new Date(agora); semanaAtras.setDate(semanaAtras.getDate() - 7);

function renderCartas() {
  const lista = filtrarCartas(D.cartas, filtro);
  $('#cartas-total').textContent = `${lista.length} ${lista.length === 1 ? 'carta' : 'cartas'}`;
  $('#cartas-grade').innerHTML = lista.slice(0, mostrando).map((c) => {
    const j = jogo[c.jogo];
    const nova = data(c.entrada) >= semanaAtras;
    return `<li class="carta" ${cor(j)}>
      <div class="carta-img-box">${imagem(c.imagem, `${c.nome} – ${c.edicao}`, 'carta-img', 'imagem da carta')}${nova ? '<span class="nova">Nova</span>' : ''}</div>
      <div class="carta-txt">
        <ul class="atributos">
          <li class="tag" ${cor(j)}>${esc(j.nome)}</li>
          <li><abbr title="${esc(CONDICAO[c.condicao] ?? c.condicao)}">${esc(c.condicao)}</abbr></li>
          <li><abbr title="${esc(IDIOMA[c.idioma] ?? c.idioma)}">${esc(c.idioma)}</abbr></li>
          ${c.foil ? '<li class="foil">Foil</li>' : ''}
        </ul>
        <h3><a href="${esc(c.url)}">${esc(c.nome)}</a></h3>
        <p class="carta-ed">${esc(c.edicao)} · ${esc(c.numero)}</p>
        <p class="carta-ed raridade">${esc(c.raridade)}</p>
        <div class="carta-pe">
          <p class="preco">${brl(c.preco)}</p>
          <p class="estoque">${c.quantidade === 1 ? 'Última unidade' : `${c.quantidade} em estoque`}</p>
        </div>
        ${botaoAdd(c.nome)}
      </div>
    </li>`;
  }).join('') || '<li class="vazio">Nenhuma carta com esses filtros.</li>';
  $('#cartas-mais').hidden = lista.length <= mostrando;
}
renderCartas();
chips('cartas', (j) => { filtro.jogo = j; mostrando = POR_PAGINA; renderCartas(); });
$('#f-idioma').addEventListener('change', (e) => { filtro.idioma = e.target.value; mostrando = POR_PAGINA; renderCartas(); });
$('#f-ordem').addEventListener('change', (e) => { filtro.ordem = e.target.value; renderCartas(); });
$('#cartas-mais').addEventListener('click', () => {
  const primeiraNova = mostrando;
  mostrando += POR_PAGINA;
  renderCartas();
  $('#cartas-grade').children[primeiraNova]?.querySelector('a')?.focus();
});

// ---------- Outros produtos ----------
$('#outros-lista').innerHTML = D.outros.map((o) => `
  <li class="outro">
    ${imagem(o.imagem, '', 'outro-img')}
    <div><a href="${esc(o.url)}">${esc(o.nome)}</a><p>${esc(o.descricao)}</p></div>
  </li>`).join('');

// ---------- Faixas que rolam de lado: setas só quando há o que rolar ----------
document.querySelectorAll('.trilho').forEach((t) => {
  const lista = t.querySelector('.rolagem');
  const nome = t.closest('section').querySelector('h2').textContent;
  const seta = (dir, rotulo) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', className: `seta seta-${dir}`, innerHTML: dir === 'ant' ? '‹' : '›' });
    b.setAttribute('aria-label', `${rotulo}: ${nome}`);
    b.addEventListener('click', () => lista.scrollBy({ left: (dir === 'ant' ? -1 : 1) * lista.clientWidth * 0.8, behavior: 'smooth' }));
    t.append(b);
    return b;
  };
  const ant = seta('ant', 'Anterior'), prox = seta('prox', 'Próximo');
  const atualizar = () => {
    ant.hidden = lista.scrollLeft < 4;
    prox.hidden = lista.scrollLeft + lista.clientWidth >= lista.scrollWidth - 4;
  };
  lista.addEventListener('scroll', atualizar, { passive: true });
  addEventListener('resize', atualizar);
  atualizar();
});

// ---------- Busca com autocomplete (combobox ARIA) ----------
const input = $('#busca'), caixa = $('#busca-lista');
let ativo = -1;
function abrir(itens) {
  ativo = -1;
  input.removeAttribute('aria-activedescendant');
  caixa.innerHTML = itens.map((c, i) => `<li role="option" id="sug-${i}" aria-selected="false" data-url="${esc(c.url)}">
      <span class="sug-nome">${esc(c.nome)}</span>
      <span class="sug-ed">${esc(c.edicao)} · ${esc(c.condicao)} · ${esc(c.idioma)}</span>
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
input.addEventListener('input', () => abrir(buscar(D.cartas, input.value)));
input.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown') { e.preventDefault(); marcar(ativo + 1); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); marcar(ativo - 1); }
  else if (e.key === 'Escape') abrir([]);
  else if (e.key === 'Enter' && ativo >= 0) { e.preventDefault(); ir(caixa.children[ativo]); }
});
caixa.addEventListener('mousedown', (e) => { const li = e.target.closest('li'); if (li) { e.preventDefault(); ir(li); } });
input.addEventListener('blur', () => abrir([]));
