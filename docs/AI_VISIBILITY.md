# AI and search visibility implementation report

**Last verified:** 2026-12-03 (UTC)
**Production host:** <https://www.thewhitecakes.com>
**Production deployment tested for the FAQ canonical redirect:** `dpl_HC7sJ4i1we212hVTYi2iJw84rZN9` (`white-cakes-3dp3rwc2n-whitecake.vercel.app`)
**Source commit tested:** `e0c6bc2` (`Canonicalize FAQ URL across site`)

## Executive summary

The live site serves the tested page content directly in HTML, returns the same content to standard and simulated search/AI crawler user agents, exposes a 344-URL sitemap and `llms.txt`, and returns parseable JSON-LD on the sampled pages. The apex and one legacy Bento URL each redirect once to their canonical `www` or Bento destination.

The confirmed infrastructure issue was that production had HSTS but lacked four useful browser security response headers. Those headers were added and verified on the promoted production deployment. The Git push alone did not move the production domain; the authenticated Vercel deployment was explicitly promoted after the production alias was checked. No indexing, ranking, AI mention, or citation outcome is guaranteed by these technical checks.

## Findings and status

| Finding | Status | Evidence |
| --- | --- | --- |
| Production HTML is available without client-side rendering for the sampled pages | PASS | Raw GETs returned HTTP 200, a main heading, and substantial `<main>` content; the live browser also rendered the Bento page. |
| Search/AI crawler access is consistent for the simulated user agents | PASS (simulation only) | Googlebot, Bingbot, and OAI-SearchBot user-agent strings received HTTP 200 and the same body sizes as standard requests on all five sampled pages. |
| Robots.txt declares major search and AI crawler groups and allows `/` | PASS | Live robots.txt returned HTTP 200; rules allow all paths and name Googlebot, Bingbot, OAI-SearchBot, GPTBot, ClaudeBot, and PerplexityBot. |
| Actual verified crawler traffic is reaching the origin | NOT VERIFIED | No Vercel request logs, log drain, Search Console crawl statistics, or equivalent verified crawler records were available in this workspace. A user-agent simulation is not proof of real crawler traffic. |
| Sampled canonicals and JSON-LD syntax are valid | PASS | Live canonical links match the final URLs; JSON-LD parses on all five sampled pages. |
| Google/Bing rich-result eligibility and external structured-data validation | NOT VERIFIED | JSON syntax was parsed locally. Google Rich Results Test and other schema eligibility tools were not run. |
| Production security response headers | FIXED | Four missing headers were added and then observed on HTML, sitemap, robots, and llms responses. HSTS was already present. |
| Google Search Console sitemap and indexing requests | PARTIAL | Current sitemap is successful with 344 discovered pages; 11 individual crawl requests were confirmed accepted, but request acceptance does not confirm indexing. Bing status remains unavailable. |
| Automated smoke check has run in hosted GitHub Actions | PASS | GitHub Actions run `47006325237` completed successfully for source commit `4f18869659c4bd5f90ee7f4c1410fbb80c784428`; local production smoke also passed with zero failures. |

## Confirmed root causes and evidence

