// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GalleryBlock } from './GalleryBlock';
import { ToastProvider } from './Toast';
import { ChainActionsProvider, type ChainActions } from '../hooks/useChainActions';
import type { ToneBlock } from '../types/chain';

// dnd-kit subclasses ResizeObserver at module load, which jsdom lacks.
vi.hoisted(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  // Its pointer sensor does an instanceof check; jsdom lacks this one too.
  document.defaultView!.PointerEvent ??= class extends MouseEvent {} as typeof PointerEvent;
});
// Level visuals poll the native bridge; irrelevant here.
vi.mock('./BlockLed', () => ({ BlockLed: () => null, BlockEnergyBorder: () => null }));

// React only flushes act() work synchronously when told it is under test.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const block = {
  blockId: 'b1',
  kind: 'tone',
  tone: { id: 1, title: 'Tone', models: [] },
  loaded: true,
  loadFailed: false,
  modelLoading: false,
  params: { enabled: true },
} as unknown as ToneBlock;

let root: Root;
let container: HTMLDivElement;
let onOpen: ReturnType<typeof vi.fn>;

const tile = () => container.querySelector<HTMLElement>('.gallery-tile')!;
const menuOpen = () => document.querySelector('.tile-menu-item') !== null;
const fire = (target: Element, type: string, init: MouseEventInit = {}) =>
  act(() => {
    target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, ...init }));
  });
const leftClick = (target: Element) => {
  fire(target, 'pointerdown');
  fire(target, 'click');
};
const rightClick = (target: Element) => {
  fire(target, 'pointerdown', { button: 2 });
  fire(target, 'contextmenu', { button: 2 });
};

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  onOpen = vi.fn();
  root = createRoot(container);
  act(() =>
    root.render(
      createElement(ToastProvider, {
        bottom: 0,
        children: createElement(ChainActionsProvider, {
          value: { copyBlock: vi.fn() } as unknown as ChainActions,
          children: createElement(GalleryBlock, {
            block,
            index: 0,
            group: 'left',
            size: 208,
            onOpen,
          }),
        }),
      })
    )
  );
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe('GalleryBlock tile menu', () => {
  // Every right-click used to arm the ctrl-click guard, which then ate the
  // next real click on the tile, however much later it came.
  it('opens the block on the first click after the menu was dismissed', () => {
    rightClick(tile());
    expect(menuOpen()).toBe(true);
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    });
    expect(menuOpen()).toBe(false);
    leftClick(tile());
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('opens the block on the first click after a menu item was chosen', () => {
    rightClick(tile());
    leftClick(document.querySelector('.tile-menu-item')!);
    expect(onOpen).not.toHaveBeenCalled();
    leftClick(tile());
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('only closes the menu when the tile under it is clicked', () => {
    rightClick(tile());
    leftClick(tile());
    expect(menuOpen()).toBe(false);
    expect(onOpen).not.toHaveBeenCalled();
  });

  // macOS: one press fires contextmenu, then a click once released, by which
  // time ctrl may already be up.
  it('ignores the click a ctrl-click leaves behind', () => {
    fire(tile(), 'pointerdown', { ctrlKey: true });
    fire(tile(), 'contextmenu', { ctrlKey: true });
    fire(tile(), 'click');
    expect(onOpen).not.toHaveBeenCalled();
    expect(menuOpen()).toBe(true);
  });
});
