# Pokédex Explorer

Base das Etapas 1 a 9 da Pokédex: grade/lista de Pokémon com sprites oficiais, busca por nome ou número, filtros por tipo, geração e jogo, ficha detalhada, team builder, formas alternativas, comparador, rankings, timeline histórica de espécies/formas e aba Cobbleverse.

A ficha detalhada carrega sprite oficial + shiny, formas alternativas catalogadas pela PokéAPI, radar de base stats, cadeia de evolução, fraquezas/imunidades por tipo e movimentos por grupo de jogos/versões.

A aba Times permite adicionar Pokémon pela lista ou pela ficha, calcular cobertura ofensiva por tipo, apontar fraquezas coletivas, visualizar composição de tipos e salvar/carregar times no `localStorage`.

A aba Jogos filtra a Pokédex por versão/grupo de versão, usando as Pokédexes vinculadas a cada `version-group` da PokéAPI e salvando esse recorte localmente.

A aba Comparar permite selecionar até 4 Pokémon, incluindo formas alternativas, para ver radar de base stats sobreposto, tabela de stats, destaques e fraquezas compartilhadas.

A aba Rankings gera listas por tipo, geração e métrica/função sugerida, como total de base stats, velocidade, sweepers físicos/especiais, tanks e paredes defensivas. O top 4 pode ser enviado direto para o comparador.

A aba Timeline mostra uma linha histórica das gerações e cataloga formas alternativas sob demanda, incluindo regionais, Mega, Gigantamax, variantes de gênero, formas de batalha e formas especiais.

A aba Cobbleverse usa um snapshot local da página da Lumyverse com spawns/localizações, raridade, condições, formas e fonte/mod. Ela permite filtrar por geração, raridade, fonte e ambiente, além de abrir a ficha da Pokédex ao clicar em um Pokémon.

## Como abrir

Sirva a pasta localmente e abra `http://127.0.0.1:5173`:

```powershell
node server.mjs
```

O app consulta a PokéAPI diretamente no navegador. Na primeira carga ele combina `pokemon?limit=1025` com os 18 endpoints de tipo, salva um dataset mínimo localmente e reutiliza esse cache por 7 dias. As fichas detalhadas usam `pokemon`, `pokemon-species`, `evolution-chain` e `type`. Os filtros por jogo usam `version-group` e `pokedex`.

O Cobbleverse usa `cobbleverse-spawns.json`, gerado a partir de um snapshot da página pública da Lumyverse em 17/05/2026: <https://www.lumyverse.com/cobbleverse/all-pokemon-spawn-in-cobbleverse/>.

## Próximas etapas

- Etapa 10: moveset builder com cobertura real por golpes para ligar Pokédex, ficha, rankings e team builder.
- Etapa 11: calculadora de dano com movimento, atacante, defensor, natureza, EVs e modificadores principais.
- Etapa 12: calculadora de captura com chance por Poké Ball, HP restante e status como paralisia, sono, congelamento, queimadura ou veneno para todos os Pokémon.
- Etapa 13: itens, com lista completa de itens e recomendações de item por Pokémon dentro do team builder.
- Refinar disponibilidade por versão com exceções/exclusivos quando for necessário ir além das Pokédexes oficiais da PokéAPI.