1. **Missing security response headers.** Before the change, live homepage and Bento responses returned `Strict-Transport-Security: max-age=63072000` but did not return `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, or `Permissions-Policy`. `vercel.json` had only redirect rules. The four headers were added under a catch-all Vercel header rule and are now present on production responses. This was an infrastructure hardening gap; it is not evidence of a search visibility cause.
2. **The first Git push did not move the production alias.** GitHub reported a successful Vercel check, but `vercel inspect www.thewhitecakes.com` still pointed to the previous production deployment. The authenticated CLI deployed the committed archive and explicitly promoted it. The alias then resolved to the new deployment, and the new headers were observed on the live domain. The later report/workflow commit was automatically deployed and promoted by the existing Git integration; the alias was checked again.
3. **Search Console shows excluded URLs, but no single cause for broader visibility is established.** On 2026-12-03, the current sitemap was successful with 344 discovered pages. The Page indexing report snapshot (last updated 2026-11-27) showed 271 indexed and 86 not indexed: 5 alternate canonical URLs, 1 404, 57 discovered but not indexed, and 23 crawled but not indexed. Those counts are a dated snapshot, not evidence that all 344 sitemap URLs should already be indexed. Search Console records a real Google crawl for the Bento URL; complete server request logs remain unavailable.
4. **A stale custom-cake guide URL returned 404.** Search Console identified `/how-to-brief-a-custom-cake-cebu/` as one 404 URL. A direct production GET confirmed HTTP 404, while the matching current guide `/journal/how-to-brief-a-custom-cake-cebu.html` returns HTTP 200 and is linked from current site content. A permanent redirect now maps the stale URL to that guide. The live GET after deployment returned HTTP 200 at the guide destination in one redirect; the guide itself was unchanged. On 2026-12-03, Search Console accepted a validation request for the 404 issue (“Validation started”). This means Google will recheck the affected URL; it does not guarantee a specific indexing result.
5. **The obsolete FAQ `index.html` alias was not canonical.** The URL returned the FAQ content with a canonical pointing to `/faq/`, while the old variant was absent from the sitemap and had site links pointing to it. A permanent Vercel redirect now maps `/faq/index.html` to `/faq/`; 11 tracked HTML pages and the SEO page generator now link to `/faq/`. Search Console confirmed `/faq/` is already on Google. The old alias was not submitted for indexing.

## Before-and-after production tests

Tests were run directly against the live custom domain before and after promotion on 2026-12-03. “Raw GET” means a direct HTTP GET with no browser JavaScript execution. Crawler names below describe simulated `User-Agent` strings only.

| Requested URL | Final URL | Before | After | Redirects | Content type | Indexability / essential HTML | JSON-LD |
| --- | --- | --- | --- | ---: | --- | --- | --- |
| `/` | `/` | 200, 536 ms | 200, about 0.5–0.8 s | 0 | `text/html; charset=utf-8` | indexable; H1 and main content present | 4 blocks, valid JSON |
| `/bento-cakes-cebu/` | same | 200, 612 ms | 200, about 0.3–0.4 s | 0 | `text/html; charset=utf-8` | indexable; product, price, order details present | 3 blocks, valid JSON |
| `/about/` | same | 200, 737 ms | 200, about 0.3–0.4 s | 0 | `text/html; charset=utf-8` | indexable; business identity and contact content present | 2 blocks, valid JSON |
| `/journal/what-is-a-bento-cake.html` | same | 200, 698 ms | 200, about 0.3–0.4 s | 0 | `text/html; charset=utf-8` | indexable; H1 and article content present | 1 block, valid JSON |
| `/order/` | same | 200, 396 ms | 200, about 0.3–0.5 s | 0 | `text/html; charset=utf-8` | indexable; order form content present | 2 blocks, valid JSON |
| `/basic-bento-cake-cebu` | `/bento-cakes-cebu/` | 200 final, one redirect | 200 final, one redirect | 1 | `text/html; charset=utf-8` | indexable final page | 3 blocks, valid JSON |
| `/how-to-brief-a-custom-cake-cebu/` | `/journal/how-to-brief-a-custom-cake-cebu.html` | 404 | 200 final, one permanent redirect, 759 ms | 1 | `text/html; charset=utf-8` | destination is indexable | destination has valid JSON-LD |
| `https://thewhitecakes.com/` | `https://www.thewhitecakes.com/` | 200 final, one redirect | 200 final, one redirect | 1 | `text/html; charset=utf-8` | indexable final page | 4 blocks, valid JSON |

The post-deployment checker also tested all five page URLs using standard, simulated Googlebot, simulated Bingbot, and simulated OAI-SearchBot user agents. All returned HTTP 200 with zero redirects on canonical URLs. Response time varied roughly from 0.3 to 0.8 seconds in those runs. The body sizes were the same across user agents for each URL. No CAPTCHA or challenge markup was detected in the sampled HTML. No-JavaScript eligibility is based on the raw HTML response, not on an attempt to disable scripts inside the browser.

### Security headers before and after

| Header | Before | After |
| --- | --- | --- |
| `Strict-Transport-Security` | `max-age=63072000` | `max-age=63072000` |
| `X-Content-Type-Options` | Missing | `nosniff` |
| `X-Frame-Options` | Missing | `SAMEORIGIN` |
| `Referrer-Policy` | Missing | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | Missing | `camera=(), geolocation=(), microphone=()` |
| `Content-Security-Policy` | Missing | Still missing; requires a separate compatibility review of inline scripts and third-party integrations before rollout. |

HTTPS/TLS requests succeeded. The browser and direct GET checks both reached the production Bento URL after deployment. No active WAF challenge or firewall block was observed in these tests. This is not a full penetration test or a test from Google's/Bing's actual crawler networks.

## AI crawler accessibility matrix

