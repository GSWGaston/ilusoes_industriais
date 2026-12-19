import { brl, data, ddmm, hora, statusVagas, futuros } from './lib.js';
import { $, esc, cor, tag, D, jogo, agora, botaoAdd } from './comum.js';
import { cardEvento } from './eventos.js';

// Detalhe de um evento: torneio.html?id=ev1. A inscrição é um "ingresso" que vai para o carrinho, como no site antigo.
const e = D.eventos.find((x) => x.id === new URLSearchParams(location.search).get('id'));

if (!e) {
  $('#tn-corpo').innerHTML = '<div class="vazio"><h1>Evento não encontrado</h1><p>Veja a <a href="torneios.html">agenda completa</a>.</p></div>';
} else {
  const d = data(e.data), j = jogo[e.jogo], s = statusVagas(e);
  const passou = d < agora;
  document.title = `${e.titulo} · Ilusões Industriais`;
  $('#tn-migalhas').insertAdjacentHTML('beforeend', `<li><span aria-current="page">${esc(e.titulo)}</span></li>`);
  const dia = d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const ocupacao = e.vagasTotal ? Math.round(100 * (1 - e.vagasRestantes / e.vagasTotal)) : 0;
  const icone = ['pokemon', 'magic', 'yugioh', 'lorcana'].includes(e.jogo) ? `<img class="ev-icone" src="img/icones/${e.jogo}.svg" alt="">` : '';
  const ingresso = { id: `ing-${e.id}`, nome: `Ingresso: ${e.titulo} (${ddmm(d)} ${hora(d)})`, preco: e.preco, max: e.vagasRestantes, jogo: e.jogo };
  const acao = passou ? '<p class="tn-aviso">As inscrições para este evento foram encerradas.</p>'
    : e.tipo === 'livre' ? '<p class="tn-aviso">Entrada livre: é só chegar no horário. Traga seu deck!</p>'
    : s.classe === 'esgotado' ? '<button type="button" class="btn btn-sec" data-espera>Entrar na lista de espera</button>'
    : botaoAdd(ingresso, 'Inscrever-se (adicionar ingresso ao carrinho)');
  // shortcut: premiação e descrição genéricas quando o evento não traz os campos; preencher no cadastro do evento.
  const premiacao = e.premiacao ?? (e.tipo === 'livre' ? 'Sem premiação: partidas casuais.' : 'Crédito na loja para os melhores colocados, conforme o número de participantes.');
  $('#tn-corpo').innerHTML = `<article class="tn" ${cor(j)}>
    <div class="ev-arte tn-arte">${e.imagem ? `<img src="${esc(e.imagem)}" alt="">` : icone}${tag(j)}</div>
    <div class="tn-info">
      <h1>${esc(e.titulo)}</h1>
      <dl class="tn-dados">
        <div><dt>Data</dt><dd><time datetime="${esc(e.data)}">${dia}</time></dd></div>
        <div><dt>Horário</dt><dd>${hora(d)}</dd></div>
        <div><dt>${e.tipo === 'livre' ? 'Jogos' : 'Formato'}</dt><dd>${esc(e.formato)}</dd></div>
        <div><dt>Local</dt><dd>Ilusões Industriais – ${esc(D.loja.endereco)}, ${esc(D.loja.cidade)}</dd></div>
        <div><dt>Inscrição</dt><dd>${e.preco ? brl(e.preco) : 'Grátis'}</dd></div>
        <div><dt>Premiação</dt><dd>${esc(premiacao)}</dd></div>
      </dl>
      ${e.descricao ? `<p class="tn-desc">${esc(e.descricao)}</p>` : ''}
      <div class="ev-vagas st-${s.classe}"><span>${esc(s.rotulo)}</span>${e.vagasTotal ? `<span class="barra" aria-hidden="true"><span style="width:${ocupacao}%"></span></span>` : ''}</div>
      <div class="tn-acao">${acao}</div>
      <p id="tn-msg" class="cart-msg" role="status"></p>
    </div>
  </article>`;
  const outros = futuros(D.eventos, agora).filter((x) => x.id !== e.id && (x.jogo === e.jogo || e.tipo === 'livre')).slice(0, 3);
  if (outros.length) { $('.tn-outros').hidden = false; $('#tn-outros').innerHTML = outros.map(cardEvento).join(''); }
  // shortcut: lista de espera só confirma na tela; a real depende de cadastro na plataforma da loja.
  $('#tn-corpo').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-espera]');
    if (b) { b.disabled = true; b.textContent = 'Você está na lista de espera ✓'; $('#tn-msg').textContent = 'Avisaremos se abrir uma vaga.'; }
  });
}
