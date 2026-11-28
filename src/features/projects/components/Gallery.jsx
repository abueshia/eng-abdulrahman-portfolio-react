import { AnimatePresence, m } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import '@/i18n/work';
import { LineIcon } from '@/components/ui/LineIcon';
import { MEDIA_HEIGHT, MEDIA_WIDTH, MediaFrame } from '@/components/ui/MediaFrame';
import { useLocale } from '@/hooks/useLocale';
import { useSmoothScroll } from '@/hooks/useSmoothScroll';
import { EASE } from '@/utils/motion';

/** Horizontal travel (px) a touch swipe needs before it pages. */
const SWIPE = 48;
const ZOOM = 2;

/** Slide between images; `custom` is the travel direction (+1 next, -1 previous). */
const SLIDE = {
  enter: (/** @type {number} */ d) => ({ x: `${d * 8}%`, opacity: 0 }),
  center: { x: '0%', opacity: 1, transition: { duration: 0.55, ease: EASE.outExpo } },
  exit: (/** @type {number} */ d) => ({
    x: `${d * -8}%`,
    opacity: 0,
    transition: { duration: 0.3, ease: EASE.snap },
  }),
};

/**
 * Keys that page through images, following the reading direction (in RTL the
 * left arrow moves forward). Returns the new index and the travel direction
 * (+1 forward, -1 back), or null for any other key.
 * @param {string} key
 * @param {number} index
 * @param {number} total
 * @param {string} dir
 * @returns {{ next: number, direction: number } | null}
 */
function pageKey(key, index, total, dir) {
  const forward = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
  const back = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
  if (key === forward) return { next: (index + 1) % total, direction: 1 };
  if (key === back) return { next: (index - 1 + total) % total, direction: -1 };
  if (key === 'Home') return { next: 0, direction: -1 };
  if (key === 'End') return { next: total - 1, direction: 1 };
  return null;
}

/**
 * Full-screen viewer on a native modal `<dialog>`: top layer, the page behind
 * it inert (focus stays inside), `Esc` closes and focus returns to the main
 * image. Arrow keys follow the reading direction, Home/End jump to the ends,
 * a touch swipe pages, and a simple zoom (button, double click, `+`/`-`)
 * magnifies 2× with the pointer steering the visible area.
 *
 * Motion owns the slide (`m.img`); the zoom lives on its own wrapper, written
 * straight to the DOM (no re-render per pointer move).
 *
 * @param {{
 *   images: Array<{ image: string, alt: string }>,
 *   index: number,
 *   direction: number,
 *   onIndex: (index: number, direction: number) => void,
 *   onClose: () => void,
 * }} props
 */