| Crawler | robots.txt | Simulated live request | Production log evidence |
| --- | --- | --- | --- |
| Googlebot | Allowed | HTTP 200 on sampled pages | Search Console confirms the Bento URL crawl on 2026-12-02. Vercel User-Agent entries alone are not identity-verified. |
| Bingbot | Allowed | HTTP 200 on sampled pages | User-Agent entries exist, including our simulated tests; source identity NOT VERIFIED. |
| OAI-SearchBot | Allowed | HTTP 200 on sampled pages | Vercel recorded five OAI-SearchBot User-Agent requests to `/robots.txt` on 2026-12-02 (HTTP 200/308, WAF allow, country US). Raw client IP is absent, so actual OpenAI origin is NOT VERIFIED. |
| GPTBot | Allowed | Not separately simulated in this run | No matching User-Agent in 1,426 available production request records for the last 12 hours; outside this window NOT VERIFIED. |
| ClaudeBot | Allowed | Not separately simulated in this run | No matching User-Agent in the same 1,426-record window; outside this window NOT VERIFIED. |
| PerplexityBot | Allowed | Not separately simulated in this run | No matching User-Agent in the same 1,426-record window; outside this window NOT VERIFIED. |
| Google-Extended | Allowed | Not separately simulated in this run | NOT VERIFIED; this is a robots.txt control token, not a separate HTTP crawler User-Agent in these checks. |

### Vercel production request-log check (2026-12-03)

Vercel CLI 68.2.0 returned 1,426 production CDN request records for 2026-12-02 13:14–2026-12-03 01:14 UTC. Records expose `clientUserAgent`, `clientIpCountry`, status, path, and WAF action, but no raw client IP. The `/robots.txt` OAI-SearchBot records were separate from the checker’s exact simulated `OAI-SearchBot/1.0` User-Agent; they are credible UA observations but cannot be authenticated without a source IP. Googlebot, Bingbot, and OAI-SearchBot records matching the checker’s configured strings are simulated requests and are excluded from verified-traffic claims. The log query included a uniquely tagged 200 test request, confirming that the 12-hour request-log query was returning live production events.

The 7-day request-log query returned `plan_upgrade_required`: Vercel requires Observability Plus, a Priority project, or Enterprise Agents & Apps entitlement for CDN request logs older than 12 hours. No add-on was purchased. The 12-hour evidence window is sufficient for this snapshot but does not establish crawler activity outside that window.

An independent web retrieval tool could not retrieve the homepage, robots.txt, or sitemap during this session (tool returned an internal retrieval error). This does not indicate a site-side block: direct HTTP GETs and the browser succeeded. The independent retrieval path is therefore **NOT VERIFIED**.

## Search engine submission status

