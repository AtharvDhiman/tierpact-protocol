# Static delivery

## GitHub project site

[TierPact](https://atharvdhiman.github.io/tierpact-protocol/) is live on GitHub Pages. The [three-minute video](https://atharvdhiman.github.io/tierpact-protocol/watch/) and [public receipt viewer](https://atharvdhiman.github.io/tierpact-protocol/#/verify) work without a wallet.

Run `npm run build:github` and `npm run test:github` for the free [GitHub Pages project-site option](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages). The [repository](https://github.com/AtharvDhiman/tierpact-protocol) publishes its `gh-pages` branch at the root. The output is in `release/github` with a separate `release/tierpact-github-pages.zip`. The project path is `/tierpact-protocol/`. The browser router uses hashes here to keep direct links working on static hosting. Check `#/verify` and `#/rounds`. The optional `watch/` page shows the silent walkthrough and its transcript. Set `TP_OMIT_VIDEO=1` before the GitHub build to omit the video page. This flag affects the Pages build only.

This build adds a document CSP and referrer policy through HTML. GitHub Pages does not apply Cloudflare's custom response headers. The app uses single-threaded WASM and a dedicated encryption worker. Recheck the encryption worker on the live site after each update. Publish only the generated directory including .nojekyll via the [dedicated publishing branch](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site). No deployment is automatic from the local build.

## Cloudflare Pages

Cloudflare Pages is an alternative host. The primary demo uses the GitHub project build above. The Cloudflare bundle is separate.

1. Follow the [network guide](network.md) for independent replay. Check `npm run verify:bsc`. The build copies an existing public manifest into the site. Without a manifest the setup view remains visible.
2. Run `npm run check`, then `npm run package:submission`. Only **release/tierpact-pages.zip** is for hosting. The deployable content in dist is also usable as a directory. Never upload the workspace, .local, source archive or environment files as a website.
3. With authorization, use [Cloudflare Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) in Workers & Pages. Select a new free Pages application, choose drag and drop, pick an available provider subdomain and upload the site zip. Review the uploaded files before Save and Deploy. Stop if payment, billing or unrelated account access is required. Direct Upload projects and Git integration are different deployment choices.
4. Test a fresh browser without a wallet at /, /orders, /rounds, /verify and a real /verify/ID. Replace ID with one recorded public ID. Refresh on each route. Confirm WASM is application/wasm, the worker starts, the manifest is fresh and public receipts match local verification. Recheck narrow mobile layout, wallet switching and a real authorized private receipt independently. Add the actual HTTPS URL to [links.json](../submission/links.json) only after validation.

The [routing file](../apps/web/public/_redirects) rewrites only SPA routes. The [headers file](../apps/web/public/_headers) isolates the page, restricts script and worker sources, permits WebAssembly compilation, and allows the configured key host and public endpoints. Keep unversioned index, WASM and worker resources revalidated and the manifest uncached. Only hashed assets use immutable caching. Cloudflare [header precedence](https://developers.cloudflare.com/pages/configuration/headers/) requires removing earlier cache directives for overrides. Direct upload currently supports 1,000 files and 25 MiB per asset. Compare [measured asset hashes](../evidence/assets.json) with a fresh build before upload.
