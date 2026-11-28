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

## Interface no GitHub Pages

A interface permite selecionar um artigo em português ou inglês, colar a URL de um Markdown público do GitHub, editar título e descrição e gerar Story, Feed e LinkedIn. Os PNGs são gerados no navegador, com as mesmas fontes, foto e layout do comando local. Não precisa de login, token, servidor ou API paga.

Depois de habilitar a publicação, a interface fica em:

https://sschonss.github.io/blog-social-images/

Também é possível abrir uma URL que seleciona o artigo e gera a imagem automaticamente:

```text
https://sschonss.github.io/blog-social-images/?article=https%3A%2F%2Fluizschons.com%2Fpt-br%2Fposts%2Fagents-dont-escape%2F&format=story
```

`format` aceita `story`, `feed`, `linkedin` ou `all` (padrão). Os parâmetros opcionais `title` e `description` personalizam o texto; uma descrição vazia remove o resumo. A interface oferece um link compartilhável com essas opções.

### Gerar a partir de um Markdown do GitHub

Cole o link do arquivo e clique em **Carregar URL** ou diretamente em **Gerar imagens**:

```text
https://github.com/sschonss/meu-blog/blob/main/content/posts/agents-dont-escape.pt-br.md
```

Links `raw.githubusercontent.com` também funcionam. O navegador baixa o Raw diretamente, sem proxy. O arquivo deve ser público e ter front matter YAML com `title`; `description`, `date`, `tags` e `series` são opcionais. O sufixo `.pt-br.md` seleciona português; `.md` seleciona inglês. Não precisa esperar a atualização do catálogo.

O parâmetro `article` da URL do gerador também aceita esse link do GitHub ou Raw, por exemplo:

```text
https://sschonss.github.io/blog-social-images/?article=https%3A%2F%2Fgithub.com%2Fsschonss%2Fmeu-blog%2Fblob%2Fmain%2Fcontent%2Fposts%2Fagents-dont-escape.pt-br.md&format=story
```

O Pages é estático: essa URL abre a página e gera a prévia, não é um endpoint HTTP que responde com PNG. Use **Baixar PNG** para salvar o resultado. URLs de páginas do blog precisam estar no catálogo; Markdown público do GitHub pode ser carregado diretamente.

### Habilitar a publicação

1. Em **Settings > General > Danger Zone > Change repository visibility**, torne este repositório **Public**.
2. Em **Settings > Pages > Build and deployment > Source**, selecione **GitHub Actions**.
3. No Actions, execute **Publicar gerador no GitHub Pages**.

O workflow publica em cada push para `main`, diariamente às 07:20 UTC e por disparo manual. Ele lê os Markdown públicos de [sschonss/meu-blog](https://github.com/sschonss/meu-blog), sem alterar esse repositório. Índices, rascunhos e artigos com data futura são excluídos; datas sem horário seguem o fuso de Brasília, como no Hugo do blog.

### Construir o site localmente

```bash
npm ci
git clone --depth 1 https://github.com/sschonss/meu-blog.git .blog
npm run build -- .blog/content/posts
python3 -m http.server 8080 --directory dist
```

Abra `http://localhost:8080`. A pasta `dist/` é o site estático completo; o build não precisa acessar o domínio do blog. A fonte dos artigos deve seguir o padrão atual `content/posts/<slug>.md` e `<slug>.pt-br.md`.

## GitHub Actions

No Actions, o workflow **Imagens para redes** dispara manualmente. Informe a URL do artigo e, se quiser, o idioma. Os PNGs sobem como artifact `social-images`.

## Licença

O código está sob a licença MIT. A fonte Inter, em `assets/fonts/`, está sob a SIL Open Font License (`assets/fonts/OFL.txt`).
