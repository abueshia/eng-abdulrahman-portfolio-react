import { afterEach, describe, expect, it, vi } from 'vitest';

import projectsEn from '../../../docs/api-fixtures/projects.index.per_page50.en.json';
import { mapProjects } from './mappers/projects';
import { HOME_PROJECTS, projectsService } from './projects.service';

const project = (/** @type {string} */ slug) => /** @type {any} */ ({ slug });
const page = (/** @type {string[]} */ slugs) => ({
  data: slugs.map(project),
  pagination: { current_page: 1, per_page: HOME_PROJECTS, total: 14, last_page: 5 },
});

/**
 * The real capture, re-ordered the way the API now serves it: featured first
 * (by `updated_at` ascending), then the rest newest first. Built from the
 * real fixture so the fields stay the API's own.
 */
function featuredFirst() {
  const raw = projectsEn.data.map((/** @type {any} */ item) => ({ ...item }));
  const featured = [raw[5], raw[2]].map((item, i) => ({
    ...item,
    is_featured: true,
    updated_at: `2026-11-2${i}T10:00:00.000000Z`,
  }));
  const rest = raw.filter((item) => !featured.some((f) => f.id === item.id));
  return [...featured, ...rest];
}

describe('projectsService.home (home case files)', () => {
  afterEach(() => vi.restoreAllMocks());

  it('takes the first three of the API list in one request', async () => {
    const list = vi.spyOn(projectsService, 'list').mockResolvedValue(page(['a', 'b', 'c']));

    const result = await projectsService.home({ lang: 'en' });

    expect(result.data.map((p) => p.slug)).toEqual(['a', 'b', 'c']);
    expect(list).toHaveBeenCalledTimes(1);
    expect(list).toHaveBeenCalledWith({ per_page: 3 }, { lang: 'en' });
  });

  it('keeps the API order (featured first) and never re-sorts', async () => {
    const ordered = mapProjects(featuredFirst());
    vi.spyOn(projectsService, 'list').mockResolvedValue({
      data: ordered,
      pagination: { current_page: 1, per_page: 50, total: ordered.length, last_page: 1 },
    });

    const result = await projectsService.home();

    expect(result.data.map((p) => p.slug)).toEqual(ordered.slice(0, 3).map((p) => p.slug));
    expect(result.data.slice(0, 2).every((p) => p.is_featured)).toBe(true);
  });

  it('shows fewer when the API has fewer (no padding, no empty cards)', async () => {
    vi.spyOn(projectsService, 'list').mockResolvedValue(page(['x', 'y']));

    const result = await projectsService.home();

    expect(result.data.map((p) => p.slug)).toEqual(['x', 'y']);
  });
});

describe('project mapper: featured flag and updated_at', () => {
  it('maps is_featured and updated_at (date part) when the API sends them', () => {
    const [first, second] = mapProjects(featuredFirst());
    expect(first).toMatchObject({ is_featured: true, updated_at: '2026-11-20' });
    expect(second).toMatchObject({ is_featured: true, updated_at: '2026-11-21' });
  });

  it('leaves updated_at null on the current capture (not in the contract yet)', () => {
    const projects = mapProjects(projectsEn.data);
    expect(projects.every((p) => p.updated_at === null)).toBe(true);
    expect(projects.every((p) => p.is_featured === false)).toBe(true);
  });
});