- **Google Search Console sitemap:** In Brave, the submitted `/sitemap.xml` showed **Success**, submitted 2026-11-27, last read 2026-12-03, 344 discovered pages, and 0 discovered videos. The Page indexing report was last updated 2026-11-27: 271 indexed; 86 not indexed (5 alternate canonical URLs, 1 404, 57 discovered-not-indexed, 23 crawled-not-indexed). This is a dated snapshot, not a current result for every URL. All 57 discovered URLs in the supplied export were present in the sitemap. The FAQ alias was the one crawled-not-indexed URL from the 23-row export that was absent from the sitemap; its canonical target `/faq/` is indexed.
- **Coverage drilldown audit (2026-12-03):** The two user-supplied CSV exports contained 80 URLs (57 discovered-not-indexed and 23 crawled-not-indexed in the 2026-11-27 report). Before the FAQ redirect deployment, all 80 requested URLs returned HTTP 200 with `text/html` on direct production GETs, no `noindex` directive, and substantial HTML content without JavaScript execution. The 57 discovered URLs were in the sitemap; 22 of the 23 crawled URLs were in it. The 23-page sample had a median of about 523 main-content words; the 57-page sample median was about 363. One page measured 246 words. No same-language pair in the sample exceeded 0.222 three-word-shingle similarity. This audit found no confirmed sitewide HTTP, robots, `noindex`, or duplicate-content cause. These results establish technical fetchability, not that Google will index every URL.
- **FAQ URL before/after:** Before the fix, `/faq/index.html` returned 200, declared `/faq/` as canonical, and was not in the sitemap. After commit `e0c6bc2` was promoted, it permanently redirects to `/faq/` in one hop; `/faq/` returns 200, is the sitemap URL, and Search Console reports it indexed. The production smoke checker passed the redirect check.
- **Current URL Inspection spot checks:** Google reported these older drilldown examples as already indexed: `/journal/farewell-cake-cebu.html`, `/corporate-cake-orders-cebu-tagalog/`, `/journal/welcome-home-cake-cebu.html`, `/birthday-cakes-cebu-ceb/`, `/birthday-cakes-cebu-tagalog/`, `/anniversary-cakes-cebu-tagalog/`, `/wedding-cakes-cebu-tagalog/`, `/cake-delivery-lapu-lapu-ceb/`, `/christmas-cakes-cebu-tagalog/`, and the canonical target `/faq/`. This confirms the 2026-11-27 exclusion report is stale for at least some rows. Google currently reported `/anniversary-cakes-cebu-ceb/`, `/bento-cakes-cebu-ceb/`, `/bento-cakes-cebu-tagalog/`, `/custom-cakes-cebu-ceb/`, `/cake-delivery-mandaue-ceb/`, `/ordering-ceb/`, `/order/`, `/ordering-tagalog/`, `/bouquet-cakes-cebu-tagalog/`, and `/journal/cebu-cake-calendar-2027-ceb.html` as not indexed. `/cake-delivery-cebu-city-ceb/` was reported as “URL unknown,” with no referring sitemap/page detected in its live Inspection view, despite appearing in the export; the 2027 calendar page had the same discrepancy. These URL Inspection results can also change as Google processes requests.
- **Google indexing requests accepted (2026-12-03):** Search Console visibly confirmed each URL was added to the priority crawl queue. The accepted set is `/anniversary-cakes-cebu-ceb/`, `/bento-cakes-cebu-ceb/`, `/bento-cakes-cebu-tagalog/`, `/cake-delivery-cebu-city-ceb/`, `/custom-cakes-cebu-ceb/`, `/cake-delivery-mandaue-ceb/`, `/ordering-ceb/`, `/order/`, `/ordering-tagalog/`, `/bouquet-cakes-cebu-tagalog/`, and `/journal/cebu-cake-calendar-2027-ceb.html` (11 URLs). The result shown was “Indexing requested” / URL added to a priority crawl queue. This is **not** confirmation that any URL has since been crawled or indexed. The remaining canonical URLs are represented by the successful 344-URL sitemap; the FAQ alias was correctly excluded and redirected. We did not make 80/80 individual requests and do not claim the remaining URLs are indexed.
- **Validation status for the 404 report:** Search Console showed “Validation started” for the stale custom-cake URL issue on 2026-12-03. This report does not claim Google has completed the recheck.
- **Bento URL Inspection:** `/bento-cakes-cebu/` showed “URL is on Google” and “Page is indexed”; last crawl was 2026-12-02 20:09. Product snippets showed one valid, eligible item. Google listed missing `review` and `aggregateRating` as optional, non-critical fields; do not add fabricated reviews. Breadcrumbs and merchant listing items were also detected as valid, with non-critical notices.
- **Bing Webmaster Tools:** Historical documentation records a 59-URL sitemap as Processing on 2026-11-18 and an IndexNow notification. Current processing and AI Performance reports were not available: **OWNER ACTION REQUIRED**.
- **IndexNow:** Historical notes record accepted URL batches, including 175 changed canonical URLs on 2026-11-19. No new notification was sent for this infrastructure-only change.
- Sitemap inclusion, robots permission, and simulated access do not prove crawling or indexing. Technical eligibility does not guarantee rankings, mentions, or citations.

## Structured data and product consistency

- **Structured data:** The five sampled production pages returned 1–4 JSON-LD blocks each; every sampled block parsed as JSON. Canonical URLs matched the requested canonical page. Formal Schema.org semantic validation and Google rich-result eligibility remain **NOT VERIFIED**.
- **Bento product:** The page text, Product Offer, homepage price table, and `llms.txt` consistently show a starting price of **₱150**, PHP, with the special price valid through **2026-12-25**. Product JSON-LD reports `price: 150`, `priceCurrency: PHP`, and `priceValidUntil: 2026-12-25`. The copy says final price depends on size/finish and delivery is quoted separately; the listed price is not represented as a guaranteed total.
- **Broader menu:** The live homepage and `llms.txt` list matching menu starting prices and promotion dates. No cross-source inconsistency was found in the product facts sampled for this report. Recheck prices after the Dec 25, 2026 promotion expiry.

## Business trust and Bento price update (2026-12-03)

