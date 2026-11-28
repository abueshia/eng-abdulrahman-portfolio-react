import { ENDPOINTS } from './endpoints';
import { http } from './http';
import { requestConfig, unwrapMapped } from './client';

/** Largest page the API serves (`per_page` is clamped to 1..50). */
export const MAX_PER_PAGE = 50;

/** Case files the home page shows (the rest live on `/projects`). */
export const HOME_PROJECTS = 3;

/**
 * @typedef {Object} ProjectListParams
 * @property {string} [type]        Filter by `project_type`.
 * @property {string} [technology]  Filter by technology slug or id.
 * @property {string} [category]    Filter by category slug or id.
 * @property {boolean} [featured]
 * @property {number} [page]
 * @property {number} [per_page]
 */

/**
 * Projects / case studies service. Results are mapped to the app's `Project`
 * shape (see `mappers/projects.js`).
 */
export const projectsService = {
  /**
   * One page of projects.
   * @param {ProjectListParams} [params]
   * @param {import('./client').RequestOptions} [options]
   * @returns {Promise<import('./client').ApiResult<import('./mappers/projects').Project[]>>}
   */
  list: (params = {}, options) =>
    unwrapMapped(http.get(ENDPOINTS.projects, requestConfig(options, params)), 'mapProjects'),

  /**
   * Every published project, following the pagination (one request today:
   * 14 projects fit in a page of 50).
   * @param {import('./client').RequestOptions} [options]
   * @returns {Promise<import('./client').ApiResult<import('./mappers/projects').Project[]>>}
   */
  all: (options) =>
    import('./mappers').then(({ collectPages }) =>
      collectPages((page) => projectsService.list({ page, per_page: MAX_PER_PAGE }, options)),
    ),

  /**
   * The home page's case files: the first `HOME_PROJECTS` of the API's list,
   * as ordered by the API (featured first, then the latest; the API tops up
   * when fewer are featured). One request; the client never re-sorts nor
   * reads `is_featured` to pick them.
   * @param {import('./client').RequestOptions} [options]
   * @returns {Promise<import('./client').ApiResult<import('./mappers/projects').Project[]>>}
   */
  home: async (options) => {
    const first = await projectsService.list({ per_page: HOME_PROJECTS }, options);
    return { ...first, data: first.data.slice(0, HOME_PROJECTS) };
  },

  /**
   * Full case study, including `related_projects` and `testimonials`.
   * @param {string} slug
   * @param {import('./client').RequestOptions} [options]
   * @returns {Promise<import('./client').ApiResult<import('./mappers/projects').Project | null>>}
   */
  show: (slug, options) =>
    unwrapMapped(http.get(ENDPOINTS.project(slug), requestConfig(options)), 'mapProject'),
};
