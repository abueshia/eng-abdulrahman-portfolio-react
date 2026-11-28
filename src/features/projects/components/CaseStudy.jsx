import { lazy } from 'react';
import { useTranslation } from 'react-i18next';
import { LuArrowUpRight } from 'react-icons/lu';

import '@/i18n/work';
import { SectionFx } from '@/components/layout/SectionFx';
import { LineIcon } from '@/components/ui/LineIcon';
import { LocalizedLink } from '@/components/ui/LocalizedLink';
import { MediaFrame } from '@/components/ui/MediaFrame';
import { paths } from '@/config/routes';
import { ArchitectureDiagram } from './ArchitectureDiagram';
import { Gallery } from './Gallery';
import { COVER_TRANSITION } from '../hooks/useCaseNavigation';

const CaseStudyDirector = lazy(() => import('../fx/CaseStudyDirector'));

/**
 * A case-study block: mono label + heading, consistent across the page.
 * @param {{ id: string, label: string, title: string, children: import('react').ReactNode, className?: string }} props
 */
function Block({ id, label, title, children, className = '' }) {
  return (
    <section className={`cs-block ${className}`} aria-labelledby={id}>
      <header className="cs-block__head">
        <p className="cs-block__label" dir="ltr">
          {label}
        </p>
        <h2 id={id} className="cs-block__title">
          {title}
        </h2>
      </header>
      {children}
    </section>
  );
}

/**
 * Paragraphs of a mapped text field (one `<p>` per line from the API).
 * @param {{ items: string[], className: string }} props
 */
function Paragraphs({ items, className }) {
  return items.map((item, i) => (
    <p key={i} className={className}>
      {item}
    </p>
  ));
}

/**
 * The case study, read like the record it is:
 *
 * - The header: two columns on desktop (title, summary and facts beside the
 *   cover in the shared `MediaFrame`, at most ~960px wide), one column on
 *   phones. The cover frame is the View Transition target from the case file.
 * - Then the request (problem) and the response (solution, results), the
 *   architecture drawn from the data, technologies, challenges (resolved
 *   incidents), descriptive metrics, the gallery (main image + thumbnails),
 *   links, related projects and the next project.
 * - Only what the API returned is drawn: a block (or a part of one) without
 *   data is left out, never shown empty.
 *
 * Everything is prerendered text; the director adds the scroll scenes.
 * @param {{
 *   project: import('@/services/api/mappers/projects').Project,
 *   next?: import('@/services/api/mappers/projects').Project,
 * }} props
 */