| Finding | Status | Evidence |
| --- | --- | --- |
| Current Bento price schedule | FIXED — production confirmed | Live About, homepage, Bento page, FAQ, price guides, office guide, language alternatives, and `llms.txt` state ₱150 through Dec 25, 2026 and ₱159 from Dec 26. Live raw GETs returned both dates and amounts. |
| Stale ₱449 WhatsApp prefill | FIXED — production confirmed | The affordable Bento article now opens a neutral WhatsApp question about current starting price, delivery quote, and availability. No ₱449 prefill remains in the live page. |
| Blank “regular price” in Bento office guide | FIXED — production confirmed | The office guide now says ₱150 through Dec 25 and ₱159 from Dec 26, with design changes and delivery quoted separately. Empty price placeholders were also removed from the wedding and christening guides; no standard custom price was invented. |
| DTI business-name evidence | FIXED — production confirmed | Reviewed the supplied one-page certificate visually and extracted its text. It names THE WHTE CAKES SHOP (National), Business Name No. 8628157, valid Nov 19, 2026–Nov 19, 2031. Public About and organization JSON-LD show the business name and number; the registrant's personal name and certificate-specific code are omitted. |
| Delivery coverage clarity | FIXED — production confirmed | About, FAQ, ordering page, homepage, Bento page, and `llms.txt` state delivery can be arranged via Maxim, Grab, or Lalamove when the live app accepts the full route. Fees and timing depend on the address-based app quote; Talisay is conditional on availability. |
| Google recrawl requests | PARTIAL | Search Console accepted fresh crawl requests for `/about/` and `/bento-cakes-cebu/`. The `/faq/` request was rejected because the account had reached its daily quota; retry on another day. Acceptance does not guarantee a crawl or indexing result. |
| Third-party trust claims | PARTIAL | The About page links to the MyCebu directory profile and identifies it as a business-claimed listing, not an independent review. No independently verified customer reviews or ratings were found in the available evidence. |
| After-change production result | PASS | Production deployment `dpl_3BTLhGXxPvd2j5dCprau81GKX2yb` serves the updates. Brave rendered the live About page; raw GETs and simulated GPTBot/ClaudeBot requests returned indexable HTML with valid JSON-LD and no challenge text. Actual verified crawler traffic remains **NOT VERIFIED**. |

The DTI certificate is a source document for the business name and registration number only. It is not included in the public site files. The user-provided Bento prices are business facts supplied by the owner; the price is clearly described as a starting price, with delivery and requested design changes quoted separately.

### Before-and-after production results

Raw GETs execute no page JavaScript. “GPTBot” and “ClaudeBot” below are simulated User-Agent strings, not verified bot visits. The four “before” measurements were made against the live domain just before deployment; the two blog pages are included in the after check because their price copy changed in this release.

| Requested URL | Before: HTTP / redirects / response | After: HTTP / redirects / response | Content type and indexability | Essential content / JSON-LD / challenge |
| --- | --- | --- | --- | --- |
| `/about/` | 200 / 0 / 227 ms | 200 / 0 / 305 ms | HTML; `index, follow`; canonical matches | DTI No. 8628157 and delivery details present; 2 JSON-LD blocks valid; no challenge |
| `/bento-cakes-cebu/` | 200 / 0 / 225 ms | 200 / 0 / 199 ms | HTML; `index, follow`; canonical matches | ₱150 through Dec 25 and ₱159 from Dec 26 present; 3 JSON-LD blocks valid; no challenge |
| `/faq/` | 200 / 0 / 279 ms | 200 / 0 / 193 ms | HTML; `index, follow`; canonical matches | Bento schedule and courier delivery present; 2 JSON-LD blocks valid; no challenge |
| `/ordering/` | 200 / 0 / 870 ms | 200 / 0 / 444 ms | HTML; no `meta robots` tag (default is indexable); canonical matches | Maxim/Grab/Lalamove, conditional coverage, and live-fee wording present; no JSON-LD; no challenge |
| `/journal/affordable-bento-cake-cebu.html` | Not separately timed before release | 200 / 0 / 470 ms | HTML; `index, follow`; canonical matches | ₱159 schedule and current WhatsApp question present; 1 JSON-LD block valid; no challenge |
| `/journal/corporate-office-cakes-cebu.html` | Not separately timed before release | 200 / 0 / 503 ms | HTML; `index, follow`; canonical matches | No blank regular-price field; ₱159 schedule present; 1 JSON-LD block valid; no challenge |

After-release direct requests using simulated GPTBot and ClaudeBot strings returned HTTP 200, zero redirects, the same essential text, and valid JSON-LD on all six listed URLs. Responses were 192–259 ms for those simulated requests. The standard browser-like raw GET timings were 199–503 ms. These timings are single observations and can vary by network and cache state. The live production smoke script also passed with 0 failed checks. No authenticated crawler request logs or independent external AI retrieval confirmation were available, so verified crawler traffic and external AI retrieval remain **NOT VERIFIED**.

