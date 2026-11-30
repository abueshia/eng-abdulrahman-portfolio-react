# Frontend–API Integration Report — Phase 7 (Part 1)

> Reference: `API_CONTRACT.md` and `FRONTEND_HANDOFF.md` (copied from the backend repository), plus the real responses in `docs/api-fixtures/`.
> The backend repository was not modified. Everything that needs to be changed on the backend is documented in §3.

## 1. Connected Resources

| Resource | Endpoint | Notes |
| :-- | :-- | :-- |
| Projects | `GET /projects` (all pages with `per_page=50`), `GET /projects/{slug}` | Listing, details, related projects, sitemap, and CreativeWork JSON-LD |
| Experiences | `GET /experiences` | `achievements` is normalized into a clean list |
| Testimonials | `GET /testimonials`, `POST /testimonials` | Multipart upload; text fields keyed by the active page locale |
| FAQs | `GET /faqs` | Visible section + `FAQPage` JSON-LD + `llms.txt` |
| Contact | `POST /contact` | No WhatsApp relay while the resource is live |

Everything else (settings, services, stats, About, and skills) remains static as before.

## 2. Differences Between the Contract and Frontend Expectations (and How They Were Handled)

| # | Difference | Frontend Handling |
| :-: | :-- | :-- |
| 1 | Project fields: `short_description` instead of `summary`, `project_type`/`project_type_label` instead of `type`, `challenge[{title, description}]` instead of `challenges[{title, body}]`, and `repo_url` instead of `github_url` | Normalized in the mapper (`services/api/mappers/projects.js`) |
| 2 | No `architecture`, `decisions`, `preview_image`, `cover_alt`, or gallery image alt texts | The architecture diagram is hidden for real projects (renders automatically if the fields are added). The hover preview uses the first gallery image. Alt text falls back to the title, and gallery images use the numbered title `(1/17)` |
| 3 | `description`/`solution`/`results` are raw strings with `\r\n` line breaks and contain editor citation artifacts such as `[cite: 54, 56, 60, 61]` | Split into paragraphs and stripped of artifacts. `results` is rendered as a "Results" block under the solution |
| 4 | `metrics` is always `[]`, `client_name`/`role_title`/`duration` are always `""`, and `case_study_url`/`started_at` are always `null` | Empty metrics and metadata facts are hidden (no "No data" placeholder and no fabricated numbers) |
| 5 | No `updated_at` or `published_at` | The mapper reads `updated_at` if present: `lastmod` = `updated_at ?? completed_at` and `dateModified` in `CreativeWork`. Currently falls back to `completed_at` only. The home page uses the build date |
| 6 | Pagination uses `total_pages`/`total_items` instead of `last_page`/`total`, defaulting to 9 per page | The mapper normalizes the pagination shape, and the full list is fetched across pages (`per_page=50`) |
| 7 | Experiences: `achievements` is a single `\n`-delimited string (with `highlights` duplicating it), and `end_date` is `null` for current roles | Normalized whether array or string: trimmed, bullet/numbering prefixes (`-`, `•`, `1.`, …) stripped, and blank lines dropped |
| 8 | `employment_type` includes `remote` (not strictly an employment type) | Displays `employment_type_label` from the API as-is |
| 9 | Testimonials: `name_job`/`company_name`/`description` instead of `role`/`company`/`quote`, and no `status` field (the listing returns approved items only) | The mapper also accepts fallback alias field names (`client_name`, `client_role`, `testimonial`) |
| 10 | Testimonials embedded in `GET /projects/{slug}` omit the `project` key (unlike the main list endpoint) | Normalized to `project: null` |
| 11 | `POST /testimonials`: expects `name`/`name_job`/`company_name`/`description` (string or `{ar, en}`) and `image`; `hp` is **prohibited** (its presence rejects the request) | The form submits `name[<locale>]`, …, `locale`, `image`, and `consent=1`. The honeypot field is `website` — if filled, the UI shows success without sending a request. `hp` is never sent |
| 12 | Testimonial constraints: name 2–80 chars, review 10–1000 chars, job title and company ≤ 100 chars (optional), rating optional (defaults to 5) | Client-side validation enforces the same bounds; rating is intentionally required in the UI |
| 13 | `project_id` accepts any project, including unpublished ones | The form dropdown lists published projects only |
| 14 | `POST /contact`: `type` enum (`general_contact`, `project_inquiry`, `job_offer`, `consultation`) does not match the project types in settings | `type` is derived from the user's selection (consultation → `consultation`, other → `general_contact`, all others → `project_inquiry`), and the chosen type label is sent in `service` |
| 15 | `422` validation errors use keys like `name.ar`, while `429` and `404` route errors return Laravel's default `{message}` shape | Validation keys are mapped to their inputs (`name.ar` → name field, `avatar` → image field), and `429` displays "try again shortly" (using `Retry-After`: 1 hour for testimonials) |
| 16 | `rating` outside 1–5 or `avatar` not an `http(s)` URL | Stars are hidden, and the generated two-letter monogram avatar is shown instead |