function Lightbox({ images, index, direction, onIndex, onClose }) {
  const { t } = useTranslation();
  const { dir } = useLocale();
  const { lenisRef } = useSmoothScroll();
  const ref = useRef(/** @type {HTMLDialogElement | null} */ (null));
  const zoomRef = useRef(/** @type {HTMLDivElement | null} */ (null));
  const swipe = useRef(/** @type {{ x: number, y: number, id: number } | null} */ (null));
  // Zoom belongs to one image: paging away resets it without an effect.
  const [zoomedAt, setZoomedAt] = useState(-1);
  const zoomed = zoomedAt === index;
  const setZoomed = (/** @type {boolean} */ on) => setZoomedAt(on ? index : -1);
  const total = images.length;
  const current = images[index];

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return undefined;
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    const lenis = lenisRef.current;
    lenis?.stop();
    return () => {
      lenis?.start();
      if (dialog.open && typeof dialog.close === 'function') dialog.close();
    };
  }, [lenisRef]);

  const go = useCallback(
    (/** @type {number} */ step) => onIndex((index + step + total) % total, step),
    [index, total, onIndex],
  );

  /** Points the zoom at the pointer (percent of the stage). */
  const aim = (/** @type {import('react').PointerEvent | import('react').MouseEvent} */ event) => {
    const el = zoomRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    el.style.transformOrigin = `${Math.min(100, Math.max(0, x)).toFixed(1)}% ${Math.min(100, Math.max(0, y)).toFixed(1)}%`;
  };

  const onKeyDown = (/** @type {import('react').KeyboardEvent} */ event) => {
    if (event.key === '+' || event.key === '=') setZoomed(true);
    else if (event.key === '-' || event.key === '0') setZoomed(false);
    else {
      const move = total > 1 ? pageKey(event.key, index, total, dir) : null;
      if (!move) return;
      onIndex(move.next, move.direction);
    }
    event.preventDefault();
  };

  const onPointerDown = (/** @type {import('react').PointerEvent} */ event) => {
    if (zoomed || event.pointerType === 'mouse') return;
    swipe.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
  };
  const onPointerUp = (/** @type {import('react').PointerEvent} */ event) => {
    const start = swipe.current;
    swipe.current = null;
    if (!start || start.id !== event.pointerId || total < 2) return;
    const dx = event.clientX - start.x;
    if (Math.abs(dx) < SWIPE || Math.abs(dx) < Math.abs(event.clientY - start.y)) return;
    // Swiping toward the reading start brings the next image.
    const towardStart = dir === 'rtl' ? dx > 0 : dx < 0;
    go(towardStart ? 1 : -1);
  };

  return (
    <dialog
      ref={ref}
      className="lightbox"
      aria-label={t('caseStudy.lightbox.label')}
      onKeyDown={onKeyDown}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === event.currentTarget && onClose()}
      data-lenis-prevent
    >
      <figure className="lightbox__figure">
        <div
          className="lightbox__stage"
          data-zoomed={zoomed ? 'true' : undefined}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            swipe.current = null;
          }}
          onPointerMove={(event) => zoomed && aim(event)}
          onDoubleClick={(event) => {
            aim(event);
            setZoomed(!zoomed);
          }}
        >
          <div
            ref={zoomRef}
            className="lightbox__zoom"
            style={{ transform: zoomed ? `scale(${ZOOM})` : undefined }}
          >
            <AnimatePresence initial={false} custom={direction} mode="popLayout">
              <m.img
                key={current.image}
                src={current.image}
                alt={current.alt}
                width={MEDIA_WIDTH}
                height={MEDIA_HEIGHT}
                className="lightbox__image"
                draggable={false}
                custom={direction}
                variants={SLIDE}
                initial="enter"
                animate="center"
                exit="exit"
              />
            </AnimatePresence>
          </div>
        </div>
        <figcaption className="lightbox__caption">
          {total > 1 && (
            <span className="lightbox__count" dir="ltr" aria-live="polite">
              {t('caseStudy.lightbox.counter', { index: index + 1, total })}
            </span>
          )}
          <span>{current.alt}</span>
        </figcaption>
      </figure>
      {total > 1 && (
        <>
          <button
            type="button"
            className="lightbox__nav lightbox__nav--prev"
            onClick={() => go(-1)}
            aria-label={t('caseStudy.lightbox.prev')}
          >
            <LineIcon name={dir === 'rtl' ? 'chevron-right' : 'chevron-left'} />
          </button>
          <button
            type="button"
            className="lightbox__nav lightbox__nav--next"
            onClick={() => go(1)}
            aria-label={t('caseStudy.lightbox.next')}
          >
            <LineIcon name={dir === 'rtl' ? 'chevron-left' : 'chevron-right'} />
          </button>
        </>
      )}
      <div className="lightbox__tools">
        <button
          type="button"
          className="lightbox__tool"
          onClick={() => setZoomed(!zoomed)}
          aria-pressed={zoomed}
          aria-label={t('caseStudy.lightbox.zoom')}
        >
          <LineIcon name={zoomed ? 'zoom-out' : 'zoom-in'} />
        </button>
        <button
          type="button"
          className="lightbox__tool"
          onClick={onClose}
          aria-label={t('caseStudy.lightbox.close')}
          autoFocus
        >
          <LineIcon name="x" />
        </button>
      </div>
    </dialog>
  );
}

/**
 * Keeps the active thumbnail inside the strip's visible range by scrolling
 * the strip only (never the page), in both reading directions.
 * @param {HTMLElement | null} strip
 * @param {HTMLElement | null | undefined} thumb
 * @param {boolean} smooth
 */
function revealThumb(strip, thumb, smooth) {
  if (!strip || !thumb) return;
  const box = strip.getBoundingClientRect();
  const item = thumb.getBoundingClientRect();
  const pad = 12;
  let delta = 0;
  if (item.left < box.left + pad) delta = item.left - box.left - pad;
  else if (item.right > box.right - pad) delta = item.right - box.right + pad;
  if (delta) strip.scrollBy({ left: delta, behavior: smooth ? 'smooth' : 'auto' });
}

