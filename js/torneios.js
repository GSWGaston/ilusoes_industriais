import { data, futuros } from './lib.js';
import { $, esc, D, agora, chips } from './comum.js';
import { cardEvento } from './eventos.js';

// Agenda completa: todos os eventos futuros, agrupados por mês, filtro por jogo e por vagas.
const proximos = futuros(D.eventos, agora);
const f = { jogo: new URLSearchParams(location.search).get('jogo') ?? 'todos', vagas: false };
const mes = (e) => { const s = data(e.data).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }); return s[0].toUpperCase() + s.slice(1); };

function render() {
  const lista = proximos
    .filter((e) => f.jogo === 'todos' || e.jogo === f.jogo || e.tipo === 'livre')
    .filter((e) => !f.vagas || !e.vagasTotal || e.vagasRestantes > 0);
  const grupos = Map.groupBy(lista, mes);
  $('#tr-total').textContent = `${lista.length} ${lista.length === 1 ? 'evento' : 'eventos'}`;
  $('#tr-meses').innerHTML = [...grupos].map(([m, evs], i) => `
    <section class="tr-mes" aria-labelledby="tr-m${i}">
      <h2 id="tr-m${i}">${esc(m)}</h2>
      <ol class="agenda-lista">${evs.map(cardEvento).join('')}</ol>
    </section>`).join('') || '<p class="vazio">Nenhum evento deste jogo marcado por enquanto.</p>';
}
chips('torneios', (j) => { f.jogo = j; render(); });
document.querySelectorAll('[data-filtro="torneios"] button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.jogo === f.jogo));
$('#tr-vagas').addEventListener('change', (e) => { f.vagas = e.target.checked; render(); });
render();
