# Skilled Sapiens survey

Open `/skilled-sapiens-survey-iim-guwahati`. Local and preview builds validate submissions without sending answers to Google. The production page stays closed until both server variables are configured.

## Current survey

[Survey v4](https://docs.google.com/spreadsheets/d/1Gk3Glf5cyHx6kML4Mq6ARZaDpdt8Pavq1JTb8JpXLwg/edit#gid=9723147) displays rows marked v4 in column K. Column D holds Q10 confidence in making the same choices in real life. Keep this separate from the earlier relevance measure.

## Archived v3 survey

Use [Survey v3](https://docs.google.com/spreadsheets/d/1Gk3Glf5cyHx6kML4Mq6ARZaDpdt8Pavq1JTb8JpXLwg/edit#gid=9723146). The hidden Responses tab feeds this view through the version marker in K. Preserve both tabs and the formula in A2. Column D records the exact Q2 answer. Report active, considering, past and purely hypothetical respondents separately when comparing willingness to pay. Country determines the scenario, challenge set and currency. The writer stores United Arab Emirates as UAE.

## Archived v2 results

Use [Survey v2](https://docs.google.com/spreadsheets/d/1Gk3Glf5cyHx6kML4Mq6ARZaDpdt8Pavq1JTb8JpXLwg/edit#gid=9723145) for analysis. Its A2 formula displays records with the v2 marker in column K. Leave the formula and spill area intact. The hidden Responses tab is the raw append destination. Its original headers are required by the deployed script and describe the older questionnaire. Use the visible v2 headings for v2 records.

Q4 resources are separated by a vertical bar. The resource count excludes None. Q7 benefits occupy two columns. The second is blank for a single choice. Q9 stores currency and band separately. Q10 records the payment arrangement.

## Connect the private spreadsheet

1. Run `node scripts/prepare-career.mjs` once from the project root. The generated script and matching key live in the ignored `.tools/career` directory. Keep both private.
2. Open [the response sheet](https://docs.google.com/spreadsheets/d/1Gk3Glf5cyHx6kML4Mq6ARZaDpdt8Pavq1JTb8JpXLwg/edit). Keep the Responses tab and its header row intact.
3. Under **Extensions → Apps Script**, paste the generated `.tools/career/Skilled-Sapiens.gs` into Code.gs. Save and choose **Deploy → New deployment → Web app**. Execute as **Me**, allow **Anyone**, then authorize. Keep the spreadsheet private.
4. Set the production-only Vercel variable `CAREER_SHEETS_URL` to the deployment URL ending in `/exec`. Set `CAREER_SHEETS_KEY` to the contents of `.tools/career/key` as a sensitive variable. Redeploy after configuration. Never put the key in client code.
5. To verify without adding rows, send an authenticated JSON POST with action `check` and the private key in the `key` field from a trusted server. Expect `{"ok":true}`.

The website checks self-declared eligibility (age 18 or older) and country. Each completed response has a random ID for retry protection. The sheet contains the ID and answers only. Price brackets are stored as text with currency in a separate column.
