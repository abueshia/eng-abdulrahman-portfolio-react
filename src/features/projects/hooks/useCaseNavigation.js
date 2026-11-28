import { useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

import { paths } from '@/config/routes';
import { useLocale } from '@/hooks/useLocale';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { usePrefetchProject } from './useProjects';

/** Shared element name: the case file's media frame becomes the case study's cover frame. */
export const COVER_TRANSITION = 'case-cover';
const READY_TIMEOUT = 1600;
/** The warm-up never holds a click longer than this: past it, navigate anyway. */
const PREFETCH_BUDGET = 600;

/**
 * Resolves once the new page's cover frame is in the DOM and its image
 * decoded (or after a timeout), so the View Transition snapshots a finished
 * header. A missing image (placeholder) resolves at once.
 */
function whenCoverReady() {
  return new Promise((resolve) => {
    const started = performance.now();
    const poll = () => {
      const frame = document.querySelector('[data-vt-cover]');
      if (frame) {
        const image = /** @type {HTMLImageElement | null} */ (frame.querySelector('.media__img'));
        Promise.resolve(image?.decode?.())
          .catch(() => {})
          .finally(() => resolve(undefined));
      } else if (performance.now() - started > READY_TIMEOUT) {
        resolve(undefined);
      } else {
        requestAnimationFrame(poll);
      }
    };
    poll();
  });
}

/**
 * Click handler for case-file links: navigates with a View Transition in
 * which the clicked media frame morphs into the case study's cover.
 *
 * Progressive and fail-safe:
 * - Modified clicks, browsers without `startViewTransition` and reduced
 *   motion fall through to the plain link (and its curtain).
 * - Mouse, touch and keyboard (Enter on a link fires `click`) take the same
 *   path.
 * - The data and page chunk are warmed first, for at most `PREFETCH_BUDGET`
 *   ms; a slow or failed warm-up never blocks the navigation.
 * - If the transition cannot start (it throws), the router navigates plainly.
 * - A second click while one is in flight is ignored (no double navigation).
 *
 * The navigation carries `state.viewTransition`, which tells the page
 * transition to step aside.
 */
export function useCaseNavigation() {
  const navigate = useNavigate();
  const { localize } = useLocale();
  const reduced = useReducedMotion();
  const prefetch = usePrefetchProject();
  const pending = useRef(false);

  return useCallback(
    (
      /** @type {import('react').MouseEvent} */ event,
      /** @type {string} */ slug,
      /** @type {HTMLElement | null} */ cover,
    ) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (reduced || typeof document.startViewTransition !== 'function') return;
      event.preventDefault();
      if (pending.current) return;
      pending.current = true;
      const to = localize(paths.project(slug));
      const release = () => {
        pending.current = false;
        if (cover) cover.style.viewTransitionName = '';
      };

      const warm = Promise.race([
        prefetch(slug).catch(() => {}),
        new Promise((resolve) => setTimeout(resolve, PREFETCH_BUDGET)),
      ]);

      warm.then(() => {
        try {
          if (cover) cover.style.viewTransitionName = COVER_TRANSITION;
          const transition = document.startViewTransition(() => {
            // The old snapshot is taken: release the name before the new
            // page claims it (two live elements may not share one).
            if (cover) cover.style.viewTransitionName = '';
            navigate(to, { state: { viewTransition: true } });
            return whenCoverReady();
          });
          transition.finished.catch(() => {}).finally(release);
        } catch {
          release();
          navigate(to);
        }
      });
    },
    [navigate, localize, reduced, prefetch],
  );
}
