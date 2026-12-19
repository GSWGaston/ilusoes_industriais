// Rode na raiz do projeto com: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { statusVagas, statusLoja, futuros, buscar, filtrarCartas, data } from '../js/lib.js';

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
