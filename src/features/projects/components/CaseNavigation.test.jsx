import { screen, waitFor, within } from '@testing-library/react';
import { Route, Routes, useLocation, useParams } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { renderWithProviders } from '@/test/renderWithProviders';
import projectsEn from '../../../../docs/api-fixtures/projects.index.per_page50.en.json';
import projectsAr from '../../../../docs/api-fixtures/projects.index.ar.json';
import ProjectsSection from './ProjectsSection';

/** Stand-in for the case study page: proves the router reached it. */
function Details() {
  const { slug } = useParams();
  const { pathname } = useLocation();
  return (
    <p data-testid="details">
      {slug} @ {pathname}
    </p>
  );
}

/** The home and /projects routes in both languages, plus the detail route. */
function App() {
  return (
    <Routes>
      <Route path="/" element={<ProjectsSection />} />
      <Route path="/en" element={<ProjectsSection />} />
      <Route path="/projects" element={<ProjectsSection variant="index" />} />
      <Route path="/en/projects" element={<ProjectsSection variant="index" />} />
      <Route path="/projects/:slug" element={<Details />} />
      <Route path="/en/projects/:slug" element={<Details />} />
    </Routes>
  );
}

/**
 * @param {string} entry
 * @param {string} title First project's title in that language.
 */
async function firstCase(entry, title) {
  const view = renderWithProviders(<App />, { initialEntries: [entry] });
  await screen.findByText(title);
  const article = /** @type {HTMLElement} */ (document.querySelector('#projects article'));
  return { ...view, article: within(article) };
}

const EN_FIRST = projectsEn.data[0];
const AR_FIRST = projectsAr.data[0];
const OPEN_EN = 'Open case file';

describe('Case file → case study navigation', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    // @ts-expect-error test-only stub
    delete document.startViewTransition;
  });

  it.each([
    ['home', '/en'],
    ['all projects', '/en/projects'],
  ])('the "Open case file" link opens /en/projects/{slug} (%s)', async (_, entry) => {
    const { user, article } = await firstCase(entry, EN_FIRST.title);
    const open = article.getByRole('link', { name: OPEN_EN });
    expect(open).toHaveAttribute('href', `/en/projects/${EN_FIRST.slug}`);
    // Described by the project's title (unique context for screen readers).
    expect(open).toHaveAccessibleDescription(EN_FIRST.title);

    await user.click(open);

    expect(await screen.findByTestId('details')).toHaveTextContent(
      `${EN_FIRST.slug} @ /en/projects/${EN_FIRST.slug}`,
    );
  });

  it('the title link and the keyboard (Enter) navigate too, in Arabic without /en', async () => {
    const { user, article } = await firstCase('/projects', AR_FIRST.title);
    const title = article.getByRole('link', { name: AR_FIRST.title });
    expect(title).toHaveAttribute('href', `/projects/${AR_FIRST.slug}`);

    article.getByRole('link', { name: 'عرض تفاصيل المشروع' }).focus();
    await user.keyboard('{Enter}');

    expect(await screen.findByTestId('details')).toHaveTextContent(`/projects/${AR_FIRST.slug}`);
  });

  it('the cover (visual) link navigates on click', async () => {
    const { user } = await firstCase('/en', EN_FIRST.title);
    const visual = /** @type {HTMLElement} */ (document.querySelector('[data-case-visual]'));
    await user.click(visual);
    expect(await screen.findByTestId('details')).toHaveTextContent(EN_FIRST.slug);
  });

  it('runs through a View Transition where supported', async () => {
    const start = vi.fn((/** @type {() => unknown} */ update) => {
      update();
      return { finished: Promise.resolve() };
    });
    // @ts-expect-error test-only stub
    document.startViewTransition = start; // reduced motion is off in jsdom's matchMedia stub

    const { user, article } = await firstCase('/en', EN_FIRST.title);
    await user.click(article.getByRole('link', { name: OPEN_EN }));

    expect(await screen.findByTestId('details', {}, { timeout: 3000 })).toHaveTextContent(
      EN_FIRST.slug,
    );
    expect(start).toHaveBeenCalledTimes(1);
  });

  it('falls back to a plain navigation when the View Transition throws', async () => {
    // @ts-expect-error test-only stub
    document.startViewTransition = () => {
      throw new DOMException('Transition was skipped', 'InvalidStateError');
    };

    const { user, article } = await firstCase('/en/projects', EN_FIRST.title);
    await user.click(article.getByRole('link', { name: OPEN_EN }));

    await waitFor(() => expect(screen.getByTestId('details')).toHaveTextContent(EN_FIRST.slug), {
      timeout: 3000,
    });
  });
});
