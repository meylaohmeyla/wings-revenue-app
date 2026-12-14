# Auto-upload of daily reports from Google Drive
Drive: shared drive 0AFDzdIzocdsaUk9PVA. Each night a folder named DDMMYYYY (e.g. 03122026) holds: DRER DDMMYYYY.pdf, MANAGER REPORT.pdf and 12 files "FORECAST <n> <MONTH> <YEAR>.pdf" (12 stay months ahead). Find it with Drive search: title = 'DDMMYYYY' and mimeType folder, created after the last ingested day. Use the PDFs (the .xlsx DRER copy is not used).
Steps:
1. Last ingested: list db `drer` (latest doc id) and `logs` (latest rep date prefix) of the tracker artifact https://claude.ai/artifact/RjJqRj1aJGXQiGB8J3WhoB. Find Drive date folders newer than that. If none, stop (nothing to upload).
2. Download the PDFs (Drive download_file_content saves blobs). Put them in a fresh empty dir.
3. cd tools/ingest; npm install; node ingest.js <outdir> <DRER.pdf> <MANAGER.pdf> <forecast pdfs...>  (creates drer.json, mgr.json, <id>.log.json, <id>.daily.json; check warnings; months with rn=0 are normal far ahead)
4. ArtifactData batch `set` (new ids, no if_version): logs/<id>, daily/<id> from the .log/.daily files; drer/<rep> from drer.json; mgr/<rep> from mgr.json. If a doc already exists, read its version and pass if_version.
5. Same-date-last-year comparison: also ingest last year's forecasts for the same calendar date (folder DDMM(YYYY-1) in the 2025 archive on the same shared drive). Parsed ids look like 2025-12-04_2026-01; skip if logs already has that rep date.
6. Then follow tools/REFRESH.md to republish the public view, app and GitHub copy.
Notes: no guest names are stored; GIT is not shown; the DRER warning "month-to-date total does not match the year-to-date table" is normal.

## Lighthouse (Gmail) – market demand and compset rates
Used by the "📈 Demand & Close" tab. Source: Gmail (it@wingsbycroske.com) emails from reports@mylighthouse.com.
1. "Morning Rateshopping Report - Wings by Croske Resort Langkawi" (daily ~07:10 MYT): attachment `..._bookingdotcom_lowest_los1_2guests.xlsx` (lowest rate for every hotel incl. Wings; use this one, not the bar_ file). Download it with the Gmail download_gmail_attachment tool.
2. `python3 tools/lighthouse/parse_rates.py <xlsx> <report YYYY-MM-DD> out.json` then ArtifactData `set` collection `lh`, doc id `rs_<report date>` (report date = date the email arrived in Malaysia time).
3. Weekly "N demand alerts: capture demand ..." email (Market Insight, Sundays): copy the alert days (date + level) and the four search tables (flight/hotel top countries and LOS) into doc `mi_<date>` with fields rep, kind:"mi", alerts, flightCountries, flightLos, hotelCountries, hotelLos (see existing doc mi_2026-11-30).
4. The tab always uses the newest `rs_` and `mi_` docs. build_view.py needs `live/lh` and `live/daily` pulled (daily: only the newest report date is used).

## YTD rooms available check (added 14 Dec 2026)
The 13 Dec 2026 DRER printed ACTUAL Y-T-D "Total Available Room" as 36,661, the same as rooms sold, so its YTD occupancy read 100% and RevPAR equalled ADR. parse.js (and the copy in index11.html) now repairs YTD when rooms available is missing or not more than rooms sold: it uses the manager report's YTD rooms available when given, otherwise rooms per day x days so far this year (only when month-to-date shows constant inventory), and recalculates YTD occupancy, occupancy excl. comp/house use, and RevPAR. The original value is kept as kpi.ytd.availPrinted and ingest prints a warning. The DRER tab also repairs stored docs on display (using the manager report of the same date) and shows a note.
