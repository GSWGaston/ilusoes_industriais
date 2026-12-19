import { brl, data, diaCurto, ddmm, hora, statusVagas } from './lib.js';
import { esc, cor, tag, jogo } from './comum.js';

// Card de evento, usado na agenda da home e na página de torneios.
export function cardEvento(e) {
    const d = data(e.data), j = jogo[e.jogo], s = statusVagas(e);
    const ocupacao = e.vagasTotal ? Math.round(100 * (1 - e.vagasRestantes / e.vagasTotal)) : 0;
    const quando = `${diaCurto(d)} ${ddmm(d)}`;
    const acao = s.classe === 'esgotado'
      ? `<a class="btn btn-sec" href="torneio.html?id=${esc(e.id)}" aria-label="Entrar na lista de espera: ${esc(e.titulo)}, ${quando}">Lista de espera</a>`
      : `<a class="btn" href="torneio.html?id=${esc(e.id)}" aria-label="${e.tipo === 'livre' ? 'Saiba mais' : 'Inscrever-se'}: ${esc(e.titulo)}, ${quando}">${e.tipo === 'livre' ? 'Saiba mais' : 'Inscrever-se'}</a>`;
    // Sem foto do evento: fundo na cor do jogo com o ícone dele (img/icones/<jogo>.svg).
    const icone = ['pokemon', 'magic', 'yugioh', 'lorcana'].includes(e.jogo) ? `<img class="ev-icone" src="img/icones/${e.jogo}.svg" alt="">` : '';
    return `<li class="ev" ${cor(j)}>
      <div class="ev-arte">
        ${e.imagem ? `<img src="${esc(e.imagem)}" alt="" loading="lazy" decoding="async">` : icone}
        <time class="ev-data" datetime="${esc(e.data)}">${ddmm(d)} · ${diaCurto(d)} · ${hora(d)}</time>
        ${tag(j)}
      </div>
      <div class="ev-corpo">
        <h3><a href="torneio.html?id=${esc(e.id)}">${esc(e.titulo)}</a></h3>
        <p class="ev-formato">${e.tipo === 'livre' ? esc(e.formato) : `Formato: ${esc(e.formato)}`}</p>
        <div class="ev-vagas st-${s.classe}">
          <span>${esc(s.rotulo)}</span>
          ${e.vagasTotal ? `<span class="barra" aria-hidden="true"><span style="width:${ocupacao}%"></span></span>` : ''}
        </div>
        <div class="ev-pe">
          <p class="ev-preco">${e.preco ? brl(e.preco) : 'Grátis'}</p>
          ${acao}
        </div>
      </div>
    </li>`;
}
