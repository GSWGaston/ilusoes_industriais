import { $, esc, D } from './comum.js';

// Mapa do site: as seções vêm do mesmo menu do cabeçalho (home.json), mais as páginas de atendimento e da conta.
const EXTRA = [{ nome: 'Atendimento e conta', colunas: [{ titulo: 'Atendimento', links: [
  ['Fale conosco', 'contato.html'], ['Perguntas frequentes', 'faq.html'], ['Como comprar', 'faq.html#como-comprar'],
  ['Retirada na loja', 'faq.html#retirada'], ['Trocas e devoluções', 'faq.html#trocas'], ['Privacidade', 'faq.html#privacidade'],
  ['Busca avançada', 'busca.html'] ] }, { titulo: 'Sua conta', links: [
  ['Entrar ou cadastrar', 'entrar.html'], ['Minha conta', 'conta.html'], ['Meus pedidos', 'conta.html?aba=compras'],
  ['Favoritos', 'favoritos.html'], ['Carrinho', 'carrinho.html'] ] }] }]
  .map((m) => ({ ...m, colunas: m.colunas.map((c) => ({ ...c, links: c.links.map(([nome, url]) => ({ nome, url })) })) }));

$('#mp-grade').innerHTML = [{ nome: 'Início', colunas: [{ titulo: '', links: [{ nome: 'Home', url: './' }] }] }, ...D.menu, ...EXTRA]
  .map((m) => `<section class="painel mp-secao"><h2>${esc(m.nome)}</h2>${m.colunas.map((c) => `
    ${c.titulo ? `<h3>${esc(c.titulo)}</h3>` : ''}
    <ul>${c.links.map((l) => `<li><a href="${esc(l.url)}">${esc(l.nome)}</a></li>`).join('')}</ul>`).join('')}</section>`).join('');
