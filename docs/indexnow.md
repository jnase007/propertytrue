# IndexNow

PropertyTrue notifies Bing and other IndexNow engines when public URLs change.

## Key file

- Key: `0e1af727c3613f74ac9889944a810d80`
- Live file: [https://propertytrue.com/0e1af727c3613f74ac9889944a810d80.txt](https://propertytrue.com/0e1af727c3613f74ac9889944a810d80.txt)
- The file sits at the site root and contains only the key, per the [IndexNow specification](https://www.indexnow.org/documentation).

## Submit changed URLs

From the repo root, after the key file is live:

```bash
node scripts/indexnow-submit.mjs
```

The script reads `sitemap.xml` and submits:

- URLs whose `lastmod` is today
- URLs whose mapped HTML file changed in the latest commit

Useful flags:

```bash
# Preview the URL list without calling the API
node scripts/indexnow-submit.mjs --dry-run

# Submit every sitemap URL
node scripts/indexnow-submit.mjs --all

# Check a preview host after the key file is deployed there
node scripts/indexnow-submit.mjs --base https://propertytrue.com
```

A `200` or `202` response means IndexNow received the batch. It does not mean every URL is indexed. If IndexNow returns `403 SiteVerificationNotCompleted`, the script retries for about a minute while the key file is verified.

## Post-deploy

`.github/workflows/indexnow.yml` runs on pushes to `main`. It waits until the live key file is reachable, then submits changed sitemap URLs to `https://api.indexnow.org/indexnow`.

You can also run the same workflow from the GitHub Actions tab with **workflow_dispatch**.

## Bing Webmaster Tools

Add the Bing verification token later without code changes:

1. Set Vercel environment variable `BING_MSVALIDATE_01` to the token Bing shows, or
2. Put the same token in `config/seo.json` as `bingMsValidate01`

The Vercel build runs `scripts/prepare-deploy.mjs`, which injects:

```html
<meta name="msvalidate.01" content="YOUR_TOKEN" />
```

Leave both values empty until Bing issues the token.