The repository's GitHub Pages Jekyll build completed successfully for source commit `6509a3f` (run `47025164999`); this is a build result, not the Vercel production deployment. The page changes first appeared on production deployment `dpl_3BTLhGXxPvd2j5dCprau81GKX2yb`. Later report-only commits caused Vercel to build again; the production alias was rechecked and remained READY. This release was pushed to `main`; no sitemap resubmission was needed. Search Console accepted fresh crawl requests for `/about/` and `/bento-cakes-cebu/`; the `/faq/` request hit the account's daily quota and can be retried tomorrow. A request being accepted does not prove a crawl or indexing outcome.

## Changes and files

- `vercel.json` — added four global response headers and a permanent redirect for the stale custom-cake guide URL while retaining the two existing Bento redirects.
- `vercel.json`, 11 tracked HTML pages, and `scripts/build_seo_pages.py` — permanently redirect the obsolete FAQ alias to `/faq/` and emit `/faq/` links in generated output.
- `scripts/check_live_visibility.py` — added a no-dependency production checker for raw HTML, canonical links, robots directives, JSON-LD syntax, challenge text, security headers, the legacy URL redirect, discovery resources, and simulated crawler user agents.
- `.github/workflows/live-visibility-smoke.yml` — added scheduled daily checks at 01:17 UTC, a `workflow_dispatch` entry point, and a focused push trigger. The workflow uses read-only repository permissions and requires no secrets.
- `about/index.html`, `index.html`, `ordering/index.html`, `bento-cakes-cebu*/index.html`, `faq*/index.html`, English/Cebuano/Tagalog price guides, selected office and cake guides, and `llms.txt` — owner-confirmed DTI business number, courier-app delivery conditions, and aligned Bento price schedule; see current deployment status above.
- `docs/AI_VISIBILITY.md` — this report, rollback procedure, and dated trust/price update results.

The trust and pricing change is commit `6509a3f` and production deployment `dpl_3BTLhGXxPvd2j5dCprau81GKX2yb`. Its previous production deployment is `dpl_BffhkFYmVhQBoi35ZGaQEZ61ERzK`.

Untracked owner files present before this work were left untouched and were excluded from the Vercel production archive. The Vercel project is configured as a static “Other” project; no application framework or price data was changed.

## Automated testing and monitoring

`python3 scripts/check_live_visibility.py` passed locally against production on 2026-12-03 with **0 failed checks**, including the new one-hop legacy URL redirect check. The GitHub Actions workflow is configured to repeat the smoke checks daily and on workflow/script changes. Its first hosted run (run `47006325237`) completed successfully. This monitor performs simulated crawler requests and must not be reported as verified crawler traffic.

## Remaining issues and owner actions

1. Review Search Console URL Inspection and Page Indexing after Google processes the 11 accepted requests. The sitemap is already successful with 344 discovered pages; verify coverage rather than repeatedly resubmitting it. Where a URL still has no referring page or sitemap evidence, check internal links and the current sitemap URL before requesting indexing.
2. Review Bing Webmaster Tools sitemap processing and AI Performance; verify IndexNow key ownership and send future URL batches only after content changes.
3. Enable/confirm GitHub Actions and check the first scheduled run. Configure alert routing if the owner wants notifications outside the repository UI.
4. If authenticated AI crawler traffic must be proven, provide a request-log source that exposes source IPs or an authoritative verified-bot classification. Current Vercel CDN records expose User-Agent and country but not raw IP, so do not treat those User-Agent strings as proof. Logs older than 12 hours require the Vercel entitlement noted above. Keep simulated and observed-but-unverified requests separate in reports.
5. Run formal structured-data eligibility tools and consider a Content-Security-Policy only after reviewing inline scripts, analytics consent, Formspree, WhatsApp, and other third-party dependencies.
6. Recheck promotional product data after 2026-12-25 and update the page, JSON-LD, sitemap metadata where needed, and `llms.txt` together.

## Potential costs

The security header change and checker add no paid service. The daily GitHub Actions job consumes runner minutes; costs depend on the repository's GitHub plan and existing usage. Vercel reports that request logs older than 12 hours require Observability Plus, a Priority project, or Enterprise Agents & Apps entitlement; none was purchased for this work.

## Rollback procedure

The last-known-good production deployment before the FAQ canonical change (but after the custom-cake redirect and security headers) was `dpl_2n5cewWhPyTKwPk2BipYfUtGp1JM` (`white-cakes-3dp3rwc2n-whitecake.vercel.app`). To restore it with the authenticated Vercel CLI if the FAQ redirect causes trouble:

