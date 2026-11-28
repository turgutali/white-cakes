# White Cakes staff accounting link

`/accounting/` is a no-index staff entry page on the static website. It sends staff directly to the Google Apps Script accounting app; the static website never receives or stores orders, payments, stock quantities, expenses or receipt images. The Apps Script source, setup guide, and local demo preview live in [`apps-script/`](apps-script/), including the separate website inquiry receiver.

## Preview the integrated page locally

Run `python3 -m http.server 8002` from the website repository and open <http://localhost:8002/accounting/>. The local staff page opens `apps-script/Index.html` on the same local origin. Demo edits stay in the current browser's local storage and do not connect to staff records.

## Connect the app

1. Open the private Google Sheet named `White Cakes Accounting` in the project owner's Drive. It is prepared with the app's 17 tabs and illustrative stock/recipe data; real orders, payments, expenses, receipts, and customer records are empty. Open **Extensions → Apps Script**, paste `apps-script/Code.gs`, `apps-script/Index.html` (as an HTML file named `Index`), and `apps-script/appsscript.json`, then run `setup()` as the workbook owner. Follow `apps-script/README.md` for backup, demo-data, and upgrade details. Deploy the Apps Script web app as a new version and keep access limited to the authorized Google accounts. The app should execute as the user opening it so the workbook permissions apply.
2. Copy the deployment URL ending in `/exec` into `WHITE_CAKES_ACCOUNTING_URL` in `config.js`.
3. Test `/accounting/` while signed in with both authorized Google accounts. Confirm an unrelated account cannot open the workbook or app.

The page accepts only a `https://script.google.com/macros/s/<deployment-id>/exec` URL. It does not embed the app or relax Apps Script frame protections. On localhost only, an unconfigured page offers the demo at `/accounting/apps-script/Index.html`; that demo saves to the current browser only.

Do not put the workbook ID, OAuth tokens, passwords or other credentials in `config.js`. The deployment URL is a launch address, not an access control; Google account and spreadsheet permissions must protect the data.
