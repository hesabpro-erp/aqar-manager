# Aqar Manager — إدارة عقارات

Arabic-first property management platform: a marketing landing page, a full operations dashboard for the office, and two phone apps (agent and client). Server-rendered, RTL, zero runtime dependencies.

Built as App 7 of the 20-dashboard set on the Hesab Pro shell (same layout system, auth and seeding idiom), re-themed to a deep green + orange palette.

## Run

```bash
node --version   # Node 22+ (uses the built-in node:sqlite)
npm start        # http://localhost:3000
```

The SQLite database is created and seeded on first start (`data/aqar.db`). Delete `data/` to reseed. Port comes from `PORT` (default 3000).

## Demo logins

| Role | Email | Password | Lands on |
| --- | --- | --- | --- |
| مديرة النظام (admin) | `admin@aqarmanager.app` | `admin1234` | `/app` — dashboard |
| مندوب عقاري (agent) | `agent@aqarmanager.app` | `agent1234` | `/m/agent` — agent app |
| عميل (client) | `client@aqarmanager.app` | `client1234` | `/m/client` — client app |

Quick links: `/login/demo/admin`, `/login/demo/agent`, `/login/demo/client`. Roles are enforced server-side: the dashboard rejects agent and client, each phone app rejects the other roles.

## Screens

| # | Screen | Route |
| --- | --- | --- |
| 1 | Landing page | `/` |
| 2 | Sign in | `/login` |
| 3 | Dashboard | `/app` |
| 4 | العقارات (listings) | `/app/listings` |
| 5 | البحث (search) | `/app/search` |
| 6 | العملاء المحتملون (lead CRM) | `/app/leads` |
| 7 | المواعيد (appointments) | `/app/appointments` |
| 8 | الملاك (owners) | `/app/owners` |
| 9 | المستأجرون (tenants) | `/app/tenants` |
| 10 | العقود (contracts) | `/app/contracts` |
| 11 | العمولة (commission) | `/app/commission` |
| 12 | الصيانة (maintenance) | `/app/maintenance` |
| 13 | التقارير (reports) | `/app/reports` |
| 14 | الإدارة (admin) | `/app/admin` |
| 15 | Agent phone app | `/m/agent` |
| 16 | Client phone app | `/m/client` |

Screenshots in `docs/screenshots/` (`01`–`16`, plus `r-*.png` responsive shots).

## Stack

- Node 22, no dependencies — `node:http`, `node:sqlite`, `node:crypto`
- Server-rendered views in `src/views/`, hand-written CSS design system in `public/styles.css`
- Fonts served locally from `public/fonts/`

## Data

Every number on every screen is a query over seeded rows — nothing is typed into a template:

- **420 units** (`count(properties)`), **188 active contracts** (`contracts where status='ساري'`), **92% collection** (`sum(paid)/sum(due)` over invoices), 1,949,462 ج outstanding
- 26 owners, 196 tenants, 237 contracts (23 up for renewal, 26 closed), 104 leads across 5 stages, 68 maintenance tickets, 194 appointments across the last 14 days plus upcoming
- Long tails: prices from 5,500 to 60,000 ج/شهر, sale prices up to 6.5M, cities across Cairo, Giza, Alexandria, Mansoura and Assiut
- Dates are generated relative to the current day, so "today" is always today

## Responsive

Checked at 360, 390, 768, 1024, 1440 and 1920. The sidebar collapses to a sheet below 1024, KPI tiles reflow, card grids go 4 → 2 → 1, wide tables scroll inside their card, and the week strip wraps to 4 columns on phones.

## Photography

All photographs are Pexels (free licence), downloaded into `public/img/` and resized for the web — nothing is hotlinked.

Pexels photo IDs: 31656146, 6783942, 37339932, 39648471, 29123259, 38442104, 36355688, 35818904, 34166564, 7545494, 19889118, 5511099, 35203646, 9762890, 18075647, 19977288, 38850589, 14686150, 19650953, 10657877, 30721449, 30721448, 3747435, 6084238, 34930309, 12903030, 29463651, 34253781.

## Scripts

- `scripts/screenshot.sh [base-url]` — regenerate `docs/screenshots`
- `scripts/audit.sh [base-url]` — logged-in route audit for all three roles plus the POST mutations

## Notes

- No emoji anywhere in the served HTML; all icons are inline SVG from one icon set.
- Sidebar labels are Arabic, matching the rest of the interface.
- Demo credentials are listed on the sign-in page on purpose, for review.