```sh
vercel promote dpl_2n5cewWhPyTKwPk2BipYfUtGp1JM --scope whitecake --yes
```

Then verify `vercel inspect www.thewhitecakes.com --json --scope whitecake` and check the production URL and response headers. This restores the prior full deployment (including its source and configuration) and also rolls back the FAQ URL change. To keep newer fixes while removing only the FAQ change from source, revert commit `e0c6bc2` on `main`, push the revert, create a production deployment from that committed tree, and promote it to the domain. To roll back the older custom-cake redirect or security headers, use their earlier documented commits/deployments separately. Do not revert unrelated working-tree files.

For this trust-and-pricing release, the immediately previous production deployment was `dpl_BffhkFYmVhQBoi35ZGaQEZ61ERzK`. Roll back only this release with:

```sh
vercel promote dpl_BffhkFYmVhQBoi35ZGaQEZ61ERzK --scope whitecake --yes
```

Then inspect the production alias and recheck `/about/`, `/bento-cakes-cebu/`, and `/faq/`. This rolls back the price and About updates together; it does not change Git history.

## Prioritized future improvements

1. Connect verified Search Console, Bing, and Vercel request-log evidence to a recurring crawl/indexing review.
2. Establish a CSP compatible with current inline code and third-party services, then consider additional browser security headers.
3. Add formal schema validation and representative page content/price consistency checks to the daily smoke job.
4. Add owner-selected alert delivery for failed production checks and document who receives it.
5. Reassess page coverage and customer value using actual search query and conversion data before expanding content further.

## Payment partner marks update (2026-12-03)

The homepage, About, FAQ, and `/ordering/` now show local copies of the GoTyme Bank, GCash, Maya, and PayPal logos beside the accepted payment-method text. Existing owner-confirmed bank transfer availability remains in the text. Images are stored in `assets/payment-partners/`; source URLs and brand-use clarification are recorded in its README. The presentation identifies payment services and does not state that the bakery is sponsored or formally partnered with the brands.

The app release is production deployment `dpl_J9uZzp2kMX1rHLpgexX1zgnzozFF` (`READY`), with both production host aliases active. Before the release, pages named GCash, bank transfer, and PayPal in text only; GoTyme Bank and Maya were absent and no payment logos were shown. After the release, Brave rendered all four marks on `/ordering/`, and raw no-JavaScript GETs returned all four logo references in the page source:

| Requested URL | Final URL | HTTP / redirects | Response time | Content type / indexability | Result |
| --- | --- | --- | --- | --- | --- |
| `/` | `https://www.thewhitecakes.com/` | 200 / 0 | 951 ms | `text/html`; indexable | Four payment names and all four logo references present |
| `/about/` | `https://www.thewhitecakes.com/about/` | 200 / 0 | 737 ms | `text/html`; `index, follow` | Four payment names and all four logo references present |
| `/ordering/` | `https://www.thewhitecakes.com/ordering/` | 200 / 0 | 685 ms | `text/html`; default indexable | Four payment names and all four logo references present |
| `/faq/` | `https://www.thewhitecakes.com/faq/` | 200 / 0 | 428 ms | `text/html`; `index, follow` | Four payment names and all four logo references present; logos appear in the payment answer |

All four local assets also returned HTTP 200: GoTyme SVG (`image/svg+xml`, 4,685 bytes, 464 ms), GCash PNG (`image/png`, 13,382 bytes, 557 ms), Maya SVG (`image/svg+xml`, 4,992 bytes, 435 ms), and PayPal PNG (`image/png`, 35,963 bytes, 535 ms). The live visibility checker passed with 0 failed checks. Its Googlebot, Bingbot, and OAI-SearchBot checks are simulated User-Agent requests, not confirmed visits. No challenge evidence was found, and the existing JSON-LD syntax checks passed. The SVGs parse as XML. Response times are single observations and can vary.

The site was tested in a standard visual browser and with raw HTTP GETs that do not execute JavaScript. Actual payment transactions were not made. Authenticated crawler logs and external AI retrieval remain NOT VERIFIED.

## Homepage, ordering, and delivery update (2026-12-03)

### Changes included

