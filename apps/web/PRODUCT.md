# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Students and early-career job-seekers in India. They cold-email startup founders (mostly YC-backed and a few curated non-YC companies) for internships and first roles. They are usually working through a batch of ten to twenty founders in one sitting, on a laptop, and are nervous about sounding generic or spammy. People sign up with an email and password and each sees only their own data. A second, separate user is the operator (the admin account), who uses `/admin` to run scrapes, verify email addresses, review what was found, and edit the data tables.

## Product Purpose

Help a job-seeker write a short, personal email to the right founders: add a CV and a few answers, see founders ranked by what you genuinely share with them, get a first draft built only from those shared facts, edit it, schedule it inside business hours, and track the conversation. Success is a reply, so the draft must read like a person wrote it and the process must stay safe while the user is still learning.

## Positioning

Warm, explainable matching. Every founder is ranked by a deterministic weighted score and every match shows its reason (same school, past employer, city, sector, hiring). Drafts use only facts both sides share, are templates the user edits, and no LLM is involved anywhere. A mail-merge or a lead database cannot truthfully say why this founder, for you.

## Operating Context

The flow has five steps in order: About you, People, Drafts, Schedule, Conversations, plus Explore and Lists for browsing and saving founders. Emails are sent through scheduled slots (weekday filter, recipient-local business hours, daily cap, random gap). The admin side collects and verifies founder data with a local Python scraper (SMTP probing needs a non-serverless host) and approves results through a review queue. Resumes are local PDF files; the database is Neon Postgres.

## Capabilities and Constraints

- **SAFE_MODE is on by default** (project rule in `CLAUDE.md`, not an interview answer). Every send, manual or scheduled, goes to `TEST_RECIPIENT`, never to a founder, and a banner says so on every screen. The banner is never removed.
- No LLM at runtime. The CV is read by rules and the user fixes the profile by hand. Drafts are deterministic templates in three tones (warm, direct, brief), 80 to 120 words.
- Email addresses carry a verification status (valid, catch-all, invalid, unknown). Catch-all cannot be confirmed by probing, so the UI must not overstate certainty.
- No scraping against terms; no LinkedIn scraping. Every founder fact has a `source_url`.
- Founder backgrounds are thin (76 of 289 founders have a school), so many people show "Nothing in common yet". Empty states have to say what to do next.
- Deployment is not decided.

## Brand Commitments

Product name in the UI is "Proofr" (repo name "Proofr"). Voice is plain, calm and human, for example "We couldn't load this page. Your work is safe." Not growth-marketing. The admin area is a separate operator surface and should read as a tool, not as part of the user flow.

## Evidence on Hand

Real data only: 154 India-HQ YC companies, about 290 founders from public YC pages, 15 non-YC companies and 19 founders from Wikipedia, with measured email verification (79 valid, 170 catch-all, 12 invalid, 46 inconclusive of 295 probed). There are no testimonials, customer logos, user counts or reply-rate benchmarks, and none may be invented.

## Product Principles

1. Explain every match: if the product ranks or writes something, it shows why.
2. Safe before clever: nothing reaches a real founder while safe mode is on, and the UI keeps saying so.
3. Honest about uncertainty: catch-all addresses, thin profiles and short drafts are stated plainly, not hidden.
4. The user's voice wins: every generated thing (profile, draft) is a starting point that is easy to edit by hand.
5. Calm and short: copy and screens help a nervous first-time cold emailer, they don't pressure them.

## Accessibility & Inclusion

No formal standard was specified. Existing code already uses semantic landmarks, labelled controls, `aria-live` status and a native `<dialog>`; keep that baseline (keyboard operable, visible focus, status not conveyed by colour alone).
