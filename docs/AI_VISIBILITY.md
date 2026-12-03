# AI and search visibility implementation report

**Last verified:** 2026-12-03 (UTC)
**Production host:** <https://www.thewhitecakes.com>
**Production deployment tested for the custom-cake redirect:** `dpl_2n5cewWhPyTKwPk2BipYfUtGp1JM` (`white-cakes-3dp3rwc2n-whitecake.vercel.app`)
**Source commit tested:** `0e2166c` (`Redirect stale custom cake guide URL`)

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
| Search Console/Bing submission state for the current sitemap | OWNER ACTION REQUIRED | The latest documented Google sitemap submission is historical (197 discovered URLs on 2026-11-19); the repository sitemap now has 344 URLs. Current Search Console and Bing reports were not available. |
| Automated smoke check has run in hosted GitHub Actions | PASS | GitHub Actions run `47006325237` completed successfully for source commit `4f18869659c4bd5f90ee7f4c1410fbb80c784428`; local production smoke also passed with zero failures. |

## Confirmed root causes and evidence

1. **Missing security response headers.** Before the change, live homepage and Bento responses returned `Strict-Transport-Security: max-age=63072000` but did not return `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, or `Permissions-Policy`. `vercel.json` had only redirect rules. The four headers were added under a catch-all Vercel header rule and are now present on production responses. This was an infrastructure hardening gap; it is not evidence of a search visibility cause.
2. **The first Git push did not move the production alias.** GitHub reported a successful Vercel check, but `vercel inspect www.thewhitecakes.com` still pointed to the previous production deployment. The authenticated CLI deployed the committed archive and explicitly promoted it. The alias then resolved to the new deployment, and the new headers were observed on the live domain. The later report/workflow commit was automatically deployed and promoted by the existing Git integration; the alias was checked again.
3. **Search Console shows excluded URLs, but no single cause for broader visibility is established.** On 2026-12-03, the current sitemap was successful with 344 discovered pages. The Page indexing report snapshot (last updated 2026-11-27) showed 271 indexed and 86 not indexed: 5 alternate canonical URLs, 1 404, 57 discovered but not indexed, and 23 crawled but not indexed. Those counts are a dated snapshot, not evidence that all 344 sitemap URLs should already be indexed. Search Console records a real Google crawl for the Bento URL; complete server request logs remain unavailable.
4. **A stale custom-cake guide URL returned 404.** Search Console identified `/how-to-brief-a-custom-cake-cebu/` as one 404 URL. A direct production GET confirmed HTTP 404, while the matching current guide `/journal/how-to-brief-a-custom-cake-cebu.html` returns HTTP 200 and is linked from current site content. A permanent redirect now maps the stale URL to that guide. The live GET after deployment returned HTTP 200 at the guide destination in one redirect; the guide itself was unchanged. On 2026-12-03, Search Console accepted a validation request for the 404 issue (“Validation started”). This means Google will recheck the affected URL; it does not guarantee a specific indexing result.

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

- **Google Search Console:** In Brave, the submitted `/sitemap.xml` showed **Success**, submitted 2026-11-27, last read 2026-12-03, 344 discovered pages, and 0 discovered videos. The Page indexing report was last updated 2026-11-27: 271 indexed; 86 not indexed (5 alternate canonical URLs, 1 404, 57 discovered-not-indexed, 23 crawled-not-indexed). The 57 discovered URLs showed no crawl date in sample rows; the 23 crawled-not-indexed sample rows were last crawled 2026-11-28 or 2026-11-29. The crawled-not-indexed detail panel showed validation started 2026-12-03; this review did not initiate that action. Treat coverage as a dated snapshot, not a guaranteed sitemap-to-index ratio.
- **Bento URL Inspection:** `/bento-cakes-cebu/` showed “URL is on Google” and “Page is indexed”; last crawl was 2026-12-02 20:09. Product snippets showed one valid, eligible item. Google listed missing `review` and `aggregateRating` as optional, non-critical fields; do not add fabricated reviews. Breadcrumbs and merchant listing items were also detected as valid, with non-critical notices.
- **Bing Webmaster Tools:** Historical documentation records a 59-URL sitemap as Processing on 2026-11-18 and an IndexNow notification. Current processing and AI Performance reports were not available: **OWNER ACTION REQUIRED**.
- **IndexNow:** Historical notes record accepted URL batches, including 175 changed canonical URLs on 2026-11-19. No new notification was sent for this infrastructure-only change.
- Sitemap inclusion, robots permission, and simulated access do not prove crawling or indexing. Technical eligibility does not guarantee rankings, mentions, or citations.

## Structured data and product consistency

- **Structured data:** The five sampled production pages returned 1–4 JSON-LD blocks each; every sampled block parsed as JSON. Canonical URLs matched the requested canonical page. Formal Schema.org semantic validation and Google rich-result eligibility remain **NOT VERIFIED**.
- **Bento product:** The page text, Product Offer, homepage price table, and `llms.txt` consistently show a starting price of **₱150**, PHP, with the special price valid through **2026-12-25**. Product JSON-LD reports `price: 150`, `priceCurrency: PHP`, and `priceValidUntil: 2026-12-25`. The copy says final price depends on size/finish and delivery is quoted separately; the listed price is not represented as a guaranteed total.
- **Broader menu:** The live homepage and `llms.txt` list matching menu starting prices and promotion dates. No cross-source inconsistency was found in the product facts sampled for this report. Recheck prices after the Dec 25, 2026 promotion expiry.

## Changes and files

- `vercel.json` — added four global response headers and a permanent redirect for the stale custom-cake guide URL while retaining the two existing Bento redirects.
- `scripts/check_live_visibility.py` — added a no-dependency production checker for raw HTML, canonical links, robots directives, JSON-LD syntax, challenge text, security headers, the legacy URL redirect, discovery resources, and simulated crawler user agents.
- `.github/workflows/live-visibility-smoke.yml` — added scheduled daily checks at 01:17 UTC, a `workflow_dispatch` entry point, and a focused push trigger. The workflow uses read-only repository permissions and requires no secrets.
- `docs/AI_VISIBILITY.md` — this report and rollback procedure.

Untracked owner files present before this work were left untouched and were excluded from the Vercel production archive. The Vercel project is configured as a static “Other” project; no application framework or price data was changed.

## Automated testing and monitoring

`python3 scripts/check_live_visibility.py` passed locally against production on 2026-12-03 with **0 failed checks**, including the new one-hop legacy URL redirect check. The GitHub Actions workflow is configured to repeat the smoke checks daily and on workflow/script changes. Its first hosted run (run `47006325237`) completed successfully. This monitor performs simulated crawler requests and must not be reported as verified crawler traffic.

## Remaining issues and owner actions

1. Review Search Console URL Inspection, Page Indexing, crawl statistics, Performance, and Core Web Vitals while signed in; resubmit the current 344-URL sitemap if appropriate.
2. Review Bing Webmaster Tools sitemap processing and AI Performance; verify IndexNow key ownership and send future URL batches only after content changes.
3. Enable/confirm GitHub Actions and check the first scheduled run. Configure alert routing if the owner wants notifications outside the repository UI.
4. If authenticated AI crawler traffic must be proven, provide a request-log source that exposes source IPs or an authoritative verified-bot classification. Current Vercel CDN records expose User-Agent and country but not raw IP, so do not treat those User-Agent strings as proof. Logs older than 12 hours require the Vercel entitlement noted above. Keep simulated and observed-but-unverified requests separate in reports.
5. Run formal structured-data eligibility tools and consider a Content-Security-Policy only after reviewing inline scripts, analytics consent, Formspree, WhatsApp, and other third-party dependencies.
6. Recheck promotional product data after 2026-12-25 and update the page, JSON-LD, sitemap metadata where needed, and `llms.txt` together.

## Potential costs

The security header change and checker add no paid service. The daily GitHub Actions job consumes runner minutes; costs depend on the repository's GitHub plan and existing usage. Vercel reports that request logs older than 12 hours require Observability Plus, a Priority project, or Enterprise Agents & Apps entitlement; none was purchased for this work.

## Rollback procedure

The last-known-good production deployment before the legacy URL redirect was `dpl_G4yEpAgQ1hmSjvyDNacVY1xmtYSY` (`white-cakes-8a3xiumeb-whitecake.vercel.app`). To restore it with the authenticated Vercel CLI if the redirect causes trouble:

```sh
vercel promote dpl_G4yEpAgQ1hmSjvyDNacVY1xmtYSY --scope whitecake --yes
```

Then verify `vercel inspect www.thewhitecakes.com --json --scope whitecake` and check the production URL and response headers. This restores the prior full deployment (including its source and configuration). To keep the current source but remove only the new headers, revert commit `874de2a` on `main`, push the revert, create a production deployment from that committed tree, and promote it to the domain. Do not revert unrelated working-tree files.

## Prioritized future improvements

1. Connect verified Search Console, Bing, and Vercel request-log evidence to a recurring crawl/indexing review.
2. Establish a CSP compatible with current inline code and third-party services, then consider additional browser security headers.
3. Add formal schema validation and representative page content/price consistency checks to the daily smoke job.
4. Add owner-selected alert delivery for failed production checks and document who receives it.
5. Reassess page coverage and customer value using actual search query and conversion data before expanding content further.
