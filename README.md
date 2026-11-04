# Imagens de divulgação do blog

Gera imagens padronizadas para divulgar artigos do [luizschons.com](https://luizschons.com). O visual segue o preview automático do blog (Hugo): fundo branco, barra azul `#2563eb`, Inter, título pesado com tracking negativo e a foto do Luiz com o nome e `luizschons.com`.

Formatos:

| Arquivo | Tamanho | Uso |
| --- | --- | --- |
| `story-<slug>-<idioma>.png` | 1080×1920 | Story do Instagram, com área vazia para o sticker de link |
| `feed-<slug>-<idioma>.png` | 1080×1350 | Feed do Instagram |
| `linkedin-<slug>-<idioma>.png` | 1200×627 | LinkedIn |

No story, o título, a descrição, a área do sticker e a assinatura ficam fora das zonas de interface do Instagram (cerca de 250px no topo e 340px embaixo). A área tracejada fica vazia de propósito: é onde o sticker de link entra. A seta e o texto "toque no link" (ou "tap the link") ficam fora dessa área.

## Como gerar

Precisa do Node.js 20 ou mais recente. As fontes Inter e a foto já vêm no repositório, então um Markdown local gera imagem sem rede.

```bash
npm install
npm run generate -- https://luizschons.com/pt-br/posts/agents-dont-escape/
```

Os PNGs caem na pasta `out/`.

Também aceita o Markdown do blog (`content/posts/<slug>.md` em inglês e `<slug>.pt-br.md` em português):

```bash
npm run generate -- ./content/posts/agents-dont-escape.pt-br.md
```

### Opções

```bash
npm run generate -- <url-ou-arquivo.md> \
  --out out \
  --lang pt-br \
  --formats story,feed,linkedin \
  --photo ./minha-foto.jpg
```

- `--lang pt-br` ou `--lang en` força os rótulos. Sem isso, o idioma vem do `lang` / `og:locale` da página, de `/pt-br/` na URL, ou do sufixo `.pt-br.md`.
- `--formats story` gera só o story.
- `--photo` troca a foto do autor. Sem essa opção, o comando usa `assets/author.jpg` (cache de `photoLargeUrl` do [Sessionize](https://sessionize.com/api/speaker/json/2n3e2etaad)).
- `--title "..."` e `--description "..."` trocam o título e o resumo que aparecem na imagem, sem mexer no artigo. Úteis quando a descrição do front matter é longa demais para divulgar.
- `--refresh-photo` baixa a foto de novo e atualiza o cache.

De um artigo, o gerador lê título, descrição, data, tags, série e idioma. No Markdown isso vem do front matter. Na URL, vem das meta tags (`og:title`, `og:description`, `article:published_time`, `keywords`) e do HTML da página (tags e série).

Títulos longos quebram linha e diminuem até caber. Não há API paga.

## GitHub Actions

No Actions, o workflow **Imagens para redes** dispara manualmente. Informe a URL do artigo e, se quiser, o idioma. Os PNGs sobem como artifact `social-images`.

## Licença

O código está sob a licença MIT. A fonte Inter, em `assets/fonts/`, está sob a SIL Open Font License (`assets/fonts/OFL.txt`).
