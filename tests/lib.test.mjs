// Rode na raiz do projeto com: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { statusVagas, statusLoja, futuros, buscar, filtrarCartas, paginas, data, adicionar, mudarQtd, totais, filtrarTabuleiro, oferta } from '../js/lib.js';

const dados = JSON.parse(readFileSync(new URL('../data/home.json', import.meta.url)));
const { horarios } = dados.loja;

test('status de vagas', () => {
  assert.equal(statusVagas({ vagasTotal: null }).classe, 'livre');
  assert.equal(statusVagas({ vagasTotal: 32, vagasRestantes: 0 }).classe, 'esgotado');
  assert.equal(statusVagas({ vagasTotal: 38, vagasRestantes: 6 }).classe, 'lotando');
  assert.equal(statusVagas({ vagasTotal: 24, vagasRestantes: 15 }).rotulo, '15 de 24 vagas');
});

test('loja aberta/fechada', () => {
  // Sábado 19/12/2026: abre 10h, fecha 20h.
  assert.equal(statusLoja(horarios, data('2026-12-19T15:00')).texto, 'Aberto agora · até 20h');
  assert.equal(statusLoja(horarios, data('2026-12-19T08:00')).texto, 'Fechado · abre hoje às 10h');
  // Sábado 21h -> dom e seg fechados -> terça.
  assert.equal(statusLoja(horarios, data('2026-12-19T21:00')).texto, 'Fechado · abre ter às 13h');
  assert.equal(statusLoja(horarios, data('2026-12-21T12:00')).texto, 'Fechado · abre amanhã às 13h');
});

test('eventos futuros em ordem', () => {
  const r = futuros(dados.eventos, data('2026-12-23'));
  assert.equal(r[0].id, 'ev3');
  assert.ok(r.every((e) => data(e.data) >= data('2026-12-23')));
});

test('busca ignora acento e caixa', () => {
  assert.equal(buscar(dados.cartas, 'faiscas')[0].id, 'c2');
  assert.equal(buscar(dados.cartas, 'x').length, 0);
});

test('filtro e ordem das cartas', () => {
  const r = filtrarCartas(dados.cartas, { jogo: 'magic', ordem: 'valor' });
  assert.deepEqual(r.map((c) => c.id), ['c5', 'c4', 'c6']);
  assert.ok(filtrarCartas(dados.cartas, { idioma: 'JP' }).every((c) => c.idioma === 'JP'));
});

test('filtros avançados do estoque', () => {
  const { cartas } = JSON.parse(readFileSync(new URL('../data/estoque.json', import.meta.url)));
  const f = { jogo: 'pokemon', condicao: 'NM', idioma: 'PT', estoque: true, ordem: 'az' };
  const r = filtrarCartas(cartas, f);
  assert.ok(r.length > 0);
  assert.ok(r.every((c) => c.jogo === 'pokemon' && c.condicao === 'NM' && c.idioma === 'PT' && c.quantidade > 0));
  assert.ok(r.every((c, i) => !i || r[i - 1].nome.localeCompare(c.nome, 'pt-BR') <= 0));
  assert.ok(filtrarCartas(cartas, { busca: 'CHARIZARD' }).every((c) => c.nome.startsWith('Charizard')));
  assert.equal(filtrarCartas(cartas, { jogo: 'todos' }).length, cartas.length);
});

test('paginação', () => {
  assert.deepEqual(paginas(1, 1), [1]);
  assert.deepEqual(paginas(5, 1), [1, 2, '…', 5]);
  assert.deepEqual(paginas(218, 50), [1, '…', 49, 50, 51, '…', 218]);
  assert.deepEqual(paginas(3, 2), [1, 2, 3]);
});

test('carrinho: soma, limita ao estoque, remove e totaliza', () => {
  const a = { id: 'e1', preco: 10, max: 3, carta: true }, b = { id: 'l1', preco: 50 };
  let c = adicionar([], a, 2);
  c = adicionar(c, a, 5);
  assert.equal(c[0].qtd, 3);
  c = adicionar(c, b);
  assert.deepEqual(totais(c, { sleeve: 1, frete: 20 }), { itens: 4, subtotal: 80, cartas: 3, sleeves: 3, total: 103 });
  assert.equal(mudarQtd(c, 'e1', 9)[0].qtd, 3);
  assert.equal(mudarQtd(c, 'e1', 0).length, 1);
});

test('boardgames: jogadores, categoria, busca, estoque e ordem', () => {
  const j = [
    { nome: 'Catan', editora: 'Devir', categoria: 'Estratégia', jogadoresMin: 3, jogadoresMax: 4, quantidade: 2, preco: 300 },
    { nome: 'Dixit', editora: 'Galápagos', categoria: 'Party', jogadoresMin: 3, jogadoresMax: 8, quantidade: 0, preco: 160 },
    { nome: 'Azul', editora: 'Galápagos', categoria: 'Abstrato', jogadoresMin: 2, jogadoresMax: 4, quantidade: 1, preco: 280 },
  ];
  assert.deepEqual(filtrarTabuleiro(j, { jogadores: 2 }).map((x) => x.nome), ['Azul']);
  assert.deepEqual(filtrarTabuleiro(j, { jogadores: 6 }).map((x) => x.nome), ['Dixit']);
  assert.deepEqual(filtrarTabuleiro([{ nome: 'DS', mini: true, quantidade: 1 }, { nome: 'DP', quantidade: 1 }], { mini: '1' }).map((x) => x.nome), ['DS']);
  assert.deepEqual(filtrarTabuleiro(j, { busca: 'galapagos', estoque: true }).map((x) => x.nome), ['Azul']);
  assert.deepEqual(filtrarTabuleiro(j, { ordem: 'menor' }).map((x) => x.nome), ['Dixit', 'Azul', 'Catan']);
  assert.equal(filtrarTabuleiro(j, { categoria: 'Party' }).length, 1);
});

test('oferta da buylist: metade em dinheiro, +15% em crédito', () => {
  assert.deepEqual(oferta(100), { dinheiro: 50, credito: 57.5 });
  assert.deepEqual(oferta(887.9), { dinheiro: 443.95, credito: 510.54 });
});