- Added a prominent, linked Christmas cake feature to the homepage with the owner-confirmed ₱650 price through Dec 25, Noche Buena ask-by date (Dec 21), and Media Noche ask-by date (Dec 28). The note says holiday orders remain subject to availability and the three-day minimum.
- Listed the owner-confirmed payment methods—GCash, bank transfer, and PayPal—on the homepage, About, FAQ, and `/ordering/`. The copy says payment instructions follow agreement on the date, design, and written total; the 50% deposit confirms the order.
- Aligned the Signature Marble card with the Dec 25 price window and clarified the Bento card's ₱150 / ₱159 schedule. The Bouquet card now uses the existing ivory cake with dusty-rose piped flowers. Marble/Bento framing and the compact price card layout were adjusted.
- Added Talisay and Consolacion to visible delivery coverage descriptions, with explicit live courier app acceptance conditions, and to the homepage Organization `areaServed` data.
- Replaced Facebook's numeric profile URL with the vanity URL and added Messenger actions beside WhatsApp.
- Added Prices and About links to the `/ordering/` primary navigation and reduced the consent banner footprint, including on small screens above the sticky action dock.
- No customer testimonials or ratings were invented. Independent customer reviews remain unverified and are not presented as evidence.

### Verification status

Before deployment, the production homepage and `/ordering/` each returned HTTP 200 and HTML, but the homepage had no Christmas feature and neither page contained the accepted payment methods. Local JSON-LD blocks parsed on the modified homepage (4 blocks), About (2), and FAQ (2); `/ordering/` has no JSON-LD. `git diff --check` passed.

The final image correction is live on Vercel production deployment `dpl_8uyg7uam9kAaspy9SZ9H9N6JQrvP` (`READY`), with both `www.thewhitecakes.com` and `thewhitecakes.com` aliases. Production requests below were made after that release using raw GETs; page HTML is present in the response without executing JavaScript. `GPTBot` and `ClaudeBot` are simulated User-Agent strings. The corrected release's direct request sample:

| Requested URL | Final URL | HTTP / redirects | Response time (standard / GPTBot / ClaudeBot) | Content type / indexability | Essential HTML / structured data / challenge |
| --- | --- | --- | --- | --- | --- |
| `/` | `https://www.thewhitecakes.com/` | 200 / 0 | 1,025 / 597 / 613 ms | `text/html`; indexable | Christmas deadlines and payment methods present; 4 JSON-LD blocks parse; no challenge evidence |
| `/ordering/` | `https://www.thewhitecakes.com/ordering/` | 200 / 0 | 457 / 247 / 330 ms | `text/html`; default indexable (no robots exclusion) | Prices, About, payment methods, and delivery apps present; no JSON-LD; no challenge evidence |
| `/about/` | `https://www.thewhitecakes.com/about/` | 200 / 0 | 459 / 209 / 284 ms | `text/html`; `index, follow` | Business/payment/delivery details present; 2 JSON-LD blocks parse; no challenge evidence |
| `/faq/` | `https://www.thewhitecakes.com/faq/` | 200 / 0 | 456 / 184 / 188 ms | `text/html`; `index, follow` | Payment and courier details present; 2 JSON-LD blocks parse; no challenge evidence |

The browser check in Brave rendered the Christmas hero and ordering navigation. The collection view showed the corrected blush Bouquet image and the Bento `₱150` / `₱159 from Dec 26` schedule. The live visibility checker passed with **0 failed checks** after the image correction; it also checked simulated Googlebot, Bingbot, OAI-SearchBot and discovery resources. Formal external Schema.org validation was not run, so only JSON-LD syntax is verified here. The cookie banner's code and compact layout changed, but the banner itself did not appear in this browser session; visual verification of a fresh-consent state is **NOT VERIFIED**.

No authenticated crawler log source was available. All bot User-Agent checks are simulations and do not prove actual Google, OpenAI, Anthropic, or other crawler access. Search Console and Bing submission/indexing outcomes were not changed by this release. An independent external AI retrieval result was unavailable; actual AI retrieval and citations remain **NOT VERIFIED**. Test response times are single samples and vary with network and cache state.

### Rollback

The production deployment immediately before this release was `dpl_DdgTpLBH2Lz1U3iHiJAwCFTZXpCX` (`white-cakes-1c8let2wu-whitecake.vercel.app`). Restore it with:

```sh
vercel promote dpl_DdgTpLBH2Lz1U3iHiJAwCFTZXpCX --scope whitecake --yes
```

Then inspect `www.thewhitecakes.com` and recheck `/`, `/ordering/`, and `/about/`. This returns the prior complete deployment but leaves the new Git commit on `main`. To preserve unrelated later deployments, deploy the last desired source commit and promote that deployment instead. No untracked owner files are part of this release.
