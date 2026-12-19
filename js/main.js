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
const imagem = (src, alt, classe) => src
  ? `<img class="${classe}" src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async">`
  : `<div class="${classe} ph" aria-hidden="true">imagem</div>`;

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

// ---------- Hero: esta semana ----------
const proximos = futuros(D.eventos, agora);
const fimSemana = new Date(agora); fimSemana.setDate(fimSemana.getDate() + 7);
const semana = proximos.filter((e) => data(e.data) < fimSemana);
$('#semana-lista').innerHTML = (semana.length ? semana : proximos.slice(0, 3)).slice(0, 5).map((e) => {
  const d = data(e.data), j = jogo[e.jogo], s = statusVagas(e);
  return `<li class="sem-item" ${cor(j)}>
    <time datetime="${esc(e.data)}"><b>${diaCurto(d)}</b> ${hora(d)}</time>
    <span class="sem-txt"><span>${esc(e.titulo)}</span><small class="st-${s.classe}">${esc(s.rotulo)}</small></span>
  </li>`;
}).join('') || '<li>Nenhum evento marcado.</li>';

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

// ---------- Atalhos por jogo ----------
$('#jogos-lista').innerHTML = D.jogos.filter((j) => j.id !== 'outros').map((j) => `
  <li class="jogo" ${cor(j)} id="${esc(j.id)}">
    <h3><a href="${esc(j.url)}">${esc(j.nome)}</a></h3>
    <ul>
      <li><a href="${esc(j.url)}">Cartas avulsas</a></li>
      <li><a href="${esc(j.url)}">Selados</a></li>
      <li><a href="#agenda">Torneios</a></li>
    </ul>
  </li>`).join('');

// ---------- Lançamentos por jogo ----------
const porData = (a, b) => (a.status === b.status ? data(a.data) - data(b.data) : a.status === 'pre-venda' ? -1 : 1);
$('#lanc-grupos').innerHTML = D.jogos.map((j) => {
  const itens = D.lancamentos.filter((l) => l.jogo === j.id).sort(porData);
  if (!itens.length) return '';
  return `<article class="lanc-grupo" ${cor(j)}>
    <h3>${esc(j.nome)}</h3>
    <ul>${itens.map((l) => {
      const d = ddmm(data(l.data));
      const quando = l.status === 'pre-venda' ? `Pré-venda · chega ${d}` : `Lançado em ${d}`;
      return `<li class="lanc">
        ${imagem(l.imagem, l.nome, 'lanc-img')}
        <div class="lanc-txt">
          <a href="${esc(l.url)}">${esc(l.nome)}</a>
          <span class="selos"><span class="selo ${l.status === 'pre-venda' ? 'selo-pre' : ''}">${quando}</span>${l.ultimas ? '<span class="selo selo-alerta">Últimas unidades</span>' : ''}</span>
        </div>
        <p class="preco">${brl(l.preco)}</p>
      </li>`;
    }).join('')}</ul>
  </article>`;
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
      <div class="carta-img-box">${imagem(c.imagem, `${c.nome} – ${c.edicao}`, 'carta-img')}${nova ? '<span class="nova">Nova</span>' : ''}</div>
      <div class="carta-txt">
        ${tag(j)}
        <h3><a href="${esc(c.url)}">${esc(c.nome)}</a></h3>
        <p class="carta-ed">${esc(c.edicao)} · ${esc(c.numero)}</p>
        <ul class="atributos">
          <li><abbr title="${esc(CONDICAO[c.condicao] ?? c.condicao)}">${esc(c.condicao)}</abbr></li>
          <li><abbr title="${esc(IDIOMA[c.idioma] ?? c.idioma)}">${esc(c.idioma)}</abbr></li>
          ${c.foil ? '<li>Foil</li>' : ''}
          <li class="raridade">${esc(c.raridade)}</li>
        </ul>
        <div class="carta-pe">
          <p class="preco">${brl(c.preco)}</p>
          <p class="estoque">${c.quantidade === 1 ? 'Última unidade' : `${c.quantidade} em estoque`}</p>
        </div>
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
    ${imagem(o.imagem, o.nome, 'outro-img')}
    <a href="${esc(o.url)}">${esc(o.nome)}</a>
    <p>${esc(o.descricao)}</p>
  </li>`).join('');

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
