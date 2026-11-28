import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';

import { renderWithProviders } from '@/test/renderWithProviders';
import { Gallery } from './Gallery';

const IMAGES = Array.from({ length: 20 }, (_, i) => ({
  image: `/screen-${i + 1}.webp`,
  alt: `Screen ${i + 1}`,
}));
const THREE = IMAGES.slice(0, 3);

beforeAll(() => {
  // jsdom has no modal dialogs: emulate the open/close state.
  const proto = HTMLDialogElement.prototype;
  proto.showModal = function showModal() {
    this.setAttribute('open', '');
  };
  proto.close = function close() {
    this.removeAttribute('open');
  };
  // jsdom does not scroll: the strip's follow-the-active logic only needs the call.
  Element.prototype.scrollBy = function scrollBy() {};
});

/** The main image's button (opens the viewer). */
const stage = () => screen.getByRole('button', { name: /^View full screen:/ });

describe('Gallery (main image + thumbnails)', () => {
  it('shows the first image large, a thumbnail list and a counter', () => {
    renderWithProviders(<Gallery images={IMAGES} title="Demo" />, { initialEntries: ['/en'] });

    expect(stage()).toHaveAccessibleName('View full screen: Screen 1');
    const strip = screen.getByRole('list', { name: 'Thumbnails: Demo' });
    const thumbs = within(strip).getAllByRole('button');
    expect(thumbs).toHaveLength(20);
    expect(thumbs[0]).toHaveAttribute('aria-current', 'true');
    expect(thumbs[1]).not.toHaveAttribute('aria-current');
    expect(screen.getByText('1 / 20')).toBeInTheDocument();
    // Thumbnails load lazily and decode off the main thread.
    const img = /** @type {HTMLImageElement} */ (thumbs[5].querySelector('img'));
    expect(img).toHaveAttribute('loading', 'lazy');
    expect(img).toHaveAttribute('decoding', 'async');
    // The main image is shown whole: the media frame, never a cropped <img>.
    expect(stage().querySelector('.media .media__img')).toHaveAttribute('alt', 'Screen 1');
  });

  it('a thumbnail click and the arrows change the main image', async () => {
    const { user } = renderWithProviders(<Gallery images={IMAGES} />, { initialEntries: ['/en'] });
    const thumbs = within(screen.getByRole('list')).getAllByRole('button');

    await user.click(thumbs[2]);
    expect(thumbs[2]).toHaveAttribute('aria-current', 'true');
    expect(stage()).toHaveAccessibleName('View full screen: Screen 3');
    expect(screen.getByText('3 / 20')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Next image' }));
    expect(screen.getByText('4 / 20')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Previous image' }));
    await user.click(screen.getByRole('button', { name: 'Previous image' }));
    expect(screen.getByText('2 / 20')).toBeInTheDocument();
  });

  it('the strip is one tab stop; arrows (reading direction) and Home/End move in it', async () => {
    const { user } = renderWithProviders(<Gallery images={THREE} />, { initialEntries: ['/'] });
    const thumbs = within(screen.getByRole('list')).getAllByRole('button');
    expect(thumbs.map((b) => b.tabIndex)).toEqual([0, -1, -1]);

    thumbs[0].focus();
    await user.keyboard('{ArrowLeft}'); // RTL: left is forward
    expect(thumbs[1]).toHaveFocus();
    expect(thumbs[1]).toHaveAttribute('aria-current', 'true');
    await user.keyboard('{End}');
    expect(thumbs[2]).toHaveFocus();
    await user.keyboard('{Home}');
    expect(thumbs[0]).toHaveFocus();
  });

  it('one image: no strip, arrows or counter', () => {
    renderWithProviders(<Gallery images={IMAGES.slice(0, 1)} />, { initialEntries: ['/en'] });
    expect(stage()).toBeInTheDocument();
    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Next image' })).toBeNull();
    expect(screen.queryByText('1 / 1')).toBeNull();
  });

  it('no images: nothing at all', () => {
    const { container } = renderWithProviders(<Gallery images={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('Gallery lightbox', () => {
  it('opens from the main image, pages with the keys and returns focus on Esc', async () => {
    const { user } = renderWithProviders(<Gallery images={THREE} />, { initialEntries: ['/en'] });
    const opener = stage();
    await user.click(opener);

    const dialog = await screen.findByRole('dialog', { name: 'Image viewer' });
    expect(within(dialog).getByText('1 / 3')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Close' })).toHaveFocus();

    fireEvent.keyDown(dialog, { key: 'ArrowRight' });
    expect(within(dialog).getByText('2 / 3')).toBeInTheDocument();
    fireEvent.keyDown(dialog, { key: 'End' });
    expect(within(dialog).getByText('3 / 3')).toBeInTheDocument();
    fireEvent.keyDown(dialog, { key: 'ArrowRight' }); // wraps around
    expect(within(dialog).getByText('1 / 3')).toBeInTheDocument();
    fireEvent.keyDown(dialog, { key: 'Home' });
    expect(within(dialog).getByText('1 / 3')).toBeInTheDocument();

    fireEvent(dialog, new Event('cancel', { cancelable: true })); // what Esc fires
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(opener).toHaveFocus());
  });

  it('follows the reading direction in Arabic and keeps the gallery in step', async () => {
    const { user } = renderWithProviders(<Gallery images={THREE} />, { initialEntries: ['/'] });
    await user.click(screen.getByRole('button', { name: /^عرض بملء الشاشة/ }));
    const dialog = await screen.findByRole('dialog');

    fireEvent.keyDown(dialog, { key: 'ArrowLeft' });
    expect(within(dialog).getByText('2 / 3')).toBeInTheDocument();
    fireEvent.keyDown(dialog, { key: 'ArrowRight' });
    fireEvent.keyDown(dialog, { key: 'ArrowRight' });
    expect(within(dialog).getByText('3 / 3')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'إغلاق' }));
    const thumbs = within(screen.getByRole('list')).getAllByRole('button');
    expect(thumbs[2]).toHaveAttribute('aria-current', 'true');
  });

  it('a touch swipe pages and the zoom toggles', async () => {
    const { user } = renderWithProviders(<Gallery images={THREE} />, { initialEntries: ['/en'] });
    await user.click(stage());
    const dialog = await screen.findByRole('dialog');
    const stageEl = /** @type {HTMLElement} */ (dialog.querySelector('.lightbox__stage'));

    fireEvent.pointerDown(stageEl, {
      pointerType: 'touch',
      pointerId: 1,
      clientX: 300,
      clientY: 200,
    });
    fireEvent.pointerUp(stageEl, {
      pointerType: 'touch',
      pointerId: 1,
      clientX: 180,
      clientY: 205,
    });
    expect(within(dialog).getByText('2 / 3')).toBeInTheDocument();

    const zoom = within(dialog).getByRole('button', { name: 'Zoom' });
    await user.click(zoom);
    expect(zoom).toHaveAttribute('aria-pressed', 'true');
    expect(stageEl).toHaveAttribute('data-zoomed', 'true');
    // While zoomed a swipe does not page.
    fireEvent.pointerDown(stageEl, {
      pointerType: 'touch',
      pointerId: 2,
      clientX: 300,
      clientY: 200,
    });
    fireEvent.pointerUp(stageEl, {
      pointerType: 'touch',
      pointerId: 2,
      clientX: 100,
      clientY: 200,
    });
    expect(within(dialog).getByText('2 / 3')).toBeInTheDocument();
  });
});
