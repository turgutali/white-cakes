# Google Analytics and search visibility

## GA4 installed in site code

- Measurement ID: `G-G780Z21WJJ` (supplied for this site; property ownership has not been verified in Google Admin).
- `js/analytics-consent.js` sets analytics and advertising consent to denied by default. It loads GA4 only after the visitor allows analytics; rejecting leaves the tag unloaded. The visitor can reopen settings from the footer or Privacy Notice.
- Analytics events: `generate_lead` after a successful homepage or cake-order form submission; `form_start`; `order_cta_click`; and generic `contact` for WhatsApp. Events contain no form fields. Page URLs omit query strings. WhatsApp click URLs can hold order details, so click propagation is stopped after the generic contact event.
- The old GTM container (`GTM-T4NPB5VF`) is not loaded. Its tags cannot be reviewed from this repository; leaving it active beside the direct GA4 tag risked duplicate measurement or unreviewed third-party tags.

## Google account actions to finish

1. In Google Analytics Admin, confirm the supplied Measurement ID belongs to the `thewhitecakes.com` web stream.
2. Under Admin → Data Streams → the web stream → Enhanced Measurement, disable **Outbound clicks** and **Form interactions**. This prevents automatic event collection from inspecting links and forms; the order flow can create a WhatsApp link with a prefilled message.
3. Keep Google Signals and advertising personalization disabled unless the business has a separately reviewed advertising use.
4. Use Tag Assistant to confirm no Google tag request before consent, then one `page_view` and the custom events after consent. Confirm successful form submission fires once without any form values. Check Realtime and DebugView; mark `generate_lead` as a key event.
5. If `GTM-T4NPB5VF` carries other business tags, inspect its account configuration before publishing this branch. Reintroduce only tags that are needed and configure each for the visitor's consent.

Google documents the [Google tag installation](https://developers.google.com/tag-platform/gtagjs), [consent mode](https://developers.google.com/tag-platform/security/guides/consent), [enhanced measurement controls](https://support.google.com/analytics/answer/9216061), and [Tag Assistant verification](https://developers.google.com/analytics/devguides/collection/ga4/troubleshoot).

## Discovery checklist

### Google Search Console

- Verify the canonical domain property `https://www.thewhitecakes.com/` and submit `https://www.thewhitecakes.com/sitemap.xml` (344 canonical URLs).
- Inspect the homepage, core product pages, delivery pages, and representative English/Tagalog/Cebuano pages. Review chosen canonical, rendering, crawl, and indexing status.
- Review queries, pages, clicks, impressions, CTR, average position, and Core Web Vitals monthly. Connect GA4 for lead outcomes. The latest account numbers in the project notes are dated 2026-11-19; the current signed-in report was not accessible during this code review.

### Local and other discovery

- Complete the pending Google Business Profile video verification; do not create a duplicate. Keep business name, service areas, phone, website, and hours consistent.
- Verify the site in Bing Webmaster Tools and resubmit the current sitemap. Check IndexNow only after a complete related batch; it does not submit pages to Google.
- Keep profile details consistent on Facebook, Instagram, the owner-verified MyCebu listing, and relevant local wedding/event directories. Correct existing profiles instead of duplicating them.
- Avoid city doorway pages and mass-produced article expansion. The site already has 298 Journal articles; use Search Console demand and actual lead quality to decide which existing cluster merits useful updates.

Rankings and index coverage are controlled by search engines and cannot be guaranteed. Account-side verification, indexing reports, Business Profile verification, and GTM review require business Google account access; this branch changes site files only.
