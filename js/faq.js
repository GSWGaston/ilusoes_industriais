import './comum.js';

// Link direto para uma pergunta (faq.html#trocas) já abre a resposta.
const abrir = () => { const d = document.getElementById(location.hash.slice(1)); if (d?.tagName === 'DETAILS') { d.open = true; d.scrollIntoView(); } };
addEventListener('hashchange', abrir);
abrir();
