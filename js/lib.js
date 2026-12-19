// Funções puras (sem DOM), testadas em tests/lib.test.mjs.

const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

export const brl = (n) =>
  n === 0 ? 'Grátis' : n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// "2027-01-16" sem hora seria lido como UTC; com "T00:00" vira hora local.
export const data = (s) => new Date(s.length === 10 ? s + 'T00:00' : s);

export const diaCurto = (d) => DIAS[d.getDay()];
export const ddmm = (d) => d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
export const hora = (d) => d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }).replace(':00', 'h').replace(':', 'h');

export function statusVagas(ev) {
  if (ev.vagasTotal == null) return { rotulo: 'Entrada livre', classe: 'livre' };
  if (ev.vagasRestantes <= 0) return { rotulo: 'Esgotado', classe: 'esgotado' };
  const texto = `${ev.vagasRestantes} de ${ev.vagasTotal} vagas`;
  if (ev.vagasRestantes / ev.vagasTotal <= 0.2) return { rotulo: `Lotando · ${texto}`, classe: 'lotando' };
  return { rotulo: texto, classe: 'aberto' };
}

const minutos = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const hhmmCurto = (hhmm) => hhmm.replace(':00', 'h').replace(':', 'h');

export function statusLoja(horarios, agora) {
  const hoje = horarios.find((h) => h.dia === agora.getDay());
  const min = agora.getHours() * 60 + agora.getMinutes();
  if (hoje?.abre && min >= minutos(hoje.abre) && min < minutos(hoje.fecha)) {
    return { aberta: true, texto: `Aberto agora · até ${hhmmCurto(hoje.fecha)}` };
  }
  // Próxima abertura: hoje mais tarde ou num dos próximos 7 dias.
  for (let i = 0; i < 8; i++) {
    const dia = (agora.getDay() + i) % 7;
    const h = horarios.find((x) => x.dia === dia);
    if (!h?.abre || (i === 0 && min >= minutos(h.abre))) continue;
    const quando = i === 0 ? 'hoje' : i === 1 ? 'amanhã' : DIAS[dia];
    return { aberta: false, texto: `Fechado · abre ${quando} às ${hhmmCurto(h.abre)}` };
  }
  return { aberta: false, texto: 'Fechado' };
}

export const futuros = (eventos, hoje) =>
  eventos.filter((e) => data(e.data) >= hoje).sort((a, b) => data(a.data) - data(b.data));

const normal = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function buscar(cartas, termo, limite = 6) {
  const t = normal(termo.trim());
  if (t.length < 2) return [];
  return cartas.filter((c) => normal(`${c.nome} ${c.colecao ?? c.edicao}`).includes(t)).slice(0, limite);
}

const ORDENS = {
  valor: (a, b) => b.preco - a.preco,
  menor: (a, b) => a.preco - b.preco,
  novas: (a, b) => data(b.entrada) - data(a.entrada),
  az: (a, b) => a.nome.localeCompare(b.nome, 'pt-BR'),
  za: (a, b) => b.nome.localeCompare(a.nome, 'pt-BR'),
};
const CAMPOS = ['jogo', 'idioma', 'raridade', 'tipo', 'colecao', 'condicao'];

// Filtros com valor 'todos' (ou vazio) não restringem. `estoque` deixa só quantidade > 0; `busca` procura no nome e na coleção.
export function filtrarCartas(cartas, f = {}) {
  const t = normal((f.busca ?? '').trim());
  return cartas
    .filter((c) => CAMPOS.every((k) => !f[k] || f[k] === 'todos' || c[k] === f[k]))
    .filter((c) => !f.estoque || c.quantidade > 0)
    .filter((c) => !t || normal(`${c.nome} ${c.colecao ?? c.edicao}`).includes(t))
    .sort(ORDENS[f.ordem ?? 'valor']);
}

// Números de página a mostrar: primeira, última e vizinhas da atual, com '…' nos saltos.
export function paginas(total, atual) {
  const ps = [...new Set([1, atual - 1, atual, atual + 1, total])].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  return ps.flatMap((n, i) => (i && n - ps[i - 1] > 1 ? ['…', n] : [n]));
}

// ---------- Carrinho ----------
// Soma qtd ao item (ou o inclui), sem passar do estoque (max). Devolve uma lista nova.
export function adicionar(lista, item, qtd = 1) {
  const atual = lista.find((i) => i.id === item.id);
  const q = Math.min((atual?.qtd ?? 0) + qtd, item.max ?? Infinity);
  return atual ? lista.map((i) => (i.id === item.id ? { ...i, qtd: q } : i)) : [...lista, { ...item, qtd: q }];
}
// Define a quantidade (1..max); 0 ou menos remove o item.
export function mudarQtd(lista, id, qtd) {
  return qtd < 1 ? lista.filter((i) => i.id !== id)
    : lista.map((i) => (i.id === id ? { ...i, qtd: Math.min(qtd, i.max ?? Infinity) } : i));
}
// Cartas avulsas (com sleeve opcional, cobrado por carta) + entrega.
export function totais(lista, { sleeve = 0, frete = 0 } = {}) {
  const itens = lista.reduce((s, i) => s + i.qtd, 0);
  const subtotal = lista.reduce((s, i) => s + i.preco * i.qtd, 0);
  const cartas = lista.filter((i) => i.carta).reduce((s, i) => s + i.qtd, 0);
  const sleeves = sleeve * cartas;
  return { itens, subtotal, cartas, sleeves, total: subtotal + sleeves + frete };
}

// ---------- Boardgames ----------
// Filtros: busca (nome ou editora), categoria, editora, jogadores (quantos vão jogar), estoque, mini (só itens com mini:true) e ordem.
export function filtrarTabuleiro(jogos, f = {}) {
  const t = normal((f.busca ?? '').trim());
  const n = Number(f.jogadores) || 0;
  return jogos
    .filter((j) => !f.categoria || f.categoria === 'todos' || j.categoria === f.categoria)
    .filter((j) => !f.editora || f.editora === 'todos' || j.editora === f.editora)
    .filter((j) => !n || (j.jogadoresMin <= n && n <= j.jogadoresMax))
    .filter((j) => !f.estoque || j.quantidade > 0)
    .filter((j) => !f.mini || j.mini)
    .filter((j) => !t || normal(`${j.nome} ${j.editora}`).includes(t))
    .sort(ORDENS[f.ordem ?? 'az']);
}

// ---------- Buylist ----------
// Oferta de compra: % do preço de venda em dinheiro; crédito na loja vale +15%.
// shortcut: percentual fixo de exemplo, trocar pela tabela real da loja (por jogo/raridade) quando existir.
// shortcut: frete fixo de exemplo; trocar pela cotação dos Correios/plataforma quando houver backend.
export const FRETE_EXEMPLO = 24.9;
export const BUYLIST = { dinheiro: 0.5, bonusCredito: 0.15 };
export function oferta(preco) {
  const dinheiro = Math.round(preco * BUYLIST.dinheiro * 100) / 100;
  return { dinheiro, credito: Math.round(dinheiro * (1 + BUYLIST.bonusCredito) * 100) / 100 };
}