## 3. Backend Gaps (To Be Implemented on the Backend)

Ordered by priority:

1. **🚨 Production was unreachable from the dev machine at implementation time:** `eng-abdelrahman.dr-krok.com` (162.0.216.203) and `icodetech7.com` timed out on ports 443 and 80 while other sites worked. The build was therefore verified against the local backend (`localhost:8003`, running the same contract codebase). **Must verify that Vercel can reach production** (the first deploy will confirm immediately, as the build fails with a clear error if unreachable).
2. **Production is running an older revision of the repo with `APP_DEBUG=true`** (Contract §8 and §9 items 1–2): deploy the current branch and set `APP_DEBUG=false` before connecting Vercel, as the frontend is built against the current repo contract.
3. **Project SEO fields:** expose `meta_title`, `meta_description`, and `updated_at` (ISO) in `ProjectResource` (Contract §9 item 6). Currently title falls back to `title`, description to `short_description`, and `lastmod` to `completed_at`. The frontend is already ready for `updated_at` and will use it automatically.
3.1. **Project ordering:** the frontend no longer sorts projects client-side or requests `featured=1`; the home page takes the first 3 items from `GET /projects?per_page=3`. `ProjectController::index` should return featured projects first (`updated_at` ascending), followed by the remaining projects ordered newest-first. This is not yet implemented in the local backend (current ordering is `sort_order`, then `completed_at`). Once implemented, recapture `projects.index.*` in `docs/api-fixtures/` (including `updated_at`) and replace the synthetic fixture data in `projects.service.test.js`.
4. **Images:** gallery and cover assets are large original files (WhatsApp JPEGs) without dimensions or alt text, which hurts LCP on project detail pages. Required: `registerMediaConversions` (WebP 480/1280), a new `gallery_images: [{url, thumb, large, alt, width, height}]` key, and `cover_image_alt` (Contract §9 item 8).
5. **Image host differs from the API domain** (`icodetech7.com`): align `APP_URL`. Any build against a local API emits `localhost` URLs and is intentionally rejected by `verify-dist`.
6. **CORS for Vercel preview URLs** (`allowed_origins_patterns`): without this, forms and client refetches are blocked on preview deployments.
7. **Unified error envelope** for `404` route errors, `429`, and `500` (`{code, success: false, message}`).
8. **Testimonials inside a project response** omit `project`. Prefer matching the main listing shape.
9. **`project_id` in `POST /testimonials`** accepts unpublished projects: prefer an `exists` validation rule scoped to published projects.
10. **Architecture diagram fields** (`architecture{nodes, edges}` and `decisions[]`) are not present: the "Architecture" section on project pages is currently hidden. Optional — once added, it renders automatically.