export function CaseStudy({ project, next }) {
  const { t } = useTranslation();
  const metrics = project.metrics ?? [];
  const related = project.related_projects ?? [];
  const hasLinks = Boolean(project.live_url || project.github_url);
  const hasProblem = project.problem.length > 0;
  const hasResponse = project.solution.length > 0 || project.results.length > 0;
  const facts = [
    ['role', project.role],
    ['type', project.type_label],
    ['year', project.year],
    ['duration', project.duration],
    ['client', project.client],
  ].filter(([, value]) => value);

  return (
    <article id="case-study" className="cs" aria-labelledby="case-title">
      <header className="cs__head container-fluid">
        <div className="cs__intro">
          <nav aria-label={t('caseStudy.breadcrumb')}>
            <ol className="cs__crumbs">
              <li>
                <LocalizedLink to={paths.home()}>{t('caseStudy.home')}</LocalizedLink>
              </li>
              <li>
                <LocalizedLink to={paths.allProjects()}>{t('caseStudy.work')}</LocalizedLink>
              </li>
              <li aria-current="page">{project.title}</li>
            </ol>
          </nav>
          <p className="cs__request" dir="ltr">
            <span className="cs__verb">GET</span> /projects/{project.slug}{' '}
            <span className="cs__ok">200 OK</span>
            <span className="cs__pk">
              {t('caseStudy.record')} #{project.id}
            </span>
          </p>
          <h1 id="case-title" className="cs__title" data-cs-title>
            {project.title}
          </h1>
          {project.summary && <p className="cs__summary">{project.summary}</p>}
          {facts.length > 0 && (
            <dl className="cs__facts">
              {facts.map(([key, value]) => (
                <div key={key} className="cs__fact">
                  <dt>{t(`caseStudy.${key}`)}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        <figure className="cs__cover" data-cs-cover>
          <MediaFrame
            src={project.cover_image}
            alt={project.cover_alt ?? ''}
            variant="cover"
            priority
            style={{ viewTransitionName: COVER_TRANSITION }}
            frameData={{ 'data-vt-cover': '', 'data-cs-cover-frame': '' }}
          />
        </figure>
      </header>

      <div className="cs__body container-fluid">
        {(hasProblem || hasResponse) && (
          <section
            className="cs-brief"
            data-parts={hasProblem && hasResponse ? '2' : '1'}
            aria-label={`${t('caseStudy.problem')} / ${t('caseStudy.solution')}`}
          >
            {hasProblem && (
              <div className="cs-brief__part cs-brief__part--req">
                <p className="cs-block__label" dir="ltr">
                  → request
                </p>
                <h2 className="cs-brief__title">{t('caseStudy.problem')}</h2>
                <Paragraphs items={project.problem} className="cs-brief__text" />
              </div>
            )}
            {hasProblem && hasResponse && (
              <span className="cs-brief__wire" aria-hidden="true">
                <span data-cs-wire />
              </span>
            )}
            {hasResponse && (
              <div className="cs-brief__part cs-brief__part--res">
                <p className="cs-block__label" dir="ltr">
                  ← 200 response
                </p>
                {project.solution.length > 0 && (
                  <>
                    <h2 className="cs-brief__title">{t('caseStudy.solution')}</h2>
                    <Paragraphs items={project.solution} className="cs-brief__text" />
                  </>
                )}
                {project.results.length > 0 && (
                  <>
                    <h3 className="cs-brief__title">{t('caseStudy.results')}</h3>
                    <Paragraphs items={project.results} className="cs-brief__text" />
                  </>
                )}
              </div>
            )}
          </section>
        )}

        {project.architecture?.nodes?.length > 0 && (
          <Block
            id="cs-architecture"
            label="architecture.svg"
            title={t('caseStudy.architecture')}
            className="cs-block--arch"
          >
            <p className="cs-block__lead">{t('caseStudy.architectureLead')}</p>
            <ArchitectureDiagram
              architecture={project.architecture}
              decisions={project.decisions}
              title={project.title}
            />
          </Block>
        )}

        {project.technologies?.length > 0 && (
          <Block id="cs-stack" label="composer.json" title={t('caseStudy.stack')}>
            <ul className="cs-stack">
              {project.technologies.map((tech, i) => (
                <li key={tech.slug} className="cs-stack__item" data-cs-chip>
                  <span className="cs-stack__n" dir="ltr" aria-hidden="true">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  {tech.name}
                </li>
              ))}
            </ul>
          </Block>
        )}

        {project.challenges?.length > 0 && (
          <Block id="cs-challenges" label="incidents.log" title={t('caseStudy.challenges')}>
            <ol className="incidents">
              {project.challenges.map((challenge, i) => (
                <li key={`${i}-${challenge.title}`} className="incident" data-cs-incident>
                  <p className="incident__id" dir="ltr">
                    INC-{String(i + 1).padStart(2, '0')}
                    <span className="incident__state">
                      <span className="incident__strike" data-cs-strike />
                      resolved
                    </span>
                  </p>
                  {challenge.title && <h3 className="incident__title">{challenge.title}</h3>}
                  {challenge.body && <p className="incident__body">{challenge.body}</p>}
                </li>
              ))}
            </ol>
          </Block>
        )}

        {metrics.length > 0 && (
          <Block id="cs-metrics" label="metrics.json" title={t('caseStudy.metrics')}>
            <dl className="cs-metrics">
              {metrics.map((metric) => (
                <div
                  key={metric.label}
                  className="cs-metric"
                  data-empty={
                    metric.value === null || metric.value === undefined ? 'true' : undefined
                  }
                >
                  <dt>{metric.label}</dt>
                  <dd>{metric.value ?? t('projects.noData')}</dd>
                </div>
              ))}
            </dl>
            <p className="cs-block__note">{t('caseStudy.metricsNote')}</p>
          </Block>
        )}

        {project.gallery?.length > 0 && (
          <Block id="cs-gallery" label="storage/screens" title={t('caseStudy.gallery')}>
            <Gallery images={project.gallery} title={project.title} />
          </Block>
        )}

        {hasLinks && (
          <Block id="cs-links" label="links" title={t('caseStudy.links')}>
            <ul className="cs-links">
              {project.live_url && (
                <li>
                  <a
                    className="cs-links__item"
                    href={project.live_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t('caseStudy.live')}
                    <LuArrowUpRight aria-hidden="true" />
                    <span className="sr-only">{t('a11y.externalLink')}</span>
                  </a>
                </li>
              )}
              {project.github_url && (
                <li>
                  <a
                    className="cs-links__item"
                    href={project.github_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <LineIcon name="github" />
                    {t('caseStudy.source')}
                    <span className="sr-only">{t('a11y.externalLink')}</span>
                  </a>
                </li>
              )}
            </ul>
          </Block>
        )}

        {related.length > 0 && (
          <Block id="cs-related" label="related_projects" title={t('caseStudy.related')}>
            <ul className="cs-related">
              {related.map((item) => (
                <li key={item.slug}>
                  <LocalizedLink to={paths.project(item.slug)} className="cs-related__card">
                    <MediaFrame src={item.cover_image} />
                    <span className="cs-related__meta" dir="ltr">
                      {item.type_label}
                      {item.year ? ` · ${item.year}` : ''}
                    </span>
                    <span className="cs-related__title">{item.title}</span>
                  </LocalizedLink>
                </li>
              ))}
            </ul>
          </Block>
        )}
      </div>

      {next && next.slug !== project.slug && (
        <nav className="cs-next" aria-label={t('caseStudy.next')}>
          <LocalizedLink to={paths.project(next.slug)} className="cs-next__link">
            <span className="cs-next__text">
              <span className="cs-next__label">
                {t('caseStudy.next')}{' '}
                <span aria-hidden="true" className="cs-next__arrow">
                  →
                </span>
              </span>
              <span className="cs-next__title">
                <span className="cs-next__ghost" aria-hidden="true">
                  {next.title}
                </span>
                <span className="cs-next__fill" data-cs-next-fill>
                  {next.title}
                </span>
              </span>
              {next.type_label && (
                <span className="cs-next__meta" dir="ltr">
                  {next.type_label}
                  {next.year ? ` · ${next.year}` : ''}
                </span>
              )}
            </span>
            <MediaFrame src={next.cover_image} className="cs-next__media" />
          </LocalizedLink>
        </nav>
      )}

      <SectionFx target="case-study">
        <CaseStudyDirector />
      </SectionFx>
    </article>
  );
}
