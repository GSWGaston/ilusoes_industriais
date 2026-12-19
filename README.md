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
| `boardgames.html` | Jogos de tabuleiro: abas por categoria, filtros (quantos vão jogar, editora, estoque), paginação. Dados em `data/boardgames.json`, montada por `js/produtos.js` |
| `funko.html`, `mangas.html`, `figures.html`, `cosplay.html`, `outros.html` | Mesmo molde do boardgames (sem o filtro de jogadores). Dados em `data/funko.json`, `data/mangas.json`, `data/figures.json`, `data/cosplay.json`, `data/outros.json`; o `<main>` diz qual arquivo e os textos (`data-dados`, `data-um`, `data-varios`, `data-foto`, `data-todas`). Cada item: `categoria` (vira aba), `editora` (coleção/editora/fabricante), `detalhes` (linha curta), `imagem` (foto) |
| `acessorios.html` | Mesmo molde: abas Sleeves e Dragon Shield (ambas com a caixa "Mini (Yu-Gi-Oh!, Vanguard)", itens com `"mini": true`), Deck boxes, Fichários e pastas, Dados e marcadores, Playmats; filtro por marca. Os links do menu Acessórios abrem já na aba (`?categoria=…`). Dados em `data/acessorios.json` |
| `torneios.html` | Agenda completa (link "Ver todos os torneios" e menu Loja): eventos de `data/home.json` agrupados por mês, filtro por jogo (`?jogo=magic`) e "Só com vagas abertas". O card é o mesmo da home, em `js/eventos.js` |
| `prevendas.html` | Mesmo molde das páginas de produtos, abas por jogo. Itens com `lancamento` (data) mostram a data, "Reservas: N" e o botão Reservar. Dados em `data/prevendas.json` |
| `selados.html` | Produtos selados: abas por jogo e filtro "Tipo" (boosters, caixas, decks, latas…), só com os tipos do jogo escolhido. Os links "Produtos selados" do menu abrem já filtrados (`?categoria=Magic&editora=Decks`). Dados em `data/selados.json` |
| `venda.html` | Venda suas cartas (buylist): busca nas cartas de `data/estoque.json` por jogo, edição, idioma e estado; mostra a oferta em dinheiro (50% do preço de venda) e em crédito (+15%), regra em `oferta()` de `js/lib.js`. A lista fica no navegador (`localStorage` `vendaLista`); o envio (demonstração) grava a venda em `vendas`, que aparece em Minha conta |
| `favoritos.html` | Favoritos: o coração nos cards do estoque e das páginas de produtos guarda o item no navegador (`localStorage` `favoritos`). Abas por categoria (o jogo, para cartas; o título da página, para produtos), "Apenas em estoque", ordenação e "Adicionar os disponíveis ao carrinho" |
| `carrinho.html` | Carrinho: itens com quantidade (limitada ao estoque), opção de sleeve, frete, cupom e resumo do pedido. "Finalizar compra" leva ao checkout |
| `checkout.html` | Finalizar compra (demonstração): identificação (ou dados da conta), retirada no balcão ou Correios com endereço, forma de pagamento (Pix, cartão, boleto; **sem campos de cartão**, que ficam no ambiente seguro do meio de pagamento). Confirmar grava o pedido em `localStorage` `pedidos` e esvazia o carrinho |
| `produto.html` | Detalhe de um produto de qualquer página de produtos: `produto.html?dados=selados&id=s3` (o `dados` só aceita os arquivos conhecidos). Foto, descrição, estoque, quantidade, comprar ou avise-me, produtos associados |
| `torneio.html` | Detalhe de um evento: `torneio.html?id=ev1`. Data, formato, local, premiação, vagas; "Inscrever-se" põe o ingresso no carrinho; esgotado tem lista de espera (demonstração) |
| `edicoes.html` | Todas as edições de um jogo (`?jogo=magic`), por letra, com o número de cartas; cada uma abre o estoque filtrado |
| `busca.html` | Busca avançada (o formulário do topo também cai aqui): cartas e produtos de todas as páginas, com filtros de jogo, idioma, condição e estoque |
| `contato.html`, `faq.html`, `mapa.html` | Fale conosco (dados da loja, mapa, formulário de demonstração), Perguntas frequentes (`faq.html#trocas` abre a resposta; **textos de exemplo, revisar com a loja**) e Navegue pelo site (gerado do menu) |
| `entrar.html`, `conta.html` | Login/cadastro e Minha conta **de demonstração**: o usuário fica em `localStorage` `usuario`, sem senha. Abas: dados, endereços, compras, vendas, saldo de créditos, controle parental, alertas, sair (`conta.html?aba=compras`) |
| `js/carrinho.js` | Monta a página do carrinho. Os itens ficam guardados no navegador (`localStorage`); o resumo que abre no ícone do carrinho vem de `js/comum.js` |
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

## Carrinho (demonstração)

O carrinho funciona só no navegador: adicionar, mudar quantidade e remover itens funcionam de verdade, mas não há pedido nem pagamento. Pontos que dependem da plataforma da loja:

- **Frete**: qualquer CEP válido mostra um valor de exemplo (R$ 24,90).
- **Cupom**: nenhum código é aceito.
- **Finalizar compra**: só mostra uma mensagem.
- **Sleeve**: preço por carta em `loja.sleevePreco` no `data/home.json` (exemplo: R$ 1,00).

## Banners do topo da home

O carrossel do topo da home lê a lista `banners` do `data/home.json`: `imagem`, `url` e `alt` (texto que descreve o banner, inclusive o que está escrito nele). A proporção é 10:3, por exemplo 1500×450. Os três banners em `img/banners/` são exemplos.

## Fotos dos eventos

Cada evento em `eventos` (no `data/home.json`) pode ter um campo `imagem` com a foto do card na agenda (proporção 16:7, por exemplo 800×350). Sem foto, o card mostra um fundo na cor do jogo com o ícone dele.

## Fotos de "Outros produtos"

Em `outros` (no `data/home.json`), cada item tem `imagem` e, se precisar, dois ajustes:

- `inteira: true` mostra a foto inteira em fundo branco, sem corte. Serve para produto em fundo branco ou foto vertical, como o Funko.
- `foco` diz qual parte da foto fica visível quando ela é cortada, por exemplo `"50% 8%"` para manter o topo.