### Data Notes (Fixable from the Admin Dashboard)
- Project #11 (Steel Tech) has slug `high-throughput-ecommerce-api`. Changing it will require a `308` redirect in `vercel.json`.
- Experience `id=6` (en): `"…successfully\nAch 2Helped…"` (stray `"Ach 2"` text).
- Stray `[cite: …]` editor artifacts in several project descriptions (the frontend strips them, but cleaning them at the source is preferred).
- No project currently has `is_featured` set, all testimonials lack avatars (`avatar: null`), and testimonial `id=5` references an archived project so it returns `project: null`.
- Testimonial `id=7` displays its Arabic name on the English page (translation fallback).
- Reordering records in the admin dashboard does not trigger the Deploy Hook; a manual rebuild is required afterward.

## 4. Build & Verification (What Was Run)

- `npm run lint`: passed with zero warnings.
- `npm run test`: 36 files and 202 tests passing — covering mapper tests against the real fixtures, experiences with 1, 2, 4, and 8 records plus long text, director rebuilds when data arrives, and `201`/`422`/`429`/network errors in both forms.
- `npm run build` against the local live API (`VITE_API_URL=http://localhost:8003/api/v1`):
  - Client build, SSR, and prerendering succeeded: 30 pages + `404` + `sitemap.xml` (30 URLs with `lastmod` from `completed_at`) + `llms.txt`, all populated from the API.
  - `verify-dist` failed for a single reason: `localhost:8003` image URLs in the generated pages, which is intentional (a safeguard against deploying a local build). All other SEO checks passed.
  - Building against production was not tested from this machine (§3 item 1).
- `npm run size`: initial JS is 168.6 KB gzip (172,628 bytes vs. 172,646 bytes before the change — zero increase).

## 5. Quick Review Checklist

1. In Vercel (Production): set `VITE_API_URL=https://eng-abdelrahman.dr-krok.com/api/v1` and `VITE_API_RESOURCES=projects,experiences,testimonials,faqs,contact`, then redeploy and check the build log — it should show `✓ prerendered 30 pages` and `✓ dist verified`.
2. Create a Deploy Hook in Vercel, add its URL to `VERCEL_DEPLOY_HOOK_URL` on the server, then edit an FAQ item and verify a new build is triggered.
3. Open `/` and `/en`: 14 projects, 5 experiences with `+` achievement lines, 3 testimonials (featured badge + project link), 13 FAQs, and no sample ("نموذجي") badges.
4. Open a project detail page: verify the gallery, challenges, and related projects, and confirm the page source includes `CreativeWork` JSON-LD without `noindex`.
5. Submit a real contact form: confirm the "تم استلام طلبك…" confirmation message and notification email. Send 6 requests within one minute: confirm "حاول بعد قليل" ("try again shortly") appears while preserving the entered text.
6. Submit a testimonial with an image: confirm the "شكراً لك! تم استلام رأيك…" message, verify it appears as unapproved in the admin dashboard, and confirm that approving it triggers a rebuild and publishes it on the site.
7. Run `npm run data:todo`: nothing blocks deployment, and the `ℹ Live API resources` line lists all five resources.

## 6. Post-Visual-Review Adjustments (Projects: Images, Titles, Gallery & Navigation)

- **Data source:** no new fixtures. `docs/api-fixtures/` here and in the backend repo are the same November 24 capture; `ProjectResource` does not yet return `updated_at`, and the API does not yet sort featured projects first (§3 item 3.1). The frontend targets the agreed contract and works with the current API.
- **Home page:** now makes a single `GET /projects?per_page=3` request (previously two requests: `featured=1` followed by a backfill query), cached under `['projects','home',lang]`.
- **Project detail page:** renders only fields returned by the API — links are hidden when `live_url`/`repo_url` are absent (the private/unavailable label "خاص" was removed), as are the summary, metadata facts, and problem/solution/results sections when empty.
- **Images:** `gallery` still returns full-size original URLs without dimensions. The unified frame displays them in full (`contain`) with no extra requests, though original file sizes remain an LCP issue until §3 item 4 is implemented. Thumbnails currently reuse the original files with `loading="lazy"`, so adding a backend `thumb` variant will significantly reduce payload size.
- **Verification:** `npm run build` against the live production API (reachable this time): 32 pages + `404` + `sitemap.xml` (32 URLs) + `llms.txt`, and `verify-dist` passed.
