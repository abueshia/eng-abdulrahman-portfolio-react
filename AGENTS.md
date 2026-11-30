# Agents & Engineering Architecture Guide (AGENTS.md)

This file is the mandatory reference for any developer or AI agent working on the personal portfolio project of **Eng. Abdulrahman Abu Eisha (م. عبدالرحمن أبو عيشة)** — Full-Stack Software Engineer (PHP 8.3 · Laravel · React · Clean Architecture/SOLID).

**Binding owner decisions:** The approved spelling of the name is **Abdulrahman Abu Eisha** only. The approved portrait image is `public/images/profile-cutout.png`. A single CV file for all languages lives under `public/cv/`. Personal profile data is real. Any missing value required before publishing is marked with `TODO_REAL_DATA`, and any temporary mock file for a resource not yet served by the API is marked in its header with `MOCK_UNTIL_API`. Projects, experiences, testimonials, FAQs, and the contact and review forms come from the real Laravel API (Phase 7), and the sole reference for their data shapes is `docs/api-fixtures/` and `API_CONTRACT.md`. See `TODO_REAL_DATA.md` and `npm run data:todo`. Search Engine Optimization (SEO) is a top priority (see `SEO.md`).

---

## 1) Visual Identity & Design System (Ember × Ion)

- **Visual philosophy:** Terminal culture, systems engineering, and clean architecture delivered in a cinematic, Awwwards-studio aesthetic (far removed from generic templates or cliché purple gradients).
- **Core concept — "The Visitor Is The Request" (mandatory):** The entire site is an HTTP request journey through a living system, and scrolling moves the request across stations: Gateway (Hero) → Observability (Stats) → Auth (About) → Services (Skills) → Queue (Experience) → Database (Projects) → Endpoints (Services) → Review (Testimonials) → Man (FAQ) → Request Builder (Contact) → Response 201 (inside Contact at the reply channels). The Footer is the "Build Signature": the build that served the response, not a station on the route.
  - **Inner station (`inner: true`):** The `response` station does not own a section; the Contact section renders its own `data-station="response" data-station-anchor="true"` element (on the reply channels, never on a sticky element because its position shifts during scroll).
  - **Observability as a "tap" station (`tap: true`):** Observability observes the request as it passes without routing it. It appears in the Route Trace as a hollow dashed marker and has a side hub in the mesh, but forwarding skips over it (`nextForwardStation`), so the Hero status line remains `forwarding → /auth`.
  - Stations are defined in `src/config/journey.js`, and their positions are measured from the DOM (`data-station-anchor`), so any hidden section drops off the route automatically.
  - Sections positioned between two stations are "in transit" and inherit the preceding station.
  - The Ember dot represents the request: it travels with the visitor through the Service Mesh and Route Trace, and turns into Ion at the response station.
  - Any new section must build its signature moment around its station's role in the journey.
- **Visitor time-of-day lighting:** The `--daylight` variable (from 0 at night to 1 at noon) shifts ambient lighting toward cool Ion at night and warm Ember during the day.
- **Color palette (Design Tokens in `src/styles/tokens.css`):**
  - **Dark Mode (default):** Deep cool near-black surfaces (`--bg-0: #07080b`, `--bg-1: #0c0e13`, `--surface: #12151c`) paired with an **Ember** primary accent (`--accent: #ff5a36`, representing backend and requests), an **Ion** secondary accent (`--secondary: #3ddcff`, representing frontend and responses), and a signal color (`--signal: #7cffb2`).
  - **Light Mode ("Paper & Ink"):** Warm paper (`--bg-0: #f4f1ea`, `--surface: #fbfaf6`) and dark ink (`--text: #14161b`) with deeper Ember (`#b52d0c`) and Ion (`#07678a`) shades to meet WCAG AA contrast, using ink shadows instead of glow.
    - All light-mode refinements live in dedicated tokens (`--bg-paper`, `--wash-*`, `--vignette-*`, `--shadow-sm/md/lg`, `--shadow-cta`, `--mesh-*`, `--field-ink`) whose dark-mode values reproduce the original dark scene verbatim, plus `src/styles/theme-light.css` (imported last, with every rule scoped under `[data-theme='light']`). Never modify a shared value for light mode without verifying dark mode is completely unchanged.
    - Service Mesh and AmbientField read their colors, opacities, and stroke widths from `--mesh-*`/`--field-ink` (and update immediately via `subscribeTheme`). In light mode: darker, heavier ink lines, ink halos instead of glow for packets, and a heavier SVG filter (`#hero-outline-ink`) for the Hero name outline. The Navbar uses no blur (performance rule).
  - **Theme management:** Driven by `data-theme="dark|light"` on `<html>`, with a pre-paint script in `index.html` to prevent FOUC. Priority order: explicit user choice in `localStorage` (`portfolio.theme`) → `dark` mode (`prefers-color-scheme` is intentionally not consulted). Switching is atomic via `src/lib/theme.js` (disabling transitions for one frame and notifying canvas layers in the same tick).
  - **Language:** The URL is the source of truth; `/` is always Arabic unless the visitor explicitly chooses English (`portfolio.lang` is written only when toggling language, never merely upon visiting `/en`).
- **Typography (self-hosted via `@fontsource` with `unicode-range`):**
  - Display headings: `Bricolage Grotesque Variable` (EN) / `Alexandria Variable` (AR).
  - Body text: `Geist Variable` (EN) / `IBM Plex Sans Arabic` (AR).
  - Code & Terminal (Mono): `JetBrains Mono Variable`.
  - Quotes (Serif): `Instrument Serif Italic` (EN) / `Alexandria Variable` (AR).

---

## 2) Languages & Directionality (i18n & RTL/LTR)

