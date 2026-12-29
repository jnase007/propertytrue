# Costa Mesa community sites

The investor site stays on `propertytrue.com`. The Costa Mesa hub is `re.propertytrue.com`. Each neighborhood has its own host:

- `eastside.propertytrue.com`
- `mesaverde.propertytrue.com`
- `westside.propertytrue.com`
- `southcoastmetro.propertytrue.com`
- `sobeca.propertytrue.com`
- `collegepark.propertytrue.com`

Generated HTML lives in `sites/`. Rebuild with `npm run build:costamesa`.

## Preview without the real subdomains

On a Vercel preview host:

- Hub: `/re/`
- Eastside: `/re/eastside/`
- Mesa Verde: `/re/mesaverde/`
- Westside: `/re/westside/`
- South Coast Metro: `/re/southcoastmetro/`
- SoBeCa: `/re/sobeca/`
- College Park: `/re/collegepark/`

`?site=re` or `?site=eastside` redirects to those preview paths. Old `/costamesa` URLs 301 to the hub on production, and to `/re/` on preview.

## Update news

Edit `costamesa/data/updates.json`, then rebuild. Keep a real source and date on every item.
