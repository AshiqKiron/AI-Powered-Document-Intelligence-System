# Daily PM job scan (Kiron)

Scheduled automation: scan employer ATS/careers pages and verified web search for **Product Manager**, **Senior Product Manager**, and **Head of Product** roles suitable for **Md Ashiquzzaman Kiron** (Dhaka, Bangladesh).

## Candidate profile

- **Level:** PM / Senior PM / Head of Product (not junior). At most one junior/mid PM only if truly worldwide remote.
- **Location:** Based in Dhaka. Exclude US-only, UK-only, EMEA-only remote unless relocation or visa sponsorship is explicit. Include worldwide remote, workable timezone overlap (e.g. CET ±4h from BD), APAC remote, or realistic relocation/visa paths.
- **Background:** ~8 years PM; PLG B2B/B2C SaaS; WordPress/WooCommerce/Wix/Shopify; Mixpanel/GA; remote async teams; AI/agentic product systems and LLM eval tools.
- **Quality bar:** ≥50% match; direct employer apply URL (Greenhouse, Lever, Ashby, Recruitee, or official careers — not aggregator-only).

## Employer pages to check each run

1. https://automattic.com/work-with-us
2. https://jobs.ashbyhq.com/supabase , https://jobs.ashbyhq.com/ruby-labs
3. https://job-boards.greenhouse.io/gitlab , https://job-boards.greenhouse.io/privategdcareers , https://job-boards.greenhouse.io/flodesk , https://job-boards.greenhouse.io/enveritas
4. https://jobs.elastic.co/jobs/category/product-management
5. https://careers.wix.com/team/prod-mgt
6. https://www.mailerlite.com/jobs
7. https://jobs.booking.com (product)
8. https://www.atlassian.com/company/careers/all-jobs
9. https://www.shopify.com/careers , https://www.hubspot.com/careers/jobs

## Web search (each run)

`remote product manager worldwide greenhouse OR ashby OR lever` — verify every hit on the employer site; confirm posting is still open.

## Scoring

Estimate match 50–95 from overlap with SaaS/PLG, WordPress/CMS/commerce, growth/experiments, AI PM, remote async PM. Drop below 50% or roles that cannot hire from Dhaka without relocation (unless relocation path is explicit).

## Deliverables

1. Replace `docs/PM_JOB_SCAN_LATEST.md` with run date (Asia/Dhaka), count, table, and “career pages worth watching”.
2. Append to personal log: `pm-jobs-daily-log.md` (path configured in automation).

## Personal log format

```markdown
## YYYY-MM-DD (Asia/Dhaka)

### New since last scan
- Company — Title — match% — Apply: URL

### Removed / closed
- ...

### Top 3 to apply today
1. ...
```