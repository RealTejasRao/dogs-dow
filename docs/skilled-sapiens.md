# Skilled Sapiens survey

Open `/skilled-sapiens-survey-iim-guwahati`. Local and preview builds validate submissions without sending answers to Google. The production page stays closed until both server variables are configured.

## Survey v5

See [the full questionnaire and cell values](../Skilled-Sapiens-v5-Full-Survey.md). Keep the sheet private. Survey v5 reads only rows marked v5 in K from the hidden Responses tab. Its original headers are required by Apps Script. Never use the hidden headers to interpret answers. The email field is optional and appears only with interview consent.

## Connect the private spreadsheet

1. Run `node scripts/prepare-career.mjs` once from the project root. The generated script and matching key live in the ignored `.tools/career` directory. Keep both private.
2. Open [the response sheet](https://docs.google.com/spreadsheets/d/1Gk3Glf5cyHx6kML4Mq6ARZaDpdt8Pavq1JTb8JpXLwg/edit). Keep the Responses tab and its header row intact.
3. Under **Extensions → Apps Script**, paste the generated `.tools/career/Skilled-Sapiens.gs` into Code.gs. Save and choose **Deploy → New deployment → Web app**. Execute as **Me**, allow **Anyone**, then authorize. Keep the spreadsheet private.
4. Set the production-only Vercel variable `CAREER_SHEETS_URL` to the deployment URL ending in `/exec`. Set `CAREER_SHEETS_KEY` to the contents of `.tools/career/key` as a sensitive variable. Redeploy after configuration. Never put the key in client code.
5. To verify without adding rows, send an authenticated JSON POST with action `check` and the private key in the `key` field from a trusted server. Expect `{"ok":true}`.

The website checks self-declared eligibility (age 18 or older), country and the applicable experience or business-stage screen. Each completed response has a random ID for retry protection. Currency and proposed price are stored as separate text values. An optional interview email is saved with answers only if the respondent selects Yes and supplies an address.
