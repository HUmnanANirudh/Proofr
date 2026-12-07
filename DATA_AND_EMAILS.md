# Startup database and founder emails

## 1. Startup database

**Target:** about 100 Indian startups and about 150 founders, hand-checked. Quality over size.

**Sources (all public, used within their terms):**

| Source                                                       | What it gives                                                | How                                                         |
| ------------------------------------------------------------ | ------------------------------------------------------------ | ----------------------------------------------------------- |
| yc-oss `companies/all.json` (open dataset, refreshed daily)  | YC companies with website, one-liner, industry, batch, team size, hiring flag, location | Download once and filter to India + Active (`ingest-yc.ts`) |
| YC company pages                                             | Founder names, short bios                                    | Read manually for the chosen companies                      |
| VC portfolio pages (Peak XV, Accel, Elevation, Blume, etc.)  | Non-YC Indian startups                                       | Manual                                                      |
| Company "About" / "Team" pages                               | Founders, titles, sometimes emails                           | Manual; check robots.txt before any fetch                   |
| Founders' personal sites, press interviews (Inc42, YourStory, etc.) | Education, past companies                                    | Manual, with a `source_url`                                 |
| LinkedIn                                                     | Profile URL **only as a link**                               | No scraping (its terms forbid it)                           |

**Selection criteria (D-016):** India HQ · active · Seed to Series C · 10–500 people · hiring or
funded in the last 18 months · sectors you'd actually join. Write down why each one made the list.

**CSV columns**

- `companies.csv`: name, domain, website, one_liner, sector, stage, batch, city, team_size, is_hiring, source, source_url
- `founders.csv`: company_domain, name, title, schools (`;`-separated), past_companies (`;`), location, bio, linkedin_url, source_urls (`;`)
- `ground_truth.csv`: name, company_domain, known_email, where_published (for accuracy testing only)

## 2. Finding founder emails

1. **Domain + MX.** Resolve the MX records for the company domain and record the provider
   (Google Workspace / Microsoft 365 / Zoho / other). No MX means stop: `invalid`.
2. **Learn the pattern.** Look for any public address on that domain (contact page, press
   page, careers page, a founder's site). It reveals the company's format.
3. **Generate candidates** in order of likelihood: `first@`, `first.last@`, `firstlast@`,
   `flast@`, `f.last@`, `first_last@`, `last@`. If the pattern is known, try only that one plus
   the top 2 others.
4. **Verify without sending.** SMTP: `EHLO` → `MAIL FROM` → `RCPT TO:<candidate>` → `QUIT`.
   Never send `DATA`. 250 means accepted, 550 means no such user.
5. **Detect catch-all.** Probe `zz-random-<uuid>@domain`. If it's accepted too, the domain
   accepts everything, so mark candidates `catch_all` and rank them by pattern likelihood.
6. **Score confidence:** valid (90) > catch-all + known pattern (70) > catch-all + guessed
   pattern (45) > unknown (20). Only `valid` and high-confidence `catch_all` count as "found".
7. **Escalate.** Send unknown and low-confidence catch-all results to Hunter's Email Finder
   (the free plan has 50 credits a month, enough to calibrate the sample).
8. **Measure.** Run against `ground_truth.csv` (founders who publish their own email),
   hiding the known address, and report pattern accuracy.

**Etiquette:** throttle per domain, use a real HELO hostname, stop on 4xx greylisting, and
don't probe the same domain repeatedly. Probing is not sending, and no founder receives anything.

**Report in `data/email_report.md`:** totals, % valid / catch-all / invalid / unknown,
accuracy against ground truth, a breakdown by mail provider, and the known limits (M365 and
catch-all domains are the weak spots).

## 3. Cost per 1,000 founders (check the prices on submission day)

| Approach                              | Rough cost                                                   | Notes                                                        |
| ------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------ |
| DIY (patterns + SMTP), self-hosted    | ~$5 (one small VPS with port 25 for a month)                 | Free software; catch-all domains stay uncertain; IP-reputation risk at scale |
| Hunter only                           | ~$25 (Starter: $49/mo for 2,000 credits; 1 credit per email found) | Easiest, best coverage                                       |
| DIY + bulk verifier as a second check | ~$5 + ~$3.70 (MillionVerifier, 10K-credit tier)              | Cheap, but doesn't resolve catch-alls any better             |
| **Hybrid (recommended)**              | **~$12–15**                                                  | DIY for everyone; only the ~30–40% catch-all/unknown go to Hunter. Replace 30–40% with your measured rate. |

Add time cost: about 2–4 hours of manual curation per 100 founders for background facts.