import { brl } from './lib.js';
import { $, esc, usuario } from './comum.js';

// Minha conta (demonstração): tudo vem do navegador. usuario, pedidos (do checkout) e vendas (da buylist).
// shortcut: sem backend, a conta é local; com a plataforma da loja, estes dados vêm da API.
const ler = (k) => { try { return JSON.parse(localStorage.getItem(k)) ?? []; } catch { return []; } };
const ABAS = { dados: 'Dados pessoais', enderecos: 'Endereços', compras: 'Minhas compras', vendas: 'Minhas vendas',
  saldo: 'Saldo de créditos', parental: 'Controle parental', alertas: 'Alertas', sair: 'Sair' };
const dia = (s) => new Date(s).toLocaleDateString('pt-BR');
const u = usuario;
const salvarU = (msg) => { localStorage.setItem('usuario', JSON.stringify(u)); $('#ct-msg').textContent = msg; render(); };

const telas = {
  dados: () => `<h2>Dados pessoais</h2>
    <form data-form="dados" class="form duas">
      <label class="largo">Nome completo <input name="nome" autocomplete="name" required value="${esc(u.nome)}"></label>
      <label>E-mail <input name="email" type="email" autocomplete="email" required value="${esc(u.email)}"></label>
      <label>Celular / WhatsApp <input name="telefone" type="tel" autocomplete="tel" value="${esc(u.telefone)}"></label>
      <label class="check largo"><input type="checkbox" name="novidades" ${u.novidades ? 'checked' : ''}> Receber novidades por e-mail</label>
      <button class="btn" type="submit">Salvar dados</button>
    </form>`,
  enderecos: () => `<h2>Endereços</h2>
    <ul class="conta-lista">${(u.enderecos ?? []).map((e, i) => `<li><div><b>${esc(e.rua)}, ${esc(e.numero)}${e.complemento ? ` – ${esc(e.complemento)}` : ''}</b>
      <small>${esc(e.bairro)} · ${esc(e.cidade)}/${esc(e.uf)} · CEP ${esc(e.cep)}</small></div>
      <button type="button" class="btn btn-sec" data-tirar-end="${i}">Remover</button></li>`).join('') || '<li class="conta-vazio">Nenhum endereço cadastrado.</li>'}</ul>
    <h3>Novo endereço</h3>
    <form data-form="endereco" class="form">${campoEndereco()}<button class="btn" type="submit">Adicionar endereço</button></form>`,
  compras: () => {
    const pedidos = ler('pedidos');
    return `<h2>Minhas compras</h2>${pedidos.length ? `<ul class="conta-lista">${pedidos.map((p) => `<li><details><summary>
      <b>Pedido ${esc(p.numero)}</b> <span>${dia(p.data)}</span> <span>${brl(p.total)}</span> <span class="conta-status">${esc(p.status)}</span></summary>
      <ul class="conta-itens">${p.itens.map((i) => `<li>${i.qtd}× ${esc(i.nome)} <span>${brl(i.preco * i.qtd)}</span></li>`).join('')}</ul>
      <p class="conta-det">Entrega: ${esc(p.entrega)} · Pagamento: ${esc(p.pagamento)}</p></details></li>`).join('')}</ul>`
      : '<p class="conta-vazio">Você ainda não fez compras. <a href="estoque.html">Ver o estoque</a></p>'}`;
  },
  vendas: () => {
    const vendas = ler('vendas');
    return `<h2>Minhas vendas</h2>${vendas.length ? `<table class="conta-tabela"><thead><tr><th scope="col">Venda</th><th scope="col">Data</th><th scope="col">Cartas</th><th scope="col">Valor estimado</th><th scope="col">Situação</th></tr></thead>
      <tbody>${vendas.map((v) => `<tr><td>${esc(v.numero)}</td><td>${dia(v.data)}</td><td>${v.cartas}</td><td>${brl(v.valor)} <small>(${v.receber === 'credito' ? 'crédito' : 'dinheiro'})</small></td><td>${esc(v.status)}</td></tr>`).join('')}</tbody></table>`
      : '<p class="conta-vazio">Nenhuma venda enviada. <a href="venda.html">Avalie suas cartas</a></p>'}`;
  },
  saldo: () => {
    const cred = ler('vendas').filter((v) => v.receber === 'credito');
    return `<h2>Saldo e extrato de créditos</h2>
      <p class="conta-saldo">Saldo disponível <b>${brl(0)}</b></p>
      <p class="conta-det">Créditos vêm da venda de cartas e são liberados depois da avaliação na loja. Use no carrinho ou no balcão.</p>
      <h3>Extrato</h3>${cred.length ? `<ul class="conta-lista">${cred.map((v) => `<li><div><b>Venda ${esc(v.numero)}</b><small>${dia(v.data)} · pendente de avaliação</small></div><span>+ ${brl(v.valor)}</span></li>`).join('')}</ul>`
      : '<p class="conta-vazio">Sem movimentações.</p>'}`;
  },
  parental: () => `<h2>Controle parental</h2>
    <p class="conta-det">Para contas de menores de idade: as compras ficam pendentes até o responsável aprovar pelo e-mail.</p>
    <form data-form="parental" class="form duas">
      <label class="check largo"><input type="checkbox" name="ativo" ${u.parental?.ativo ? 'checked' : ''}> Ativar controle parental</label>
      <label>E-mail do responsável <input name="email" type="email" value="${esc(u.parental?.email ?? '')}"></label>
      <label>Limite por compra (R$) <input name="limite" type="number" min="0" step="10" inputmode="numeric" value="${esc(u.parental?.limite ?? '')}"></label>
      <button class="btn" type="submit">Salvar</button>
    </form>`,
  alertas: () => {
    const a = u.alertas ?? { torneios: true, prevendas: true, favoritos: true };
    const op = (k, t) => `<label class="check largo"><input type="checkbox" name="${k}" ${a[k] ? 'checked' : ''}> ${t}</label>`;
    return `<h2>Alertas</h2><p class="conta-det">Escolha o que quer receber por e-mail.</p>
      <form data-form="alertas" class="form">${op('torneios', 'Novos torneios dos meus jogos')}${op('prevendas', 'Abertura de pré-vendas')}
        ${op('favoritos', 'Quando um favorito sem estoque voltar')}${op('precos', 'Quando um favorito baixar de preço')}
        <button class="btn" type="submit">Salvar alertas</button></form>`;
  },
};

