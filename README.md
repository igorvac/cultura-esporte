# Cultura, Lazer & Esporte — Mapa Interativo de São Paulo

Mapa interativo com espaços de cultura, lazer e esporte na cidade de São Paulo. Cada espaço aparece como um pin no mapa e como um item na lista lateral, com filtros por categoria e busca por nome.

**Material de apoio para os alunos da disciplina de Design de Produto e Serviço (1º semestre) — Insper.**

## Funcionalidades

- Mapa interativo (Leaflet + OpenStreetMap/CARTO) com pins agrupados por proximidade (clustering)
- 117 espaços organizados em 13 categorias (museus, teatros, parques, unidades SESC, centros esportivos, atividades ao ar livre, etc.), cada uma com cor e ícone próprios ([Google Material Symbols](https://fonts.google.com/icons))
- Busca por nome e filtros por categoria, com atalhos para selecionar todas, limpar seleção ou isolar uma única categoria
- Marcador fixo do campus do Insper, sempre visível independente dos filtros aplicados
- Ficha de detalhes de cada espaço com link direto para o Google Maps
- Visual responsivo (desktop, tablet e celular) inspirado na identidade visual do Insper
- Instalável como aplicativo (PWA) — funciona offline após a primeira visita

## Stack

Site 100% estático, sem build step — HTML, CSS e JavaScript puro (vanilla), prontos para hospedar em **GitHub Pages**.

- [Leaflet](https://leafletjs.com/) + [Leaflet.markercluster](https://github.com/Leaflet/Leaflet.markercluster) — mapa e agrupamento de pins (via CDN)
- Tiles: [CARTO Positron](https://carto.com/) sobre dados do [OpenStreetMap](https://www.openstreetmap.org/copyright)
- [Google Fonts](https://fonts.google.com/) — Inter (tipografia) e Material Symbols (ícones)
- `data.json` — base de dados dos espaços (nome, categoria, latitude/longitude, link do Google Maps)

## Estrutura do projeto

```
.
├── index.html        # página principal
├── style.css          # estilos (identidade visual, responsividade)
├── app.js             # lógica do mapa, filtros, busca e instalação como app
├── data.json           # dados dos espaços
├── manifest.json       # manifesto do PWA (ícones, nome, cores)
├── sw.js               # service worker (cache offline)
└── icons/               # ícones do app em diferentes tamanhos
```

## Como rodar localmente

Como é um site estático, basta servir a pasta com qualquer servidor HTTP simples — não funciona abrindo o `index.html` direto pelo `file://` porque o navegador bloqueia o `fetch` do `data.json`.

```bash
python3 -m http.server 8000
# depois acesse http://localhost:8000
```

## Como publicar no GitHub Pages

1. Crie um repositório no GitHub e suba este projeto:
   ```bash
   git remote add origin <url-do-seu-repositorio>
   git push -u origin main
   ```
2. No GitHub, vá em **Settings → Pages**.
3. Em "Source", selecione a branch `main` e a pasta `/ (root)`.
4. Salve — o GitHub Pages publica o site em `https://<seu-usuario>.github.io/<nome-do-repo>/`.

Não é necessário nenhum passo de build: todos os caminhos usados no projeto são relativos, então funciona tanto na raiz de um domínio quanto num subcaminho de projeto do GitHub Pages.

## Salvar como aplicativo no celular

O site é um Progressive Web App (PWA): pode ser adicionado à tela inicial do celular e abrir em tela cheia, como um app nativo, inclusive com uso offline depois da primeira visita.

Dentro do próprio site, o botão **"Instalar app"** no cabeçalho abre um passo a passo. Resumo:

**iPhone / iPad (Safari)**
1. Toque no ícone de compartilhar (□↑) na barra do Safari
2. Escolha "Adicionar à Tela de Início"
3. Toque em "Adicionar"

**Android (Chrome)**
1. Toque no menu (⋮) no canto superior direito
2. Escolha "Adicionar à tela inicial" ou "Instalar app"
3. Confirme tocando em "Instalar"

## Atualizando os dados

Os espaços vêm do arquivo [`data.json`](data.json), uma lista de objetos no formato:

```json
{
  "nome": "Museu de Arte de São Paulo (MASP)",
  "categoria": "Museus",
  "lat": -23.5615,
  "lng": -46.6560,
  "link_maps": "https://www.google.com/maps/search/?api=1&query=-23.5615,-46.6560"
}
```

Para adicionar uma categoria nova, inclua também a cor e o ícone correspondentes nos objetos `CATEGORY_COLORS` e `CATEGORY_ICONS` no início de [`app.js`](app.js) (os nomes de ícone seguem o catálogo do [Google Material Symbols](https://fonts.google.com/icons)).

## Créditos

- Dados de localização: [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors
- Tiles do mapa: [CARTO](https://carto.com/attributions)
- Projeto independente, inspirado na identidade visual do Insper — não é um site oficial da instituição
