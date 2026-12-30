# Flock Watch

[Compare seasons](https://coolcode.ca/flockwatch/) · [December 2026 edition](https://coolcode.ca/flockwatch/#season=2026&other=2025&week=25&edition=2026-12-24T07:21:43Z)

<!-- coolcode:guide -->
Across the first 25 complete weeks of 2026–27, the December 23 CFIA table recorded 62 infected premises in Canada. The same span in 2025–26 had 96. Select British Columbia, change the cutoff or open a record for order and quarantine changes. Count premises IDs, never birds or human cases.
<!-- /coolcode:guide -->

We use the [Canadian Food Inspection Agency investigation table](https://inspection.canada.ca/en/animal-health/terrestrial-animals/diseases/reportable/avian-influenza/latest-bird-flu-situation/investigations-and-orders), including highly pathogenic avian influenza and low pathogenic H5. A premises can share a primary control zone with others. One reported ID yields one record. CFIA’s public detection date takes precedence over hidden HTML sort values. The ID retains its displayed spelling. Internally we normalize numeric leading zeros. Keep in mind the 9 November 2023 revision to non-commercial premises thresholds when comparing types. These numbers cannot establish exposure, unique farms or economic effects.

Comparison seasons begin on the Monday of ISO week 27 and end on the Sunday before the next such Monday. This keeps autumn and spring in the same cycle. We compare equal counts of weeks completed by the source page date. The printed example covers 29 June to 20 December 2026 and 30 June to 21 December 2025. Later complete weeks can appear dimmed. The records panel can include the incomplete first season, all earlier dates and the latest partial week. Published counts can lag or change. The earliest record in the December 2026 snapshot was 20 December 2021.

Choose an archived edition for the information known at capture. The first capture is a baseline, not evidence that an order started on that day. We retain an amended order separately from quarantine release. When CFIA lists both the zone and order as “To be determined”, we keep those values until an update appears. Select that order status and All available dates to include pending records in the latest partial week. Links store comparison choices in the URL fragment. Searches and exports run locally. Only the standard CoolCode aggregate visit counter runs alongside the tool.

## Expand or customize

Edit web/config.json to set initialProvince, initialType, rowsPerPage or initialWeeks (a positive count or "latest"). Provinces and types are read from records, independent of the defaults. To add a new source classification review scripts/refresh.py parsing rules and web/model.mjs grouping logic first.

Use Python 3.12 with no dependencies. Run `python scripts/refresh.py` daily. Each newly observed page date or data change appends an edition, recording a SHA-256 digest of the response. The version history stores only differing facts. Missing prior IDs, unexpected status formats, duplicates and date regressions abort publication. Investigate source withdrawals before changing those checks. A successful fetch updates web/data/status.json. Prior checked times are retained in Git.

Run `node --test tests/*.test.mjs`, `python -m unittest discover -s tests -v` and `python scripts/build.py`. Serve dist with `python -m http.server -d dist`. For browser testing install tests/browser-requirements.txt, run `python -m playwright install chromium` then `python tests/browser_smoke.py`. Commit reviewed code and data to main for Pages deployment, keeping dist untracked. Verify the published date, filters, individual records and CSV.