/**
 * Case-study gallery, like a product page in a store: one large main image
 * (the shared `MediaFrame`, whole and uncropped) above a strip of small
 * square thumbnails. The active thumbnail is framed in Ember, a click shows
 * it in the main image, arrows step previous/next, and a counter reads
 * "3 / 20". Any number of images: the strip scrolls sideways and follows the
 * active one. Clicking the main image opens the full-screen lightbox.
 *
 * - One image: the main image alone (no strip, arrows or counter).
 * - The strip is a list of buttons; the active one is `aria-current`. It is a
 *   single tab stop (roving tabindex): arrows (reading direction) and
 *   Home/End move inside it.
 * - Prerendered with the first image active, so hydration matches.
 *
 * @param {{ images: Array<{ image: string, alt: string }>, title?: string }} props
 */
export function Gallery({ images, title = '' }) {
  const { t } = useTranslation();
  const { dir } = useLocale();
  const [active, setActive] = useState(0);
  const [viewer, setViewer] = useState({ open: false, direction: 1 });
  const stageRef = useRef(/** @type {HTMLButtonElement | null} */ (null));
  const stripRef = useRef(/** @type {HTMLUListElement | null} */ (null));
  const thumbs = useRef(/** @type {Array<HTMLButtonElement | null>} */ ([]));
  const moved = useRef(false);
  const total = images.length;
  const index = Math.min(active, Math.max(total - 1, 0));
  const current = images[index];

  // Follow the active thumbnail (not on the first render: nothing moved yet).
  useEffect(() => {
    if (!moved.current) return;
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    revealThumb(stripRef.current, thumbs.current[index], smooth);
  }, [index]);

  const show = useCallback((/** @type {number} */ next) => {
    moved.current = true;
    setActive(next);
  }, []);
  const step = (/** @type {number} */ delta) => show((index + delta + total) % total);

  const onIndex = useCallback(
    (/** @type {number} */ next, /** @type {number} */ direction) => {
      show(next);
      setViewer({ open: true, direction });
    },
    [show],
  );
  const close = useCallback(() => {
    setViewer((v) => ({ ...v, open: false }));
    // Return focus to the main image that opened the viewer.
    requestAnimationFrame(() => stageRef.current?.focus());
  }, []);

  const onStripKey = (/** @type {import('react').KeyboardEvent} */ event) => {
    const move = pageKey(event.key, index, total, dir);
    if (!move) return;
    event.preventDefault();
    show(move.next);
    thumbs.current[move.next]?.focus();
  };

  if (!current) return null;

  return (
    <div className="gallery" data-count={total}>
      <button
        ref={stageRef}
        type="button"
        className="gallery__stage"
        onClick={() => setViewer({ open: true, direction: 1 })}
        aria-label={t('caseStudy.openViewer', { alt: current.alt })}
        aria-haspopup="dialog"
      >
        <MediaFrame key={current.image} src={current.image} alt={current.alt} variant="stage" />
        <span className="gallery__expand" aria-hidden="true">
          <LineIcon name="expand" />
        </span>
      </button>

      {total > 1 && (
        <div className="gallery__bar">
          <button
            type="button"
            className="gallery__step"
            onClick={() => step(-1)}
            aria-label={t('caseStudy.lightbox.prev')}
          >
            <LineIcon name={dir === 'rtl' ? 'chevron-right' : 'chevron-left'} />
          </button>
          <ul
            ref={stripRef}
            className="gallery__strip"
            aria-label={t('caseStudy.thumbnails', { title })}
            onKeyDown={onStripKey}
          >
            {images.map((item, i) => (
              <li key={item.image} className="gallery__cell">
                <button
                  ref={(el) => {
                    thumbs.current[i] = el;
                  }}
                  type="button"
                  className="gallery__thumb"
                  onClick={() => show(i)}
                  aria-current={i === index ? 'true' : undefined}
                  aria-label={t('caseStudy.showImage', { index: i + 1, total })}
                  tabIndex={i === index ? 0 : -1}
                >
                  <img
                    src={item.image}
                    alt=""
                    width={120}
                    height={120}
                    loading="lazy"
                    decoding="async"
                  />
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="gallery__step"
            onClick={() => step(1)}
            aria-label={t('caseStudy.lightbox.next')}
          >
            <LineIcon name={dir === 'rtl' ? 'chevron-left' : 'chevron-right'} />
          </button>
          <p className="gallery__count" dir="ltr" aria-live="polite">
            {t('caseStudy.lightbox.counter', { index: index + 1, total })}
          </p>
        </div>
      )}

      {viewer.open && (
        <Lightbox
          images={images}
          index={index}
          direction={viewer.direction}
          onIndex={onIndex}
          onClose={close}
        />
      )}
    </div>
  );
}
