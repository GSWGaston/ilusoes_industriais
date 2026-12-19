import { brl, data, diaCurto, ddmm, hora, statusVagas, futuros, filtrarCartas } from './lib.js';
import { $, esc, cor, tag, imagem, CONDICAO, IDIOMA, D, jogo, agora, botaoAdd, chips, itemDeCarta } from './comum.js';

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
        ${botaoAdd({ id: l.id, nome: l.nome, preco: l.preco, jogo: l.jogo, imagem: l.imagem }, pre ? 'Reservar' : 'Adicionar')}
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
        ${botaoAdd(itemDeCarta(c))}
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