function campoEndereco() {
  return `<label>CEP <input name="cep" inputmode="numeric" autocomplete="postal-code" required pattern="\\d{5}-?\\d{3}"></label>
    <label class="largo2">Rua <input name="rua" autocomplete="address-line1" required></label>
    <label>Número <input name="numero" required></label>
    <label>Complemento <input name="complemento" autocomplete="address-line2"></label>
    <label>Bairro <input name="bairro" required></label>
    <label>Cidade <input name="cidade" autocomplete="address-level2" required></label>
    <label>UF <input name="uf" autocomplete="address-level1" required maxlength="2"></label>`;
}

const aba = () => new URLSearchParams(location.search).get('aba') in telas ? new URLSearchParams(location.search).get('aba') : 'dados';
function render() {
  const atual = aba();
  $('#ct-abas').innerHTML = Object.entries(ABAS).map(([k, t]) => `<a class="aba" href="?aba=${k}"${k === atual ? ' aria-current="page"' : ''}${k === 'sair' ? ' data-sair' : ''}>${t}</a>`).join('');
  $('#ct-painel').innerHTML = telas[atual]();
}

if (!u?.email) $('#ct-fora').hidden = false;
else {
  $('#ct-dentro').hidden = false;
  $('h1').textContent = `Olá, ${u.nome.split(' ')[0]}`;
  render();
  $('#ct-abas').addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a) return;
    e.preventDefault();
    if (a.dataset.sair !== undefined) { localStorage.removeItem('usuario'); location.href = './'; return; }
    history.replaceState(null, '', a.href);
    render();
    $('#ct-painel').focus();
  });
  $('#ct-painel').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const tipo = e.target.dataset.form;
    if (tipo === 'dados') { Object.assign(u, { nome: f.nome.trim(), email: f.email.trim(), telefone: f.telefone.trim(), novidades: !!f.novidades }); salvarU('Dados salvos.'); }
    if (tipo === 'endereco') { (u.enderecos ??= []).push({ ...f, uf: f.uf.toUpperCase() }); salvarU('Endereço adicionado.'); }
    if (tipo === 'parental') { u.parental = { ativo: !!f.ativo, email: f.email, limite: f.limite }; salvarU('Controle parental salvo.'); }
    if (tipo === 'alertas') { u.alertas = { torneios: !!f.torneios, prevendas: !!f.prevendas, favoritos: !!f.favoritos, precos: !!f.precos }; salvarU('Alertas salvos.'); }
  });
  $('#ct-painel').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tirar-end]');
    if (b) { u.enderecos.splice(Number(b.dataset.tirarEnd), 1); salvarU('Endereço removido.'); }
  });
}
