# Audio Purchase Lab v7 review

[Questionnaire](audio-survey-script.md) · [Product catalogue and source checks](audio-survey-catalogue.md)

Run `npm run dev` and open `/survey`. Vercel production serves the main survey. Preview deployments return 404. Vercel supplies BLOB_READ_WRITE_TOKEN through the production-only private Blob store. Keep this credential server-side.

## Sessions and exports

Production uses private, immutable objects under `audio/v7/main/sessions/` for the assignment and three locked decisions. Completed responses are saved once under `audio/v7/main/responses/`. The counter shows a total with separate figures for completed live responses and unique v7 pilot IDs from the designated archive. Live counts may lag by five minutes. Older Sheets data stays separate. The public site has no download or import endpoint.

On the owner's computer, use Survey Data.cmd to download the 32-column live CSV or archive copied spreadsheet rows. Imports use a separate private prefix and never count as live submissions. Additional archives do not automatically change the counter. The command needs a signed-in Vercel account with access to dogs-dow.

Each completed session normally uses five advanced write operations. Abandoned sessions, retries, uncached counter requests and exports also use storage operations. Check usage in the Vercel dashboard before expanding recruitment.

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
