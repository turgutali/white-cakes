# Formspree → White Cakes inquiry bridge

This optional relay receives the existing order-request form webhook, verifies Formspree's HMAC signature, maps only the selected request fields, and forwards them to a separate, token-gated Apps Script intake project. It does **not** turn requests into confirmed orders or reserve stock. Staff review the request in **Accounting → More → Website inquiries** and create an order only after confirming the product, delivery, quantity, and quoted price.

Run the local relay smoke check with `node integrations/formspree-worker/tests/worker-smoke.cjs` from the website repository root. It stubs the Apps Script receiver and covers request signatures, signature age, exact form allowlisting, streamed body-size limits, honeypot submissions, field mapping, duplicate responses, and retryable downstream failures. It does not contact Formspree, Cloudflare, Google, or the workbook.

## Required accounts and separation

- Formspree must allow the Webhook plugin. Its current documentation lists Webhooks on Professional and Business plans.
- A Cloudflare Workers account is needed for the signature-verifying relay.
- The receiver must be a separate, minimal Apps Script project deployed as the owner and accessible anonymously. Do not add the accounting UI or its RPC functions to that project. It should contain only `WebsiteIntake.gs`.
- The separate intake script writes to the existing authorized accounting workbook. Keep the staff accounting app deployed as **user accessing the web app**; never change its deployment to anonymous.

## Configure the intake receiver

1. In the accounting workbook, deploy the staff app's updated `Code.gs` and `Index.html`, then run owner-only `setup()` once. This creates `WebsiteInquiries` and `InquiryAudit` and adds address and inquiry source fields to Orders.
2. Create a second, standalone Apps Script project and paste `WebsiteIntake.gs` from the accounting package. In Script Properties set `WEBSITE_INTAKE_SHEET_ID` to the workbook ID and `WEBSITE_INTAKE_TOKEN` to a newly generated random value of at least 32 characters. Never commit either value.
3. In the intake script's Google Cloud project, authorize Sheets access. Deploy this minimal project as a Web App, executing as the deploying owner and allowing anonymous access. Copy the `/exec` URL. Verify that `GET` returns `{ "ok": false, "error": "POST required" }` and that the project contains no staff data methods.

## Deploy the relay

From this directory:

```sh
npx wrangler login
npx wrangler deploy
npx wrangler secret put FORMSPREE_SIGNING_SECRET
npx wrangler secret put APPS_SCRIPT_INTAKE_URL
npx wrangler secret put APPS_SCRIPT_INTAKE_TOKEN
```

Set `APPS_SCRIPT_INTAKE_URL` to the minimal receiver `/exec` URL, `APPS_SCRIPT_INTAKE_TOKEN` to the matching random token, and `FORMSPREE_SIGNING_SECRET` to the signing secret shown for the webhook in Formspree. Secrets are stored in Cloudflare Worker bindings, never in site JavaScript or source control. If a secret is rotated, update both ends.

Then in Formspree form `xjywgqvq` add a **Simple Webhook** in the Workflow tab pointing to the Worker URL and enable signing. Keep the normal email/Formspree submission action active. Test with a staff-owned synthetic request before relying on it. Formspree may retry failed deliveries; receiver de-duplicates exact webhook payloads by SHA-256 source ID.

## Data sent to the workbook

The relay sends name, phone, email, requested product/size/flavor, date, pickup/delivery choice, delivery address, cake message, selected colors, design notes, order notes, and an optional HTTPS photo URL. The receiver does not store the full raw Formspree payload, IP address, or webhook signing secret. Delivery address and contact fields remain restricted to the accounting workbook's existing staff permissions.

Before enabling this webhook for public submissions, update the site's privacy notice to name Google Sheets / the authorized bakery staff as an additional processor/recipient. Existing requests submitted through Formspree before the webhook is enabled are not copied. Do not backfill them without a separate review.

## Delivery behavior

The worker verifies the raw-body `Formspree-Signature` HMAC and rejects stale signatures, large payloads, missing or other form IDs. It then forwards a minimal normalized record with a separate shared token. Intake failures return a retryable response; duplicates return success without adding another row. The queue is intentionally independent of stock: only a staff-created accounting order gets recipe calculations and reservations.
