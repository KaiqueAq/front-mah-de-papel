# Mah de Papel (Angular, Standalone Components)

Conversão do protótipo `html.html` (Canva Code "MahdePapel", usado só como referência visual) para Angular.

```bash
npm install
npm start        # http://localhost:4200
npm test         # 43 testes (Vitest)
npm run build
```

- Imagens em `public/assets/` com os nomes originais. Nos templates o caminho é montado com
  `encodeURIComponent`, pois o `#` de nomes como `(#header-logo)` seria lido como fragmento de URL.
- Sem HttpClient: dados estáticos em `src/app/service/`.
- A API usa `http://localhost:8080/api` em desenvolvimento local e `https://mah-api.onrender.com/api` no site publicado. Para substituir a URL, defina `window.__MAH_API_BASE__` antes dos scripts Angular em `src/index.html`.
- Rotas: `/inicio`, `/galeria`, `/fazer-encomenda`, `/acompanhar-pedido`, `/administracao`.
- Pedido de exemplo para testar o acompanhamento: `MAH-DEMO0001` / `(71) 98888-7777`.
