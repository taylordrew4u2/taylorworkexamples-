# Response header configuration

The Pages build generates `dist/_headers` for caching, `nosniff`, and referrer policy. HTML, `robots.txt`, and `sitemap.xml` revalidate; the current hashed static directory and generated optimized images are immutable. Other assets, including unversioned fonts, logos, and originals, retain the platform cache policy. The single greedy splat in `/*/` covers nested directory pages under [Pages' documented matching rules](https://developers.cloudflare.com/pages/configuration/headers/#splats).

HSTS is managed at the zone so it also covers the separate `/api/project-brief` Worker, without duplicate origin and edge HSTS headers.

`hsts.json` is the reviewed request body for `PATCH /zones/86aed94bc5e01fe920f46d7f60b565ec/settings/security_header`. It enables six months of HSTS without `includeSubDomains` or `preload`. It does not change SSL mode, DNS, redirects, or the global browser cache TTL.

Baseline before this change: zone HSTS was disabled with `max_age: 0`, SSL mode was `full`, HTTPS redirects and certificates were verified, and browser cache TTL was `14400`. Before applying the policy, save the complete current `value` from `GET` on that same endpoint. Apply only after source validation and inspect the resulting live response headers.

To roll back, PATCH the same endpoint with the saved baseline as `{ "value": <saved value> }`, then verify the setting and live headers. Cloudflare's [documented disable flow](https://developers.cloudflare.com/ssl/edge-certificates/additional-options/http-strict-transport-security/#disable-hsts) sets Max Age Header to `0`. Browsers must receive `max-age=0` over valid HTTPS to clear a cached policy immediately; an absent header does not clear it. Otherwise their previously cached HSTS policy remains until it expires. Keep HTTPS available throughout rollback.
