# Audio Purchase Lab v7 review

[Questionnaire](audio-survey-script.md) · [Product catalogue and source checks](audio-survey-catalogue.md)

Run `npm run dev` and open `/survey`. Vercel production serves the main survey. Preview deployments return 404. Set both server-only webhook variables in Vercel Production and deploy the Apps Script before collecting responses. The Start button requires a successful main count. Earlier responses, including the original Google Sheet, remain separate.

## Sessions and exports

### Google Sheets

New v7 tabs have 32 columns ending in `round3_clicks`. Deploy the updated script before deleting the trailing `response_json` column from existing v7 tabs. New submissions leave that column blank until it is deleted. Development keeps full records locally. Production stores assignments and round locks in the private Audio Lab v7 sessions tab and confirms completion only after Audio Lab v7 main acknowledges the response. Keep spreadsheet access restricted. Leave previous versions unchanged. For a pending v6 retry only, append `v6` after the response ID in the command below.

The landing page counts populated response IDs in the active v7 tab only, excluding the header and blank rows. Older deployments that return the original tab's count without confirming the requested mode show “Response count unavailable” until updated.

In development, after the local file is committed, the server posts the saved response to the web app configured by `AUDIO_SURVEY_WEBHOOK_URL` and `AUDIO_SURVEY_WEBHOOK_SECRET`. Update the existing Apps Script deployment with [the server script](../scripts/audio-survey-sheets.gs) using Deploy → Manage deployments → Edit → New version → Deploy. The deployment URL and script property remain unchanged.

The script creates `Audio Lab v7 demo` and `Audio Lab v7 pilot` on first use. The original response tab is unchanged. A pending warning means the local copy exists but Sheets has not acknowledged it. To retry an individual record, use the file name without its extension as the ID. Replace demo with pilot for pilot records.

```sh
node --env-file=.env.local scripts/sync-audio-response.mjs demo <response-id>
```

Retries are deduplicated by ID. Automated browser tests should use a separate local server with both webhook settings empty to avoid sending test rows.

The development server defaults to demo. `AUDIO_SURVEY_MODE=pilot` selects a separate pilot folder. Start creates a fresh random ID. Resume survey restores the unfinished v7 draft in the same tab. Completion clears the draft. Neither category ends the survey. Either assigns a category with equal probability.

Development records are JSON files under `.tools/audio-survey/v7/<mode>/responses/<id>.json`. The corresponding `sessions/<id>` holds immutable assignments and round locks. Screened and incomplete sessions do not enter completed responses.

- The server shuffles four distinct brands in Round 1 and five products independently in Round 2. Round 3 inserts the concept in one of six positions without moving the existing products relative to one another.
- `assignment.shelves` captures ordered cards, fixed prices, specifications, local image paths and URLs. `rounds` contains separate immutable choices, prices, timestamps, optional outside product details and clicked product IDs by round. Repeated clicks appear in order, capped at the last 100 per round. Clicking indicates an attempt to open a listing, not a confirmed visit or a read. Clicks persist in the draft and are sent with the round lock.
- Every completion records `round2_source`, `transition.from`, `transition.to` and `switched_to_concept`. Group switching rates by category and source. Divide the number switching to the concept in each group by all completions in that same group.
- The historical fictional bands in `assignment.nirvanaBand` are inclusive. Earbuds use ₹1,800–₹3,700 and headphones use ₹3,100–₹5,100. Zenith Pro and Eutopia 2 ANC (₹4,999) are `nirvana_in_band`. Ivy Pro and 751 ANC are `nirvana_outside_band`. Keep the v6 classification for its ₹5,999 Eutopia 2 ANC.
- The other sources are `competitor_above_5000`, `competitor_up_to_5000`, `other_product`, `undecided` and `no_purchase`. Free-text choices remain in other_product. Raw brand, range and price remain available when provided.
- Purchase history follows confidence and is submitted with the final response. A first-time buyer has only purchased=false. For prior buyers, recency is optional and priorRange is optional for boAt only.
- The optional personal budget is independent of the ₹9,000 scenario. Respondents with known historical boAt purchases up to ₹5,000 see the recommendation screen. The 3–4 minute target requires pilot validation.

## Verification

Tests cover the two categories, all concept positions, seven source classifications, order preservation, locked choices, repeat assignments, mode isolation, optional fields, screening, resumption and response files. Browser runs at 1366 × 768 and 375 × 812 exercised links in separate tabs with simulated destination responses. Live listing checks are documented in the catalogue. Availability at individual postcodes was not tested.

## Artwork

The built-in ImageGen prompt for [the opening image](../public/images/audio-lab-studio.webp) was “Square studio product photograph for an independent audio study on seamless pure white #ffffff background. Entirely visible sculptural pair of premium matte silver over-ear headphones with plush off-white woven fabric ear cushions, brushed metal and a single tiny vivid orange control button. A graceful three-quarter angle leaning diagonally, both cushions visible. In foreground left, small matching open charging case with two ivory wireless earbuds. Close, cohesive still life composition, real contact shadows fading to pure white, high-end industrial design editorial, daylight side key with crisp subtle detail. Center the arrangement with 10 percent white breathing space on every edge. No text, no brand marks, no graphics, no podium.”