- **Arabic (`ar`, `dir="rtl"`) is the default language** and runs at the root path (`/`, `/projects/:slug`).
- **English (`en`, `dir="ltr"`)** runs under the `/en` prefix (`/en`, `/en/projects/:slug`). Having a distinct URL per language is required for valid `hreflang` tags and SEO.
- **No hardcoded UI text:** Hardcoding any static UI string inside components is forbidden; all UI copy comes from `src/i18n/locales/{ar,en}.json`, while dynamic content comes from the data layer.
- **Logical Properties:** Use Tailwind logical classes (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`) instead of `left`/`right` so layouts work automatically in both directions.
- **Arabic typography rules:** Under Arabic (`:root[lang='ar']`), negative or wide `letter-spacing` is disabled so connected Arabic characters never break apart, and character splitting (`character split`) must never be used on Arabic text (Arabic splitting is word-level only).

---

## 3) Architecture & Folder Structure

```text
src/
  entry-server.jsx  Prerender entry point (runs in Node at build time only; never shipped to the browser)
  app/            App.jsx · router.jsx (routes + createAppRouter) · query-client.js · prerender-state.js · RouteError.jsx · providers/{AppProviders.jsx, motion-features.js}
  assets/         Generated assets imported by the app (portrait/: AVIF/WebP images + portrait.json · textures/grain.png)
  components/
    ui/           Reusable atomic UI components (Button, LocalizedLink, Logo, Magnetic, SectionHeading, Seo, ErrorState, LineIcon, MediaFrame...)
    layout/       Application shell and global layers (RootLayout, Navbar, MobileMenu, Footer, PageTransition, ScrollManager, SmoothScroll, Section, SectionFx, ThemeToggle, LocaleSwitch, SoundToggle, BackgroundLayer, AmbientField, RouteTrace, GlobalFx)
  features/       One folder per feature containing components/, hooks/, lib/, and fx/ (lazy GSAP director modules)
    stats/        StatsSection (Observability dashboard) + lib/metrics (odometer & truthful sparkline) + fx/StatsDirector
    about/        AboutSection (AUTH gate, README, and code card) + lib/profile-code (data-driven PHP class) + fx/AboutDirector
    skills/       SkillsSection (tabs + constellation) + lib/constellation + fx/SkillsDirector
    experience/   ExperienceSection (git log --graph) + lib/git-log + fx/ExperienceDirector
    projects/     ProjectsSection (Case Files) + QueryConsole + CaseFile + CaseStudy + ArchitectureDiagram + Gallery (main image + thumbnail strip + lightbox) · hooks/{useProjects (all pages from API, plus `useHomeProjects` for top 3), useCaseNavigation (View Transitions with timeout and fallback to standard navigation), useFlip} · lib/{filters, architecture} · fx/{ProjectsDirector, CaseStudyDirector}
    services/     ServicesSection (API Contracts, route:list) + lib/contract + fx/ServicesDirector
    testimonials/ TestimonialsSection (Code Review) + CarouselEngine (lazy embla) + ReviewModal ("اكتب مراجعتك" / "Write a review" form, lazy chunk) + Avatar + Stars · lib/{review-schema, avatar, avatar-image (canvas), review-relay} + fx/TestimonialsDirector
    faq/          FaqSection (man faq, `<details name>`) + fx/FaqDirector
    contact/      ContactSection (HTTP Request Builder: react-hook-form + zod) + lib/{schema, relay (WhatsApp/email fallback when no API exists in production)} + fx/ContactDirector
    intro/        BootSequence + boot-store (Intro phases and real readiness tasks)
    hero/         Hero & subcomponents + fx/HeroDirector + lib/{mesh/graph, mesh/renderer, terminal, telemetry, portrait}
    journey/      journey-store (tracks request position along the station path)
  lib/            Headless infrastructure: create-store · idle · events · device (useDeviceTier) · gsap (lazy only) · use-director (for director modules only) · hydrate-on-demand (whenNeeded) · theme · sound/{sfx, engine}
  pages/          App pages code-split with React.lazy (HomePage, ProjectsPage, ProjectDetailsPage, NotFoundPage)
  hooks/          Shared hooks (useTheme, useLocale, useApiQuery, useSettings, useMediaQuery, useReducedMotion, usePointerFine, useInView, useScrollState, useSmoothScroll, useHydrated/useIdleReady, useMagnetic, usePointerParallax)
  context/        React contexts (ThemeContext, LocaleContext, lenis-context, head-context)
  services/api/   client.js (unwrap/unwrapMapped/requestConfig without axios) · axios-client.js (lazy, selects real API or mock per resource) · http.js (lazy interface + build-time GET request cache only) · endpoints.js · errors.js · rate-limit.js (Retry-After, lazy) + resource services (*.service.js) + mappers/ (maps API responses to stable internal shapes, lazy chunk) + mock adapter (mock/adapter.js, handlers.js, response.js)
  data/mock/      Static bilingual data ({ ar, en }) solely for resources not yet served by the API (settings, services, stats, technologies, credentials)
  i18n/           i18next setup (loadLocale/changeLocale: each language's copy is a separate chunk) and translation files locales/{ar,en}.json · work.js + locales/work.{ar,en}.json (Projects/CaseStudy/Services copy) · sections.js + locales/sections.{ar,en}.json (Testimonials/FAQ/Contact/Footer copy), all shipped inside lazy chunks
  styles/         tokens.css · globals.css · fx.css (global layers) · hero.css · sections.css (Phase 3 sections) · work.css (Projects, Case Study & Services) · content.css (Testimonials, FAQ, Contact & Footer) · theme-light.css (light-mode refinements only) · fonts.js · index.css
  utils/          cn.js (clsx only) · storage.js · motion.js · head.js (<head> management) · structured-data.js (JSON-LD) · llms.js (/llms.txt)
  config/         env.js (site configuration) · api.js (API URL, live resources, and relay config; kept out of initial bundle) · routes.js · navigation.js · journey.js (journey stations)
  test/           setup.js · renderWithProviders.jsx · api-fixtures.js (serves recorded real API responses for tests)
docs/api-fixtures/ Real responses captured from the Laravel API: sole reference for payload shapes and basis of mapping tests
scripts/          prerender.js (static pages + sitemap + robots + llms.txt + resource hints) · verify-dist.js (post-build verification) · images.js (sharp) · bundle-report.js · real-data-report.js
```

---

## 4) Data Layer & Laravel API Contract (Strict Rule)

1. **Strict separation:** Components are purely presentational; they never import from `src/data/mock` or call `axios` directly. Data fetching goes through hooks (`useApiQuery` / feature hooks) that call `src/services/api/*.service.js`.
2. **Per-resource Mock vs. Real API switching in the HTTP transport layer:**
   - `VITE_API_RESOURCES` (default: `projects,experiences,testimonials,faqs,contact`) declares the live resources. Any request whose first path segment matches a live resource goes to `VITE_API_URL`, while all others route to `mockAdapter` (lazy chunk) within the same build.
   - API configuration lives in `src/config/api.js` rather than `env.js`, because only lazy code needs it. Read every environment variable individually by name (`import.meta.env.VITE_X`) and never read `import.meta.env` as an object, so Vite does not inline all env vars into the initial bundle.
   - **Mandatory mapping layer:** Every service for a live resource pipes its response through a mapper in `services/api/mappers/` (a single lazy chunk) that returns a stable internal shape. Components must never know API field names; any API schema change is handled in the mapper and its test (`mappers.test.js` against real fixtures).
   - Live resources have no mock data files: tests run with `VITE_API_RESOURCES=''` and serve the real fixtures via `registerMockRoutes` (`src/test/api-fixtures.js`), keeping tests completely offline.
3. **Unified Laravel Response Envelope:**
   All endpoints return the envelope:
   ```json
   {
     "code": 200,
     "success": true,
     "message": "OK",
     "data": {},
     "pagination": { "current_page": 1, "per_page": 9, "total_items": 14, "total_pages": 2 }
   }
   ```
   `unwrap()` unpacks this envelope and normalizes any error (including `422`, `404`, and `429`) into a unified `ApiError` object (`isValidation`, `isNotFound`, `isRateLimited`, `isNetwork`). The mapper converts API pagination into `{ current_page, per_page, total, last_page }`. 404-route, 429, and 500 errors arrive in Laravel's default `{ message }` shape without `code`.
4. **Locale in requests:** Every request sends `?lang=ar|en` and the `Accept-Language` header, and TanStack Query cache keys always include the active locale.
5. **Real content from the API:** `is_sample` logic and `"نموذجي"` ("Sample") badges were removed. Every project returned by the API is real work: its page is `index, follow`, included in the sitemap (`lastmod` = `completed_at`), and outputs `CreativeWork` JSON-LD. Metrics are displayed strictly as returned by the API (currently `[]`), with no fabricated numbers. `npm run data:todo` fails if a visible section has neither a live resource nor mock data, or if a form does not reach anyone.
   - **Build fails on API failure:** Any failed request during prerendering (network error, 5xx, 429, invalid envelope) aborts the build with a message naming the failed request. Generating empty pages or silently falling back to mocks is forbidden. A 404 for a nonexistent slug is the only expected failure.
   - Identical GET requests during build time are deduplicated and sent only once (rate limit is 120 reads/minute per IP, and Vercel builds run from a single IP).
6. **The two forms (`POST /contact` and `POST /testimonials`):** Strictly follow the contract fields (`API_CONTRACT.md` §5 and §7). Reviews submit as `multipart/form-data` with text fields keyed under the page locale (`name[ar]`, `description[ar]`, …) alongside `rating`, `project_id`, `image`, `consent`, and `locale`. The honeypot field is `website`: if filled, show success and send nothing; `hp` is never sent (the API rejects it). On `201`, display the mandatory confirmation message; map `422` errors onto their fields (`name.ar` maps to the name field); show `"حاول بعد قليل"` ("Try again shortly") on `429`; offer Retry on network or server errors; and never discard what the visitor typed. The list (`GET /testimonials`) shows approved reviews only, and newly submitted reviews must never appear immediately. The WhatsApp relay activates only when the resource is not live.
7. **Section visibility toggling:** Every homepage section relies on `<Section id="...">`, which reads `settings.sections_visibility[id]`. Hidden sections are also omitted from navigation (`useNavItems`), `FAQPage` JSON-LD, and `llms.txt`.

---

## 5) Prerendering (SSG) & SEO (Strict Rule)

Full details live in `SEO.md`; the following rules are binding in code:

1. **`npm run build` generates static pages:** client build → server build of `src/entry-server.jsx` → `scripts/prerender.js` writes `dist/<path>/index.html` for every route and locale, plus `404.html`, `sitemap.xml`, and `robots.txt`. `npm run build:spa` builds the client bundle only.
2. **Everything rendered in a page must run in Node:** Using `window`/`document`/`localStorage` during render is forbidden. Those APIs belong inside `useEffect`, event handlers, or functions guarded by `typeof window`. Media queries must go through `useMediaQuery` (which provides a server snapshot).
3. **Pages need no SSR-specific code:** Any query made via `useApiQuery` is automatically fetched during prerendering, serialized into the HTML (`window.__PRERENDER__`), and hydrated on the client with identical data.
4. **One `<Seo>` per page:** It is the sole source of `<title>`, description, canonical, `hreflang`, Open Graph, and JSON-LD (via the `jsonLd` prop). Tags are constructed by pure functions in `src/utils/head.js`. Do not use `react-helmet-async`, and never write `<head>` tags manually.
5. **Theme state:** The attribute on `<html data-theme>` is the source of truth and is read via `useSyncExternalStore` (server snapshot is `dark`). Overwriting `data-theme` during hydration is forbidden.
6. **Verification:** `src/entry-server.test.jsx` verifies prerender output, and `src/app/hydration.test.jsx` fails on any hydration mismatch. No feature is considered complete until `npm run build` succeeds.
7. **Page status (`status`):** The prerenderer takes the HTTP status from `<Seo status>` (only the 404 page passes `status={404}`), not from `noindex`. Therefore, a `noindex` sample page remains a true 200 page.
8. **HTML content from the API:** The blog was removed. If it returns—or if any HTML field is introduced from the API—it must be sanitized inside the query itself during prerendering (DOMPurify with an allowlist) before rendering. Rendering raw HTML is forbidden.
9. **Deployment:** Content is baked at build time, so any publish action from Laravel must trigger the Vercel Deploy Hook to rebuild.
10. **The Intro and client-only layers never enter prerendered HTML:** They mount only after hydration (`useHydrated` / `useIdleReady`).
    - The name, title, Hero copy, and portrait are all present in the HTML, verified by `entry-server.test.jsx`.
    - The LCP element is the name text: it paints on first paint beneath the Intro curtain and is never hidden with `opacity` beforehand.
    - Any browser-dependent value (local clock, time locale, performance metrics) fills in after mount inside pre-reserved space so neither hydration mismatch nor layout shift occurs.
11. **Resource hints:** `scripts/prerender.js` reads the Vite manifest and injects:
    - `modulepreload` for the page chunk and the page's active-locale copy chunk, avoiding a request waterfall before hydration.
    - `preload` for the page locale's display font (the name font).

    It then deletes the manifest from `dist/`, writes `llms.txt`, and `scripts/verify-dist.js` validates all build artifacts.

---

## 6) Motion Philosophy (Mandatory Across All Phases)

1. **Every motion has intent and weight:** No generic fade-ins and no linear motion.
   - Every animation uses the shared easing vocabulary:
     - `ember`: heavy arrival with a long settle.
     - `shutter`: brief hold followed by a decisive opening.
     - `snap`: crisp, immediate response.
     - `drift`: slow ambient motion.
     - `weight`: heavy body that slightly overshoots before settling.
   - Sources: `src/utils/motion.js` for motion, `src/lib/gsap.js` for GSAP, and `tokens.css` for CSS. Inventing ad-hoc easings outside these is forbidden.
2. **Every section has a signature moment** felt while scrolling and tied to its station's role in the journey.
   - The Hero's moment is "The Gateway Accepts the Request": pinned with scrub.
   - The name splits and its characters spread apart while the portrait recedes and its rings open.
   - The dispatch line `GET / → 200 OK · forwarding → /auth` scrambles into view, and the mesh camera begins tracking the request.
3. **Scroll is the cinematographer:** Pinning, scrubbing, horizontal sections, `clip-path` reveals, and background lighting transitions between stations.
4. **No enter-and-die animations:** Every animation stays alive—bound to scroll, pointer, or state. Examples:
   - Character scramble on hover.
   - Marquee skew driven by scroll velocity.
   - X-ray lens on the portrait.

   The sole exception is the Intro handoff into the Hero name animation.
5. **Contrast:** Quiet moments followed by a bold beat; never animate everything at once.
6. **Living details:** Magnetic pulls, pointer-following light, tilt capped at 6°, film grain, and `--d` depth-layered parallax.
7. **Motion ownership:** Never animate the same property on the same element with two systems.
   - **GSAP:** Scroll-driven motion (ScrollTrigger) and choreographed sequences (timelines, SplitText, ScrambleText).
     - Imported only inside lazy "director" modules (`features/*/fx/*Director.jsx`) via `@/lib/gsap`.
     - Never enters the initial bundle.
   - **motion:** React state transitions (mount/unmount, open/close, filters, page transitions). Features load asynchronously via `LazyMotion`.
   - **CSS:** Hover/focus states and ambient loops (grain, orbital rings, marquee).
   - **Direct rAF:** Pointer tracking and canvas loops. Write CSS custom properties or draw on canvas with zero React re-renders.
   - When two systems must act on the same visual element, introduce wrapper layers: outer for one system, inner for the other. Example (portrait):
     - `.portrait` for scroll.
     - `.portrait__settle` for entrance.
     - `.portrait__tilt` and `.portrait__layer` for CSS.
8. **Performance is part of design:**
   - Animate `transform`, `opacity`, and `clip-path` only.
   - Heavy layers load after first paint (`useIdleReady`) and pause when the tab is hidden.
   - Governed by `useDeviceTier()` (`high`/`mid`/`low`) and an FPS guard that degrades quality automatically before falling back to a static frame.
9. **Reduced motion (`prefers-reduced-motion`):** A complete, calm experience with all content intact:
   - No directors, no scrub, and no pin.
   - The mesh renders a single static frame.
   - The Intro fades out in 400ms.
   - No Lenis, and `<MotionConfig reducedMotion="user">`.
10. **Touch devices:** Any mouse-dependent interaction (Magnetic, Tilt, hover scramble) is gated behind `usePointerFine()` or `@custom-variant pointer-fine`, and replaced on touch with subtle autonomous drift and scroll-linked parallax.

---

## 7) Hero Architecture & Global Layers

- **`features/intro/`:**
  - `BootSequence.jsx`: WAAPI-only portal, plays once per session and on the homepage only.
  - `boot-store.js`: Phases `off → pending → running → revealing → done`, driven by real readiness tasks (fonts, portrait decoding, settings data, director & mesh chunks), clamped to a minimum of 2.5s and a maximum of 4s.
  - The pre-paint script sets `data-boot="play"` so a CSS cover holds until React takes over.
  - Exit: lines collapse into an Ember beam, followed by a camera-shutter `clip-path` split, handing off seamlessly to the Hero name animation in the same instant.
- **`features/hero/components/`** (all prerendered except lazy FX layers):
  - `Hero`: Main composition.
  - `HeroName`: The `<h1>` and depth layers. Line 1 sits at `z1` behind the portrait, the portrait at `z2`, and Line 2 at `z3` in front with an SVG stroke outline (`#hero-outline`). Never animate the `<h1>` itself or change its opacity.
  - `HeroStatus`, `HeroRole`, and `HeroCtas`.
  - `Portrait`: Monolith Portal.
  - `HeroTerminal`: Real interactive shell with data-driven commands, including the hidden `php artisan down` command.
  - `HeroMarquee`: Service registry and real telemetry from the visitor's own session.
  - `HeroFx`: Lazy loader.
  - `ServiceMesh` and `OutageOverlay`.
- **`features/hero/fx/HeroDirector.jsx`:** All Hero GSAP choreography, and the sole module that splits the name (characters for English, words for Arabic).
- **`features/hero/lib/`:**
  - `mesh/graph.js`: Deterministic graph containing a hub for every station.
  - `mesh/renderer.js`: Canvas2D renderer with `high`/`mid`/`mobile` quality profiles and an FPS guard.
  - `terminal.js`: Pure command interpreter.
  - `telemetry.js` and `portrait.js`.
- **Composition geometry:** Name size and portrait position share the same reference (`cqw` of `.hero__grid`), keeping the head aligned with the end of Line 1 across viewports.
  - Controlled by `--line-ratio` and `--head-at` in `hero.css`.
  - Any change to the display font or name requires re-measuring `--line-ratio`.
  - In Arabic, Line 1 terminates at the edge of the head rather than its center (`--name-clear: 0.09` of portrait height) so the portrait never overlaps the final Arabic letter ن (*noon*) on tall screens where the `--name-cap` height ceiling does not engage.
- **Image pipeline (`npm run images`, sharp):**
  - Detects actual alpha transparency, trims margins, and locates the head position.
  - Generates AVIF/WebP variants and writes `src/assets/portrait/portrait.json`.
  - Runs automatically via a Vite plugin in `dev`, `build`, and whenever the file changes—so replacing `public/images/profile-cutout.png` is all that is needed.
  - Modes: `cutout` (head breaks out of the frame), `photo` (cropped with gradient fade inside the frame), and `missing` (monogram fallback).
- **Global layers (`components/layout/`):**
  - `BackgroundLayer`: Station lighting, plus `AmbientField` (WebGL) on `high` tier only.
  - `RouteTrace`: Replaces `ScrollProgress`.
  - Cursor is the native browser cursor (the custom cursor was removed because it distracted visitors).
  - `PageTransition`: Ember curtain with `GET /path`.
  - `SoundToggle`: Optional audio, off by default, synthesized with Web Audio (zero audio files).
  - `GlobalFx`: Lazy loader.
- **No CSS inside lazy chunks:** All stylesheets live in `src/styles/` (`fx.css`, `hero.css`, `sections.css`, `work.css`, `content.css`) so prerendered pages arrive fully styled.
- **`VITE_FX=off`** disables all client-side FX layers and is used in tests. Content must never depend on it.

---

## 7.1) Section Architecture & Motion Layers (Mandatory for Every New Section)

- **Sections are lazy chunks:** Every real homepage section is loaded with `React.lazy` inside `<Suspense fallback={null}>`.
  - The prerenderer awaits it, so its full markup is in the HTML.
  - The client hydrates it when its chunk arrives without inflating the initial JS bundle.
- **On-demand hydration (mandatory):** Each section chunk is wrapped with `whenNeeded('#id')` (`src/lib/hydrate-on-demand.js`), so it neither downloads nor hydrates until one viewport before appearing or upon first interaction (pointer/touch/key). Until then, the server HTML stays visible as-is. On the server and during fresh client renders it resolves immediately. The same rule applies to the Footer.
- **`content-visibility` on mobile:** `.section-y` below `64rem` gets `content-visibility: auto` with `contain-intrinsic-size: auto`. Decorative elements must not rely on overflowing their section bounds on mobile (paint containment clips them).
- **`cn()` is `clsx` only (no `tailwind-merge`):** Components never accept a `className` that conflicts with their internal classes. Variants must be explicit props (`size`, `desktopOnly`) or mutually exclusive branches (`current ? 'text-ink' : 'text-ink-muted'`).
- **Base locale strings are lazy:** `ar.json` and `en.json` are separate chunks. The browser awaits the page's active locale before hydration (the HTML includes a `modulepreload` for it), and the secondary locale loads during idle time. Always call `changeLocale` instead of `i18n.changeLanguage` directly for any locale that may not be loaded yet.
- **Motion lives in a lazy director loaded on proximity only:** `<SectionFx target="id">` loads it after hydration and idle time once the section nears the viewport, and never loads it when reduced motion is enabled.
- **`useDirector` (`src/lib/use-director.js`) is mandatory for every director:**
  - Awaits fonts and creates everything synchronously inside a single `gsap.context`.
  - Cleanup reverts everything, plus anything registered via `onCleanup`: rAF loops, event listeners, and any `dataset` mutation or tween spawned from scroll callbacks outside the context.
  - This captures the Hero lesson learned with StrictMode and locale switching.
- **Refresh ordering:** Every ScrollTrigger in a section uses `sectionTrigger(order)` so higher sections are calculated first.
- **No `pin` in sections:** Long scroll scenes are built with CSS `position: sticky` inside a tall wrapper activated by `[data-fx='on']` (set by the director) and scrubbed via ScrollTrigger.
- **Every element's default state is its final readable state.** The director only adds "before" states. Without JS or with reduced motion, all content renders cleanly.
- **Lazy feature translations:** Copy for large new sections belongs in a separate bundle registered when the chunk imports (e.g., `src/i18n/work.js`), not in the base `ar.json`/`en.json` files loaded on initial entry.
- **Icons in lazy chunks:** `react-icons/lu` is a single module already in the initial bundle (used by Navbar), so importing any new icon from it enlarges initial JS. New icons in lazy features must use `LineIcon`.
- **Carousels and heavy interaction libraries:** Prerendered markup must work standalone (e.g., a swipeable `scroll-snap` row without JS); the library (`embla`) loads as a lazy chunk near the viewport, attaches to the same DOM nodes without re-rendering, and destroys cleanly on unmount. Autoplay pauses on hover/focus and offscreen, and stays off under reduced motion.
- **Accordion:** Native `<details>` (works without JS, announces state to screen readers, opens on browser Find-in-Page). "Single open item" is handled via the `name` attribute with a `toggle` fallback handler, and height animates with CSS (`::details-content` and `interpolate-size`) where supported.
- **Lazy Footer:** Separate chunk inside `<Suspense>` in `RootLayout`, fully prerendered. Any value depending on "now" (local clock) is read via `useSyncExternalStore` with a `null` server snapshot.
- **FLIP:** Never load `domMax` from motion (it re-splits the motion core out of the entry and bloats initial JS). Item enter/exit uses `AnimatePresence` (motion), and sibling repositioning uses `useFlip` (WAAPI on `transform`).
- **On mobile:** Any grid containing `max-content` children (code blocks, scrollable tab bars) must use `minmax(0, 1fr)` so it never blows out page width.

---

## 8) Accessibility & Quality Rules

- **Accessibility:**
  - Skip link works, and focus rings are always visible.
  - Canvases, decorative Terminal output, and marquees are all `aria-hidden`.
  - The Terminal input is properly labeled, and its responses are announced via `aria-live`.
  - No essential information is conveyed by motion alone.
  - While the Intro runs, the underlying page is `inert`, and the Intro can be skipped via a visible button or the `Esc` key.
- **Quality & Documentation:**
  - All comments, JSDoc, and project Markdown documentation files (`AGENTS.md`, `API_CONTRACT.md`, `INTEGRATION_REPORT.md`, `README.md`, etc.) are written **in English only**.
  - Never place secret keys in code or in `AGENTS.md`; only public variables are documented in `.env.example`.
  - Before closing any phase, all three commands must pass with zero errors or warnings:
    - `npm run lint`
    - `npm run test`
    - `npm run build`

---

## 9) Changelog

### Update — Unified Media Frame, Typography Scale, Gallery & Open-Project Button (Post Visual Review)
- **`MediaFrame` (`components/ui/MediaFrame.jsx`):** Single unified frame for all project imagery (homepage cards, `/projects`, details page cover, related projects, next project, and the main gallery image).
  - Aspect ratio and radius come from `--media-ratio: 16 / 10` and `--media-radius` in `tokens.css`, with explicit `width`/`height` on `<img>` to prevent layout shift.
  - Image is always shown in full (`object-fit: contain`). Letterboxed space is filled by the same image blurred (`blur`) behind it using the same URL (no extra request), marked `aria-hidden` with `alt=""`.
  - `lazy` + `decoding="async"` by default. `priority` only for the primary image: details page cover and the first card on `/projects`. All homepage cards stay lazy.
  - Missing image (`null`): CSS-drawn placeholder (window frame and skeleton lines), never an empty box.
  - Never apply `scale` to the image itself in any director: parallax runs only on the blurred backdrop (`[data-media-backdrop]`), and the details cover recedes as a complete `figure`.
- **Ordering is the API's responsibility:** The frontend never re-sorts projects anywhere (homepage, `/projects`, filters, related projects, next project).
  - Homepage: `projectsService.home()` (`useHomeProjects`, key `['projects','home',lang]`) = a single `GET /projects?per_page=3` request rendering the first 3 in API order (featured first, backfilled with latest by the API). Removed the `featured=1` request and frontend backfill.
  - The mapper adds `updated_at` (date only) when provided by the API, and `is_featured` as a flag only. Sitemap `lastmod` = `updated_at ?? completed_at`, and `CreativeWork.dateModified` is populated when present.
  - ⚠️ The current API contract and fixtures (Nov 24) do not yet include `updated_at` or "featured first" sorting. Tests construct a "featured first" order from the real fixture itself and should be updated once the new fixture is captured.
- **Broken "افتح ملف الحالة" ("Open case file") button:** It was a `<span aria-hidden>` outside any link. Replaced with a real `LocalizedLink` (visible, focusable, `aria-describedby` pointing to the project title).
  - `useCaseNavigation`: Prefetch has a 600ms timeout (never blocks clicks); if `startViewTransition` throws, falls back to normal router navigation; prevents double-clicks.
  - The View Transition now targets the frame (`data-vt-cover` on `.media`) instead of `<img>`, so it also works with placeholders.
  - `CaseNavigation.test.jsx`: Covers mouse click, Enter key, card image, and title on both homepage and `/projects`, in Arabic and English, with succeeding and failing View Transitions.
- **Typography scale (`tokens.css`):** `--fs-title-page`, `--fs-title-section` (capped at `3.25rem`), `--fs-title-card`, and `--fs-title-sub`, paired with `--fw-title` (`600`), `--lh-title` (`1.12`, `1.35` in Arabic), and `--ls-title` (`0` in Arabic).
  - Tailwind's `text-display-md`/`lg` map to `--fs-title-section` (`SectionHeading` and 404 page).
  - Card titles use `line-clamp` (3 lines, 4 on mobile). Details page title renders in full without clamping.
  - **Rule:** Every new heading (except the Hero name) must use `--fs-title-*`, and no new heading `clamp()` may exceed `3.25rem`. Decorative numerals (card index, stat counters, 201 stamp, Intro counter) are not headings and remain unchanged.
- **Project details page:** Two-column header on desktop (copy + facts, and cover in `MediaFrame` capped at `60rem`), single column on mobile. Any section lacking data is omitted individually: summary, facts, problem/solution/results each independently, links (removed the `"خاص"` / "Private" notice), and metrics.
- **Gallery (`Gallery`):** Product-page style.
  - Main image in `MediaFrame`, followed by a horizontally scrollable square thumbnail strip (`6.5rem`, `4.75rem` on mobile) that tracks the active image (scrolling the strip only, never the page).
  - Previous/next arrows and a `3 / 20` counter (`aria-live`). Strip is a `list` of buttons, active item uses `aria-current` with an Ember border, single tab stop (roving tabindex) with reading-direction-aware arrow keys and Home/End.
  - Single image: no thumbnail strip. Zero images: no gallery section.
  - Clicking the main image opens a lightbox: native `<dialog>` (`showModal`), `Esc` closes and restores focus, arrows reverse in RTL, Home/End, touch swipe, and 2× zoom (`aria-pressed` button, double-click, and `+`/`-`) that follows the pointer. Zero new dependencies.
- **Arabic copy refinements (Arabic only):** `"عرض تفاصيل المشروع"`, `"المشروع التالي"`, `"مشاريع ذات صلة"`, `"تصفية المشاريع"`, and `"اسحب للتنقل بين المشاريع"`. English copy unchanged.
- **Performance (same before/after measurement method, client build):** Initial JS `153.3 → 153.2 KB`, homepage JS `165.7 → 165.6 KB` (zero increase; `MediaFrame` and Gallery live in lazy chunks). Post-prerender (`npm run size`): `169.1 KB`. Initial CSS `38.6 → 39.5 KB` (frame, gallery, and lightbox styles, since CSS inside lazy chunks is forbidden).

### Update — 3 Projects on Home & `/projects` Page
- **Homepage (later superseded by `projectsService.home()`; see newer update above):** Projects section displayed 3 items via `projectsService.featured()` (`useFeaturedProjects`, key `['projects','featured',lang]`): `GET /projects?featured=1&per_page=3`, backfilling from `GET /projects?per_page=3` without duplicates if fewer than 3 were returned. Second request fired only when needed. UI never read `is_featured`. Section omitted `QueryConsole`, hid itself if zero projects returned, and placed a `"عرض كل المشاريع"` ("View all projects") button below linking to `/projects`.
- **`/projects` and `/en/projects`:** `ProjectsPage` (lazy chunk) renders all projects with filters (`ProjectsSection variant="index"`, `<h1>` heading), prerendered and included in the sitemap, with `CollectionPage` + `BreadcrumbList` JSON-LD. The `"الأعمال"` ("Work") link in the case-study breadcrumb and its JSON-LD now points to it (`paths.allProjects()`).
- **Prerendering:** Homepage fetches only the short list, not all projects. Initial JS remained `169.2 KB` with zero increase.

### Phase 7 (Part 1) — Integrating the Frontend with the Real Laravel API
- **Scope:** Projects (list and details), Experiences, Testimonials (GET and POST), FAQs, and Contact (POST). Everything else (settings, services, stats, About, skills) remained static.
- **Configuration:** Per-resource `VITE_API_RESOURCES` and `VITE_API_URL` (defaults to production). Transport selects API or mock per request within the same build. Config isolated in `src/config/api.js`.
- **Mapping:** `services/api/mappers/` per resource with unit tests against real fixtures. Normalizes achievements (newline-delimited text or array, trimming, stripping list markers), paragraphs (`\r\n`), stripping `[cite: …]`, image URLs, ratings, and pagination.
- **Prerendering:** Projects and all slugs come from the API at build time; sitemap includes every real project in both languages (`lastmod` = `completed_at`), `CreativeWork` for each project, and `FAQPage` from `GET /faqs`. Build fails with a clear error message if the API fails.
- **Cleanup:** Removed mock data for projects, experiences, testimonials, and FAQs, plus `SampleBadge`, SVG sample screens, and the `npm run visuals` command.
- **Sections:** Experiences display employment-type labels from the API, the director rebuilds ScrollTrigger when rows change (`graphKey`), and the layout is tested with 1, 2, 4, and 8 records plus long copy. Testimonials display star ratings, avatars (or two-letter monograms), linked project (linking to its page), and a `"مراجعة مميزة"` ("Featured review") badge. The review form follows contract fields including project selection.
- **Post-submit messages:** `"تم استلام طلبك وسيتم الرد عليك في أقرب وقت."` and `"شكراً لك! تم استلام رأيك وسيظهر في الموقع بعد المراجعة."` with field-level `422` errors, `429` handling, and network-error Retry.
- **Performance:** Initial JS `172,646 → 172,628` bytes gzip (`168.6 KB`, zero increase): mappers, pagination loop, and `Retry-After` parsing are lazy, the build-time request cache is tree-shaken from the browser bundle, and API config lives outside `env.js`.
- **Rule:** Never read `import.meta.env` as an object. Components must never depend on API field names. Any new live resource requires a mapper and a test against a real fixture.
- Full details, discrepancies, and backend gaps are documented in `INTEGRATION_REPORT.md`.

### Performance — Scroll Stuttering & CPU Load
- **Symptom:** Stuttering during scrolling and when jumping to sections from the Navbar, with cooling fans spinning up.
- **Root causes:**
  - Service Mesh (a fixed full-page canvas) was running at 60fps continuously behind every section.
  - WebGL layer (`AmbientField`) was running on top of it at 30fps.
  - `backdrop-filter: blur` on the Navbar sat over a canvas updating every frame, forcing blur recomputation every frame.
  - Long Lenis jumps traversed every intermediate section, loading every director and chunk along the way mid-scroll.
  - The first `pointerdown` event triggered hydration of all sections simultaneously.
- **Fixes:**
  - `src/lib/scroll-activity.js`: Shared "page is scrolling now" signal.
  - Service Mesh runs at full frame rate only while the Hero is visible. Beyond the Hero it runs at 30fps only while scrolling, then freezes on the last frame after 900ms (`renderer.setFps`, and the FPS guard resets its window on every `start`).
  - `AmbientField`: Runs at 20fps and 40% resolution, freezing its frame while scrolling.
  - Navbar: Semi-opaque `.nav-surface` with no blur.
  - `useSmoothScroll`: Targets farther than 1.5 viewports jump instantly to 0.75 viewports before the target, then glide in smoothly.
  - `whenNeeded`: Interaction-triggered hydration now cascades section by section during idle time, nearest first.
  - Projects: Record fields animate via `transform`/`opacity` instead of `clip-path`.
- **Biggest culprit (bug, measured via trace):** An infinite loop. `HeroDirector` emitted `EVENTS.layout` on every ScrollTrigger `refresh`, and `ProjectsDirector` responded to `EVENTS.layout` by calling `ScrollTrigger.refresh()`, causing a full-page refresh every frame forever (2.2s out of every 3s even while idle). Fix: dedicated `EVENTS.casesMoved` event for project record movement.
- **Pausing offscreen loops:** `src/lib/offscreen-animations.js` pauses infinite CSS animations (marquee, orbits, pulses) in any offscreen section via the Web Animations API without mutating attributes on React elements. Re-scans when scrolling stops and on `EVENTS.layout` (since pinning recreates animations).
- **Sleeping Lenis:** The rAF loop in `SmoothScroll` stops when idle and wakes via `scrollTo` (wheel events route through it).
- **Custom cursor removed:** Native browser cursor site-wide (removed `Cursor.jsx`, its styles, `data-cursor`, and the `cursor.view` key).
- **Measurements (Chrome, Intel UHD, 1536×695):** Idle CPU below the Hero dropped from `≈560` to `≈300ms/s`; deep scroll improved from `30fps` and 21 long tasks (`1.2s`) to `≈53fps` and 3 long tasks (`≈0.3s`).
- **Rule:** Continuous canvas/WebGL layers run at full rate only inside their own section and follow `scroll-activity` elsewhere. Never use `backdrop-filter` on a fixed element over an animated canvas. Never call `ScrollTrigger.refresh()` inside an `EVENTS.layout` listener. Never keep an always-on rAF loop when nothing is moving.

### Fix — Sections Disappearing After Hydration
- **Symptom:** On `/`, all sections below the Hero vanished after a second and never returned in light mode, under reduced motion, or on any build older than 5 minutes (i.e., every real production visitor).
- **Root cause:** Any re-render above an unhydrated section caused React to discard the prerendered HTML and client-render it. Rendering awaited `whenNeeded()`, which was still observing the discarded DOM node and therefore never resolved (deadlock). Triggers: `ThemeContext` (switching from `dark` to `light` post-hydration), `PageTransition` (subscribing to `useReducedMotion`), and query refetches because `dataUpdatedAt` in prerendered data reflected build time.
- **Fixes:**
  - `whenNeeded()` also resolves if its target element is removed from the DOM.
  - `ThemeContext` carries stable callbacks only; `useTheme()` reads the theme directly from the store.
  - `PageTransition` no longer subscribes to reduced motion (`MotionConfig` suffices).
  - `markFresh()` stamps prerendered query data as fresh on load, preventing immediate refetches.
- **Rule:** No component above the sections (Providers, `RootLayout`, `PageTransition`, `HomePage`) may subscribe to a value that differs between server and client. Place such subscriptions inside the leaf component that actually needs them.

### Update — Visitor Reviews in Testimonials
- **Trigger button:** `"اكتب مراجعتك / Write a review"` at the bottom of the PR box styled like GitHub's "Review changes" (Ember), rendered as a real `<button>` in prerendered HTML with `aria-haspopup="dialog"`.
- **Modal (`ReviewModal`):** Lazy chunk (bundling `react-hook-form` + `zod`) preloaded when the button nears the viewport or on hover/focus/click; never enters prerendered HTML.
  - Native `<dialog>` with `showModal` (background page becomes `inert`), `aria-labelledby`, `aria-describedby`, and `aria-modal`. Closes on `Esc` or backdrop click, restoring focus to the trigger button. Scroll locked via `html:has(.rv-dialog[open])` and pausing Lenis. Renders as a `94dvh` bottom sheet on mobile.
  - Fields: Name (2–60), Role/Title (2–80), Company (optional ≤ 80), 1–5 Stars (native radios, reading-direction arrows, Home/End, dynamic text label), Review text (20–600) with counter, Photo (file picker or drag-and-drop, JPG/PNG/WebP < 5MB, square-cropped to 256×256 on canvas and re-encoded as WebP/JPEG to strip EXIF, circular preview + remove button), live two-letter monogram avatar with Ember/Ion gradient updating as you type, mandatory consent checkbox, and honeypot (`hp`).
  - States: Progress bar, thank-you screen (explaining the review appears after moderation, not immediately), field-level `422` errors (including image), or `"500 — Retry"`. Prevents duplicate submission, rejects HTML in all fields, and sanitizes text on display as well (`plainText`).
  - StrictMode safety: Preview object URL is created inside an effect and revoked (`revokeObjectURL`) on change/close, and in-flight image processing results are ignored after closing.
- **Cards:** SVG stars exposed as a labeled image (`"Rated 4 out of 5"`), and avatar as an image with `alt` or a decorative monogram. The four sample testimonials received simple ratings while retaining the `"نموذجي"` ("Sample") badge. `Review` and `AggregateRating` JSON-LD are forbidden, verified across both the JSON-LD graph and full HTML in tests.
- **API & Mock:** `testimonialsService.submit()` and `POST /testimonials` in the mock adapter implement matching validation, latency, and `422` messages without persistence. The adapter parses `FormData`. Added `env.reviewRelay` (`VITE_REVIEW_RELAY`).
- **`data:todo`:** Tracks the review form independently: live API connected, relay (recommended), or pure mock (blocking), with an `ℹ Forms in production` line.
- **Performance:** Initial JS `169.4 → 167.8 KB` (feature adds zero bytes to initial JS: modal and `testimonials-submit.js` are lazy; reduction came from chunk regrouping). Initial CSS `37.4 → 38.8 KB` (see `SEO.md` §9).
- **Accessibility:** axe audit (WCAG 2.2 AA + best practices) on the modal: zero violations across both themes, both languages, desktop and mobile, empty and error states.

### Phase 1 — Foundation, Architecture & Data Layer (Completed)
- Configured Tailwind CSS v4.3 via `@theme inline` and CSS custom properties for both themes (`dark` default and `light` "Paper & Ink") with a pre-paint script in `index.html` preventing theme and direction flicker.
- Self-hosted all fonts via `@fontsource` (Bricolage Grotesque, Alexandria, Geist, IBM Plex Sans Arabic, JetBrains Mono, Instrument Serif).
- Configured `i18next` with `LocaleProvider`, binding locale to the URL (`/` for Arabic RTL, `/en` for English LTR) and updating `<html lang dir>` immediately without page reload.
- Built the application shell (`RootLayout`, scroll-responsive `Navbar`, `MobileMenu` with focus trap and scroll lock, initial `Footer` with build signature, `ScrollProgress`, Lenis `SmoothScroll`, `PageTransition`, `ScrollManager`, `Section`, `Seo`).
- Built the complete data layer (`createApiClient`, `unwrap`, `ApiError`) with a `mockAdapter` simulating all Laravel API endpoints (`/settings`, `/home`, `/projects`, `/projects/:slug`, `/technologies`, `/experiences`, `/credentials`, `/services`, `/testimonials`, `/blogs`, `/blogs/categories`, `/blogs/:slug`, `/faqs`, `/stats`, `POST /contact`) and bilingual mock data.
- Set up ESLint, Prettier, Vitest, and React Testing Library, writing Phase 1 tests (theme, locale/direction, envelope unwrapping & error handling, mock adapter & services).
- **Prerendering (SSG) & SEO:** Added `src/entry-server.jsx` and `scripts/prerender.js` (24 bilingual pages + true-404 `404.html` + `sitemap.xml` with `hreflang` + `robots.txt`), plus `vercel.json` (`trailingSlash: false` and immutable asset caching). Client hydrates only when the prerendered path matches the current URL.
- Replaced `react-helmet-async` with a custom `<head>` manager (`utils/head.js` + `HeadContext`) working in both browser and prerender, supporting JSON-LD (`Person` + `WebSite` on homepage).
- Removed `i18next-browser-languagedetector`: detection order (URL → `localStorage` → Arabic) moved solely into `main.jsx` and `LocaleProvider`, and the router is created after URL rewriting (`createAppRouter`) to fix a bug where the router booted with the stale path.
- Implemented `ThemeProvider` via `useSyncExternalStore` with a fixed server snapshot (no hydration mismatch and no light-to-dark snap).
- Applied owner decisions: **Abdulrahman Abu Eisha** spelling everywhere, `profile-cutout.png`, single CV (`/cv/abdulrahman-abu-eisha-cv.pdf`), `TODO_REAL_DATA` markers with `TODO_REAL_DATA.md` and `npm run data:todo`, and defaulting `VITE_SITE_URL` to the production origin.
- Documented `SEO.md` and added tests for prerender outputs (content, head, JSON-LD, 404 status, route list), head utilities & `<Seo>`, and hydration of prerendered pages (including light-mode visitors).
- **Real data:** Email, phone, WhatsApp, location (Cairo, Hadayek Al-Ahram), timezone `Africa/Cairo`, GitHub, LinkedIn, and Facebook; permanently removed X; placed CV at `public/cv/Abdulrahman_Saad_Backend_Engineer_CV.pdf`. JSON-LD `sameAs` includes social profiles only (excluding WhatsApp).
- Hid `credentials`, `testimonials`, and `blog` pending real content, and converted experiences, projects, and stats to clearly labeled samples (`Sample ·`, `sample-*`, `Sample Company A/B/C`, and zeroed counts except 4 years of experience).
- Updated `npm run data:todo` to distinguish between "required before publishing" (fails the command) and "temporary mock until API" (informational only), plus image format and dimension checks.

### Phase 6 — Polish & Final Sign-Off (Completed)
- **Vercel deployment (measured):**
  - Live site serves CSS and JS with correct MIME types, and the Google verification file works.
  - Measured bug: Any missing `/assets/*` file returned `404 text/html` with a 1-year `immutable` header. A tab left open from a prior deploy (or rollback) requesting superseded chunks would cache the 404 and display raw HTML.
  - `vercel.json`:
    - `immutable` for hashed asset files only, and `max-age=0, must-revalidate` for HTML.
    - Security headers: `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`.
    - `framework: null`, `npm ci`, and no catch-all rewrite (no soft 404s).
  - Single guarded reload on `vite:preloadError`.
  - `scripts/verify-dist.js` runs as part of `npm run build` and fails the build if:
    - Any page is missing CSS/JS tags or references a nonexistent file.
    - Head metadata is incomplete or JSON-LD is invalid.
    - The homepage is `noindex`, or the sitemap contains a non-indexable URL.
    - `llms.txt` is missing, or `localhost` appears anywhere in output.
- **SEO:**
  - Homepage title/description sourced from `settings.seo` (59/64 chars for title, ≈155 chars for description) via `<Seo fullTitle>`.
  - Hero summary naturally mentions role, Cairo, and Laravel/PHP/React; About includes an honest paragraph about working from Cairo with clients across Egypt and the Arab world.
  - `alternate_names` (8 spelling variants) in `alternateName`, plus a visible `"يُكتب الاسم أيضاً"` ("Also spelled") line in About.
  - `Person`: `address` (Cairo, EG only), `areaServed`, `knowsLanguage`, broader `knowsAbout`, and `description`. `ProfessionalService` uses the same concise address rather than a street-level address.
  - 5 new FAQs (13 total), and service descriptions written with natural search phrases (`"تطوير REST API بـ Laravel"` [Laravel REST API development], `"تكامل بوابات الدفع في مصر"` [payment gateway integration in Egypt]).
  - Portrait `alt` = name + role title.
  - `/llms.txt` generated from the same data source.
  - `SEO_KEYWORDS.md` (measured keyword map) and `SEO.md` (Search Console steps, post-launch checklist, and monitoring plan).
  - Canonical domain set to `https://eng-abdulrahman-abu-eisha.vercel.app`.
- **Performance:**
  - Homepage initial JS `204.1 → 169.4 KB`:
    - Lazy-loaded `axios` on first real request.
    - Lazy-loaded Lenis.
    - Removed `tailwind-merge`.
    - Excluded inactive locale strings from initial bundle.
  - On-demand hydration for sections and Footer.
  - `content-visibility` for sections on mobile.
  - Fixed `0.16` CLS (Hero clock slot reserves its full width).
  - `fetchpriority="high"` on the portrait (mobile LCP element).
  - Static mesh frame on touch devices below `high` tier; low-spec touch devices (≤ 4 cores or ≤ 4GB RAM) classified as `low`.
  - Local Lighthouse: mobile `37–42 → 47–52`, desktop `70–71 → 70–82`, CLS `0`. Mobile stays below 90 due to Hero layout cost itself, recorded transparently in `SEO.md` §9.
- **Accessibility (axe in Chrome, WCAG 2.2 AA + best practices: zero violations across both themes and both languages):**
  - `--text-dim` now meets `4.5:1` contrast in both themes, and light-mode `--signal` is slightly darker.
  - Visible text included inside the accessible name of the logo and language switcher.
  - Carousel avoids list semantics (slides as groups), and scrollable regions are focusable.
  - Carousel pagination dots have a `24px` touch target.
- **Contact:** In production without an API, submitting opens WhatsApp with a pre-filled message from the form fields (or email), with clear disclosure beforehand. In dev, it stays in `"Mock mode"`. `data:todo` distinguishes relay (recommended) from pure mock (blocking).
- **Tests:**
  - Stats, About, Skills (RTL keyboard navigation), Experience, Projects, Services, Testimonials, and Footer sections.
  - Contact relay, `llms.txt`, and `verify-dist`.
  - Head validation for every prerendered page (unique title, description, canonical, `hreflang`, valid JSON-LD, indexable homepage) and the new `Person` fields.
- **Documentation:** New English `README` (setup, env vars, architecture, deployment, API integration).

### Phase 5 — Testimonials, Blog, FAQ, Contact & Footer (Completed; Blog Later Removed)
- **Journey:** Added stations `review` (Testimonials), `docs` (Blog), `man` (FAQ), and `request` (Contact); `response` became an inner station on the reply channels at the end of Contact. New mesh hubs and lighting scenes; Navbar and Route Trace adapt automatically.
- **Visibility:** `testimonials` and `blog` shown with `is_sample`-flagged placeholder content; `credentials` stayed hidden.
- **Testimonials → REVIEW ("Code Review"):** Each testimonial styled as a Pull Request review (`✓ approved these changes`) with a PR header aggregating reviewers and checks from data. The director runs checks on scroll and flips status to Approved. Carousel: prerendered `scroll-snap` row upgraded to lazy `embla` with autoplay pausing on hover/focus and offscreen.
- **Blog → DOCS ("Changelog"):** Editorial index with oversized titles that fill with ink on scroll, pointer-following cover preview (desktop mouse only), and URL category filter. Article page: `68ch` measure, sticky TOC highlighting the active heading, reading progress bar, reading time, Shiki code blocks with filename tabs and copy buttons, and related posts. 3 sample articles (Payment Idempotency, Laravel Queues, Core Web Vitals) with SVG covers generated via `npm run visuals`.
- **FAQ → MAN ("man faq"):** Man-page structure (`NAME` / `SYNOPSIS` / `DESCRIPTION`) with 8 honest Q&As (no prices, timelines, or ranking promises), `<details name="faq">`, and a `less`-style pager line updating on scroll.
- **Contact → REQUEST BUILDER then RESPONSE 201:** Word-by-word kinetic heading, the route trace the request traveled, and a form (`react-hook-form` + `zod`, with i18n error keys) alongside a live `POST /contact` preview. Submit button turns into a progress bar, resolving to `201 Created`, `500 — Retry`, or field-level `422` errors. Includes honeypot, duplicate-submission prevention, and HTML rejection. Mock mode clearly displays `"Mock mode: not delivered"`. Direct channels (email, WhatsApp, phone) and `ls ~/socials` driven by real settings.
- **Footer → BUILD SIGNATURE:** Oversized outlined name that fills upon arrival, sitemap listing visible sections only, local clock (`Africa/Cairo`), social links, `v{version} · commit {hash}`, and CEO of iCode Tech. Converted to a lazy chunk.
- **SEO:** `FAQPage` in homepage JSON-LD, `BlogPosting` + `BreadcrumbList` for real articles only, and no `Review` JSON-LD (self-hosted/sample testimonials). Sample posts and `/blog` (when all posts are samples) marked `noindex` and excluded from the sitemap.
- **`data:todo`:** Any visible section with `is_sample` content and a mock-backed production contact form moved into "Required before publishing".
- **Performance:** Initial JS `192.9 → 192.7 KB` (lazy Footer offset additions). Shiki, DOMPurify, `embla`, `react-hook-form`, and `zod` all live in lazy chunks, and Shiki is never loaded in the browser for prerendered articles.
- **New tests:** Article pipeline (sanitization, heading IDs, Shiki), contact schema, form submission flow (`201`, mock notice, `422`, `500`), FAQ (single open item), prerender outputs (sections, footer, article, `FAQPage`, `/blog`), and prerendered article hydration.

### Phase 4 — Projects & Services (Completed, Pending Visual Review)
- **Projects → DATABASE ("Cinematic Case Files"):**
  - Full-width list with alternating card orientation; every project is a complete `<article>` in HTML (row number, key, type, year, role, tech stack, metrics).
  - Mouse-only hover: pointer-origin `clip-path` reveal of a second screen with a SQL metrics readout, and cursor turns into a `"View/عرض"` disc.
  - Type and technology filtering synced to URL (`?type=&tech=`), applied post-hydration only, rewriting the SQL query line and announcing results via `aria-live`. Enter/exit via `AnimatePresence` and sibling sliding via `useFlip`.
  - Director: each record "reads from disk" (scanline + scroll-driven `clip-path`), parallax on image and oversized index number, and a query cursor (Ember dot) along the index rail.
  - Mobile: horizontal swipeable deck (`scroll-snap`) with counter and progress bar.
- **Case Study:** Cover expands into the page header via View Transitions (`useCaseNavigation`, with the curtain stepping aside via `state.viewTransition`), followed by Request/Response, a data-driven SVG architecture diagram (`lib/architecture`) whose nodes light up as ADR decisions are read, tech stack, challenges styled as resolved incidents, descriptive metrics, a gallery with lightbox (`<dialog>`, reading-direction arrows, Home/End, `Esc`, focus restore), links, related projects, and an oversized `"Next case →"` link that fills on scroll.
- **Services → ENDPOINTS ("API Contracts"):** 14 services across 5 groups styled after `php artisan route:list`. Each service is a native `<details>` (works without JS); opening reveals `200 OK` and a JSON body built from semantic elements (values are real text, punctuation hidden from screen readers). Pointer-following border spotlight on mouse, autonomous drift on touch. Director: scanline registers routes (methods light up), draws dot leaders, and updates the active group in the index.
- **Data:** 3 sample projects (Multi-tenant SaaS, Inventory & POS, Real-time Delivery API) flagged `is_sample`, with SVG screens generated via `npm run visuals`. Services with their groups come from `GET /services` (`group` object).
- **Journey:** New `endpoints` station on Services with a mesh hub and lighting scene, appearing automatically in Route Trace and Navbar.
- **SEO:** `ProfessionalService` + `OfferCatalog` of services in homepage JSON-LD, and `CreativeWork`/`SoftwareSourceCode` + `BreadcrumbList` for real projects only. Sample projects are `noindex` and excluded from the sitemap. `<Seo status>` is the prerender status source.
- **Performance:** Sections, page, and directors are all lazy. Initial JS `192.4 → 192.9 KB` (delta: journey station and curtain logic), new copy in a lazy bundle, and SVG packets in the architecture diagram pause offscreen.
- **New tests:** Architecture diagram, filters, contracts, structured data (projects), keyboard lightbox (LTR & RTL), prerender output (`noindex` for samples, full text of services and projects, sitemap), and hydration of a filtered URL.

### Phase 3 — Stats, About, Skills & Experience (Completed, Pending Visual Review)
- **Stats → Observability (tap station):**
  - Asymmetric Grafana-style bento dashboard.
  - Per-digit odometer where the true figure is real HTML text and spinning reels are decorative.
  - Truthful stepped sparkline series (one step per year).
  - Health panel backed by real data (availability and timezone).
  - Scroll-driven "query refresh" sweep.
  - Zero or sample values render as a `"No data"` panel, never as a fake number.
- **About → AUTH:**
  - Sticky gate validates the token character by character, then unlocks and opens the doors onto the greeting.
  - Editorial README: serif quote as `h2`, plus a `whoami` line carrying the secondary title `"CEO of iCode Tech"` (`settings.general.company`).
  - Copy sharpens word by word on scroll.
  - Real data-generated PHP 8.3 code card (`readonly`, `enum`, constructor promotion) whose highlighted line syncs with the paragraph currently being read (the testing paragraph highlights `->test()`), collapsing into a compact sticky bar on mobile.
- **Skills → SERVICES:**
  - Tabs are the source of truth: WAI-ARIA tabs with roving `tabindex` and RTL-reversed arrow keys; all panels and all skills are real text in the HTML.
  - Desktop: constellation (core + 5 orbits where size and brightness represent proficiency); selecting an orbit illuminates it and dims the rest; hovering links each node to its list row.
  - "Services starting" boot reveal on scroll, with pointer tilt up to 6°.
  - Mobile: scrollable tab strip and swipeable panels (pointer events, without `domMax`).
- **Experience → QUEUE:**
  - `git log --graph`: each role is a commit with a deterministic hash, company as branch, role as tag, and achievements as diff (`+`) lines.
  - Freelance work branches out and merges back (merge commit at the top while ongoing).
  - Graph draws in on scroll, the `HEAD` (request) dot travels along `main`, and the graph mirrors in RTL.
- **Journey:** Added `observability` (tap) station with mesh hub and lighting scene. Navbar highlights the current request station (`aria-current="location"`).
- **SEO:** JSON-LD upgraded to `ProfilePage` + `Person` (`jobTitle` with both titles and `worksFor` iCode Tech) + `WebSite`.
- **Architecture:** Lazy section chunks, `SectionFx`, `useDirector`, and `sections.css`.
- **New tests:** Metrics, profile-code, constellation, git-log, journey, and JSON-LD.

### Phase 2 — Intro, Hero & Global Layers (Completed, Pending Visual Review)
- **Core concept — "The Visitor Is The Request":**
  - Stations defined in `config/journey.js`.
  - `journey-store` tracks request position from the DOM.
  - Sections carry `data-station` and `data-station-anchor`.
- **Boot Sequence:**
  - Human-cadence typing terminal, readiness-driven progress counter, Ember beam, and `clip-path` camera split.
  - Seamless handoff to the Hero name animation.
  - Skip button and `Esc`, `sessionStorage` gating, and reduced-motion variant (400ms fade).
  - Pre-React CSS cover with failsafe.
- **Hero — "The Architect's Core":**
  - Depth-layered name (head in front of Line 1, Line 2 with clean SVG outline in front of torso).
  - Glyph scramble reveal for English, word-level reveal for Arabic.
  - Rotating role line, live status with local clock, and magnetic CTAs.
  - Monolith Portal: blueprint rings, rim light, halftone scan resolving into the portrait, x-ray lens, tilt, and layered parallax.
  - Real Terminal with data-driven commands and hidden `php artisan down` (cascading outage followed by an Ion-wave reboot).
  - Two live marquees: service registry and real session telemetry.
- **Service Mesh:** Homepage-level Canvas2D layer.
  - Gateway behind the portrait, with camera tracking the request across stations.
  - Rendered REST cycle (Ember outbound, Ion return), pointer interaction, and click-to-burst request waves.
  - FPS guard, lightweight mobile profile, and static frame for reduced motion and low-tier devices.
- **Pinned scroll scene "The Gateway Accepts the Request"** on desktop, with lightweight parallax on mobile.
- **Global layers:**
  - `BackgroundLayer`: lighting shifts per station and visitor time of day, plus `AmbientField` (raw WebGL) on high-tier devices only.
  - `RouteTrace` replacing `ScrollProgress`.
  - Custom cursor with fading request trail.
  - Ember page-transition curtain.
  - Optional sound, off by default.
- **Image pipeline (`npm run images`, sharp):** AVIF/WebP generation, alpha & head detection, deterministic grain texture, and Vite plugin for automatic regeneration.
- **Performance:**
  - GSAP, mesh, WebGL, cursor, and Intro split into lazy chunks.
  - Motion features loaded asynchronously.
  - `modulepreload` for page chunk and `preload` for the display font in prerendered HTML.
  - `npm run size` measures the initial bundle.
- **Quality:**
  - `useDeviceTier`, `useHydrated`/`useIdleReady`, and `VITE_FX`.
  - New tests: Terminal interpreter, mesh, journey, device tiering, Intro progression, and full Hero content in prerendered HTML.
  - `data:todo` added a "recommended, non-blocking" category.
- **Data:**
  - `cv_url` updated to `public/cv/Abdulrahman_abu_eisha_CV.pdf` after owner renamed the file.
  - New cutout portrait (transparent PNG) enabled `cutout` mode.
