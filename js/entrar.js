import { $, usuario } from './comum.js';

// shortcut: login de demonstração, guardado só no navegador (sem senha); o real é o da plataforma da loja.
const volta = new URLSearchParams(location.search).get('volta');
// Só volta para páginas deste site (evita redirecionar para outro endereço vindo do link).
const destino = /^[a-z]+\.html(\?[\w=&%.+-]*)?$/.test(volta ?? '') ? volta : 'conta.html';
const entrar = (u) => { localStorage.setItem('usuario', JSON.stringify(u)); location.href = destino; };

$('#en-entrar').addEventListener('submit', (e) => {
  e.preventDefault();
  const email = e.target.email.value.trim().toLowerCase();
  entrar(usuario?.email === email ? usuario : { nome: email.split('@')[0], email, telefone: '', enderecos: [], novidades: false });
});
$('#en-cadastro').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target;
  if (f.senha.value !== f.senha2.value) { $('#en-msg').textContent = 'As senhas não são iguais.'; f.senha2.focus(); return; }
  entrar({ nome: f.nome.value.trim(), email: f.email.value.trim().toLowerCase(), telefone: f.telefone.value.trim(), enderecos: [], novidades: f.novidades.checked });
});
