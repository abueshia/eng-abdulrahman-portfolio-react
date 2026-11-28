import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { LuArrowUpRight } from 'react-icons/lu';

import { LocalizedLink } from '@/components/ui/LocalizedLink';
import { MediaFrame } from '@/components/ui/MediaFrame';
import { paths } from '@/config/routes';
import { useCaseNavigation } from '../hooks/useCaseNavigation';

const pad = (/** @type {number} */ n, size = 3) => String(n).padStart(size, '0');

/**
 * Pointer position inside the visual, as CSS variables for the clip-path
 * reveal (mouse only; the reveal itself is pure CSS `:hover`).
 * @param {import('react').PointerEvent<HTMLElement>} event
 */
function trackPointer(event) {
  if (event.pointerType !== 'mouse') return;
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty('--mx', `${(((event.clientX - rect.left) / rect.width) * 100).toFixed(1)}%`);
  el.style.setProperty('--my', `${(((event.clientY - rect.top) / rect.height) * 100).toFixed(1)}%`);
}

/**
 * One case file: a database record rendered as a cinematic row.
 *
 * - The visual: the cover in the shared `MediaFrame` (whole image, never
 *   cropped), and (hover on a mouse) a clip-path reveal of the second screen
 *   with a metrics readout, opening from the pointer.
 * - The record: row number and primary key, type, year, the title (a link),
 *   summary, role, stack and the descriptive metrics, all real text.
 * - Three ways in, all to `/projects/{slug}` (`/en/...` in English): the
 *   title, the visual and the "View project details" link. Mouse, touch and
 *   keyboard (Enter) all navigate; the cover morphs into the case study's
 *   header where View Transitions run (see useCaseNavigation), and the plain
 *   link navigates everywhere else.
 *
 * @param {{
 *   project: import('@/services/api/mappers/projects').Project,
 *   index: number,
 *   priority?: boolean,
 *   headingLevel?: 'h2' | 'h3',
 * }} props
 */
export function CaseFile({ project, index, priority = false, headingLevel = 'h3' }) {
  const { t } = useTranslation();
  const frameRef = useRef(/** @type {HTMLSpanElement | null} */ (null));
  const openCase = useCaseNavigation();
  const to = paths.project(project.slug);
  const titleId = `case-${project.slug}`;
  const onOpen = (/** @type {import('react').MouseEvent} */ event) =>
    openCase(event, project.slug, frameRef.current);
  const metrics = project.metrics ?? [];
  const Heading = headingLevel;

  return (
    <article className="case__file" aria-labelledby={titleId}>
      <span className="case__index" aria-hidden="true" data-case-index>
        {String(index + 1).padStart(2, '0')}
      </span>

      <LocalizedLink
        to={to}
        onClick={onOpen}
        onPointerMove={trackPointer}
        className="case__visual"
        aria-hidden="true"
        tabIndex={-1}
        data-case-visual
      >
        <MediaFrame
          ref={frameRef}
          src={project.cover_image}
          alt=""
          priority={priority}
          frameData={{ 'data-case-frame': '' }}
        >
          {project.preview_image && (
            <span className="case__reveal">
              <MediaFrame src={project.preview_image} variant="bare" />
              {metrics.length > 0 && (
                <span className="case__readout" dir="ltr">
                  <span className="case__readout-sql">
                    SELECT metrics FROM projects WHERE id = {project.id};
                  </span>
                  {metrics.map((metric) => (
                    <span key={metric.label} className="case__readout-row">
                      <span>{metric.label}</span>
                      <b
                        data-empty={
                          metric.value === null || metric.value === undefined ? 'true' : undefined
                        }
                      >
                        {metric.value ?? 'NULL'}
                      </b>
                    </span>
                  ))}
                </span>
              )}
            </span>
          )}
        </MediaFrame>
        <span className="case__scan" data-case-scan />
      </LocalizedLink>

      <div className="case__body">
        <p className="case__record" dir="ltr" data-case-field>
          <span>row {pad(index + 1)}</span>
          <span className="case__pk">projects.id = {project.id}</span>
        </p>
        <p className="case__tags" data-case-field>
          <span className="case__type">{project.type_label}</span>
          {project.year && (
            <>
              <span aria-hidden="true">·</span>
              <span dir="ltr">{project.year}</span>
            </>
          )}
        </p>
        <Heading id={titleId} className="case__title">
          <LocalizedLink to={to} onClick={onOpen} className="case__link">
            {project.title}
          </LocalizedLink>
        </Heading>
        {project.summary && <p className="case__summary">{project.summary}</p>}

        {(project.role || project.technologies?.length > 0) && (
          <dl className="case__fields">
            {project.role && (
              <div data-case-field>
                <dt>{t('projects.role')}</dt>
                <dd>{project.role}</dd>
              </div>
            )}
            {project.technologies?.length > 0 && (
              <div data-case-field>
                <dt>{t('projects.tech')}</dt>
                <dd dir="ltr" className="case__stack">
                  {project.technologies.map((tech) => tech.name).join(' · ')}
                </dd>
              </div>
            )}
          </dl>
        )}

        {metrics.length > 0 && (
          <dl className="case__metrics" aria-label={t('caseStudy.metrics')}>
            {metrics.map((metric) => (
              <div key={metric.label} className="case__metric" data-case-field>
                <dt>{metric.label}</dt>
                <dd
                  data-empty={
                    metric.value === null || metric.value === undefined ? 'true' : undefined
                  }
                >
                  {metric.value ?? t('projects.noData')}
                </dd>
              </div>
            ))}
          </dl>
        )}

        <LocalizedLink
          to={to}
          onClick={onOpen}
          className="case__open"
          aria-describedby={titleId}
          data-case-open
        >
          {t('projects.open')}
          <LuArrowUpRight className="case__open-icon" aria-hidden="true" />
        </LocalizedLink>
      </div>
    </article>
  );
}
