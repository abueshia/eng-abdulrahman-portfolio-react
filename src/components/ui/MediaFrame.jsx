import { forwardRef } from 'react';

import { cn } from '@/utils/cn';

/** Intrinsic size matching `--media-ratio` (16 / 10): reserves the box before decode. */
export const MEDIA_WIDTH = 1600;
export const MEDIA_HEIGHT = 1000;

/**
 * The one frame every project image sits in (case files, the case study's
 * cover, related projects, next case, the gallery's main image).
 *
 * - Fixed ratio and corners from `--media-ratio` / `--media-radius`, so the
 *   box is reserved before the image arrives (no layout shift) and every
 *   page shows the same shape.
 * - The image is never cropped (`object-fit: contain`): phone screenshots
 *   and odd ratios show whole. The empty bands are filled by the same image,
 *   blurred and dimmed behind it: same URL, so no extra request (the browser
 *   reuses the decoded image), decorative and hidden from assistive tech.
 * - No image (`src` null): a placeholder drawn in CSS (a window frame with
 *   skeleton lines), never an empty box. It carries the alt text as an
 *   accessible image when one is given.
 * - Loading: lazy and async by default; `priority` (the page's LCP image
 *   only) loads eagerly with `fetchpriority="high"`.
 *
 * The forwarded ref points at the frame: the View Transition morphs the
 * whole frame (same ratio on both pages), placeholder included.
 *
 * @typedef {Object} MediaFrameProps
 * @property {string | null | undefined} src
 * @property {string} [alt]          Empty for a decorative image (e.g. inside a labelled link).
 * @property {boolean} [priority]    The page's LCP image: eager + high fetch priority.
 * @property {'card' | 'cover' | 'thumb' | 'stage' | 'bare'} [variant]  Shadow/border treatment.
 * @property {string} [className]    Extra classes on the frame (layout only).
 * @property {import('react').CSSProperties} [style]  Frame style (e.g. `viewTransitionName`).
 * @property {Record<string, string | boolean | undefined>} [imgData]  `data-*` attributes for the main image.
 * @property {Record<string, string | boolean | undefined>} [frameData] `data-*` attributes for the frame.
 * @property {import('react').ReactNode} [children]  Overlays drawn above the image.
 */
export const MediaFrame = forwardRef(
  /**
   * @param {MediaFrameProps} props
   * @param {import('react').ForwardedRef<HTMLSpanElement>} ref
   */
  function MediaFrame(
    {
      src,
      alt = '',
      priority = false,
      variant = 'card',
      className,
      style,
      imgData,
      frameData,
      children,
    },
    ref,
  ) {
    const loading = priority ? 'eager' : 'lazy';
    return (
      <span
        ref={ref}
        className={cn('media', `media--${variant}`, className)}
        style={style}
        {...frameData}
      >
        {src ? (
          <>
            <img
              className="media__backdrop"
              src={src}
              alt=""
              aria-hidden="true"
              width={MEDIA_WIDTH}
              height={MEDIA_HEIGHT}
              loading={loading}
              decoding="async"
              data-media-backdrop
            />
            <img
              className="media__img"
              src={src}
              alt={alt}
              width={MEDIA_WIDTH}
              height={MEDIA_HEIGHT}
              loading={loading}
              decoding={priority ? 'auto' : 'async'}
              fetchPriority={priority ? 'high' : undefined}
              {...imgData}
            />
          </>
        ) : (
          <span
            className="media__placeholder"
            role={alt ? 'img' : undefined}
            aria-label={alt || undefined}
            aria-hidden={alt ? undefined : 'true'}
          >
            <span className="media__chrome" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="media__skeleton" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          </span>
        )}
        {children}
      </span>
    );
  },
);
