import { $ } from './comum.js';

// A tabela de horários do rodapé já foi montada por comum.js: reaproveita.
$('#ct-horarios').innerHTML = $('#horarios').innerHTML;

// shortcut: o envio é só demonstração (nada sai do navegador); ligar a um serviço de e-mail ou ao atendimento da loja.
$('#ct-form').addEventListener('submit', (e) => {
  e.preventDefault();
  e.target.reset();
  $('#ct-msg').textContent = 'Mensagem enviada! Responderemos no seu e-mail em até 1 dia útil.';
});
