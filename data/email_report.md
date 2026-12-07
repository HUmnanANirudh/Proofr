# Email verification report

People checked: **307**. SMTP probing: **available**; addresses verified over SMTP: **295**.

## Status
| Status | Count | Share |
|---|---|---|
| valid | 79 | 25.7% |
| catch_all | 170 | 55.4% |
| invalid | 12 | 3.9% |
| unknown | 46 | 15.0% |

## By mail provider
| Provider | People | Verified over SMTP |
|---|---|---|
| google | 257 | 257 |
| none | 12 | 0 |
| microsoft | 16 | 16 |
| other | 22 | 22 |

> `valid` means the server accepted `RCPT TO` for that exact address, and the random-address probe was rejected, so the domain is not catch-all. `catch_all` means the domain accepts every address, so the guess is ranked by pattern frequency (confidence 40 to 80) and is not confirmed. Ground-truth accuracy was not measured (`ground_truth.csv` needs published founder addresses, a manual task).

## Scraper run (staging, `services/scraper-svc`)

Domains with results: **21**. Founders checked: **38**. Method: robots.txt-respecting crawl, MX lookup, RCPT probe (never DATA), catch-all detection.

| Status | Count | Share |
|---|---|---|
| valid | 11 | 28.9% |
| catch_all | 15 | 39.5% |
| invalid | 0 | 0.0% |
| unknown | 12 | 31.6% |

Limits: catch-all and Microsoft 365 domains cannot be confirmed by probing.
