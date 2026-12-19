# Ilusões Industriais – nova home (protótipo)

Nova tela inicial da loja, feita a partir do documento “Ilusões Industriais: análise da home atual”.
HTML, CSS e JavaScript puros, sem dependências e sem build.

## Como abrir

O `fetch` do JSON não funciona abrindo o arquivo direto (`file://`). Suba um servidor estático na pasta do projeto:

```bash
python3 -m http.server 8080
```

Depois abra http://localhost:8080 (home) ou http://localhost:8080/estoque.html (estoque de cartas). Para ver os dados de exemplo como se fosse outra data e hora, use `?hoje=`, por exemplo
http://localhost:8080/?hoje=2026-12-19T15:00. Os eventos já passados somem da agenda.

Testes das funções de lógica (vagas, horário da loja, busca, filtros):

```bash
node --test
```

## Arquivos

| Arquivo | O que tem |
|---|---|
| `index.html` | Estrutura da página e textos fixos (hero, buylist, “como funciona”) |
| `estoque.html` | Página de estoque: abas por jogo, filtros avançados, grade ou lista, paginação. Clicar numa carta abre uma janela com todas as versões dela (edição, idioma, condição, Foil/Promo, estoque, preço, quantidade e Comprar) |
| `js/comum.js` | O que as duas páginas compartilham: dados da loja, menu, carrinho, busca do topo |
| `js/estoque.js` | Monta a página de estoque. O estado dos filtros fica no endereço (`?jogo=magic&colecao=...`) |
| `data/estoque.json` | Cartas de exemplo do estoque (135, geradas). Campos: `jogo`, `nome`, `colecao`, `numero`, `raridade`, `tipo` (tipo do Pokémon, cor do Magic, tipo do Yu-Gi-Oh!, tinta do Lorcana), `condicao`, `idioma`, `foil`, `promo`, `quantidade` (0 = sem estoque), `preco`, `entrada`. Cartas com o mesmo `jogo` e `nome` aparecem juntas na janela como versões |
| `css/styles.css` | Estilo. Mobile primeiro, com quebras em 640px e 960px |
| `js/lib.js` | Funções puras: status de vagas, loja aberta/fechada, busca, filtros |
| `js/main.js` | Monta as seções da home |
| `data/home.json` | **Todos os dados de exemplo.** É o arquivo para trocar pelos dados reais |
| `img/padrao-tcg.svg` | Padrão de fundo com os ícones dos 4 jogos, adaptado ao tema escuro (opacidade 4,5%). Os ícones originais ficam em `img/icones/` |
| `fonts/` | Barlow Condensed 700 e 800 (só caracteres latinos), usada nos títulos. Licença SIL Open Font License 1.1 |

## Dados (`data/home.json`)

- `loja`: endereço, contatos e `horarios` (`dia`: 0 = domingo … 6 = sábado; `abre`/`fecha` como `null` = fechado).
- `menu`: a barra principal. Item com `colunas` vira submenu (cada coluna tem `titulo` e `links`); item com `url` é link direto; `destaque: true` deixa em negrito; `cor` é a bolinha do jogo.
- `jogos`: id, nome, `cor` (fundo) e `corTexto` (texto sobre a cor). A cor de cada jogo vem daqui.
- `eventos`: o evento com `"destaque": true` (e `descricao`) aparece no cartão dourado do topo. Campos: `tipo` (`torneio` ou `livre`), `jogo`, `titulo`, `formato`, `data` (`AAAA-MM-DDTHH:MM`), `preco`, `vagasTotal` e `vagasRestantes`.
  Com 20% ou menos das vagas restando o evento aparece como “Lotando”; com 0, como “Esgotado”, com o botão de lista de espera.
- `lancamentos`: `status` (`pre-venda` ou `lancado`), `data`, `ultimas` (true mostra “Últimas unidades”).
- `cartas`: `edicao`, `numero`, `raridade`, `condicao` (NM, SP, MP, HP, D), `idioma` (PT, EN, JP), `foil`, `quantidade`, `entrada`
  (data de entrada no estoque; nos últimos 7 dias aparece o selo “Nova”).
- `outros`: categorias além das cartas.

Em todos os itens, `imagem` vazio mostra um espaço reservado do tamanho certo. Basta preencher com o caminho da imagem
(ex.: `img/cartas/charizard.webp`). As imagens reais entram com `loading="lazy"`, e o texto alternativo vem do nome do item.

Os textos do JSON passam por escape antes de virar HTML, então dá para ligar uma fonte externa sem risco de injeção.

## O que é placeholder

- Endereço, telefone, e-mail, WhatsApp, Instagram e Discord são de exemplo.
- Todas as imagens: arte de fundo do topo (`.hero-arte` no CSS), arte de cada jogo (`imagem` em `jogos`), produtos e cartas.
- O botão “Adicionar ao carrinho” só conta itens no ícone do carrinho; o carrinho de verdade vem da plataforma da loja.
- CNPJ e formas de pagamento do rodapé.
- Todos os links (`#`) para páginas internas, carrinho e conta.
