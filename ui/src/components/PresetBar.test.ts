// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PresetBar } from './PresetBar';
import { ToastProvider } from './Toast';
import { HELP } from './helpText';
import type { PresetInfo } from '../types/chain';

// dnd-kit subclasses ResizeObserver at module load, which jsdom lacks. The
// list never resizes here, so an inert stand-in is enough.
vi.hoisted(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

// React only flushes act() work synchronously when told it is under test.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const presets: PresetInfo[] = [
  { id: 'user:crunch', name: 'Crunch', factory: false },
  { id: 'factory:clean', name: 'Clean', factory: true },
];

let root: Root | null = null;
let container: HTMLDivElement;
let onRename: ReturnType<typeof vi.fn>;
let onRefresh: ReturnType<typeof vi.fn>;
let onSave: ReturnType<typeof vi.fn>;

const byHelp = (text: string) => container.querySelector<HTMLElement>(`[data-help="${text}"]`)!;
const searchBox = () => container.querySelector('input[placeholder="Search presets"]');
const renameBox = () => container.querySelector<HTMLInputElement>('input[value="Crunch"]');

function key(target: Element, k: string) {
  act(() => {
    target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
  });
}

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  onRename = vi.fn();
  onRefresh = vi.fn();
  onSave = vi.fn();
  root = createRoot(container);
  act(() =>
    root!.render(
      createElement(ToastProvider, {
        bottom: 0,
        children: createElement(PresetBar, {
          active: null,
          presets,
          onRefresh,
          atDefault: true,
          onSave,
          onLoad: () => {},
          onRename,
          onDelete: () => {},
          onMove: () => {},
          onReset: () => {},
        }),
      })
    )
  );
  // Open the browser, then start renaming the user preset.
  act(() => byHelp(HELP.presetBrowse).click());
  act(() => byHelp(HELP.presetRename).click());
});

afterEach(() => {
  act(() => root?.unmount());
  root = null;
  container.remove();
});

describe('PresetBar inline rename', () => {
  // The browser closes on Escape through a document-level listener, so an
  // Escape meant for the rename field used to bubble on and close the whole
  // browser along with the rename.
  it('cancels only the rename on Escape and leaves the browser open', () => {
    const input = renameBox();
    expect(input).not.toBeNull();

    key(input!, 'Escape');

    expect(renameBox()).toBeNull();
    expect(searchBox()).not.toBeNull();
    expect(onRename).not.toHaveBeenCalled();
  });

  it('still closes the browser on an Escape from elsewhere in it', () => {
    key(renameBox()!, 'Escape');
    key(searchBox()!, 'Escape');
    expect(searchBox()).toBeNull();
  });

  // Icon-only row actions repeat on every row, so each names its preset.
  it('names the icon buttons for screen readers', () => {
    key(renameBox()!, 'Escape');
    const labels = [...container.querySelectorAll('button[aria-label]')].map((b) =>
      b.getAttribute('aria-label')
    );
    expect(labels).toEqual(
      expect.arrayContaining([
        'Previous Preset',
        'Next Preset',
        'Save Preset',
        'Rename Crunch',
        'Delete Crunch',
      ])
    );
  });

  it('commits on Enter', () => {
    key(renameBox()!, 'Enter');
    expect(onRename).toHaveBeenCalledWith('user:crunch', 'Crunch');
    expect(searchBox()).not.toBeNull();
  });
});

describe('PresetBar browser', () => {
  it('re-reads the list as it opens', () => {
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });
});

describe('PresetBar save', () => {
  const nameBox = () => container.querySelector<HTMLInputElement>('input[placeholder="Name"]');
  const save = async (result: { id: string; name: string } | null) => {
    onSave.mockResolvedValue(result);
    act(() => byHelp(HELP.presetSave).click());
    const input = nameBox()!;
    act(() => {
      // React tracks the value through the native setter.
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(
        input,
        'Lead'
      );
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => key(input, 'Enter'));
    expect(onSave).toHaveBeenCalledWith('Lead');
  };

  it('closes and confirms once saved', async () => {
    await save({ id: 'user:lead', name: 'Lead' });
    expect(nameBox()).toBeNull();
    expect(container.textContent).toContain('Preset Saved');
  });

  // A failed save used to close the popover exactly like a successful one.
  it('stays open with the name and says so when the save fails', async () => {
    await save(null);
    expect(nameBox()?.value).toBe('Lead');
    expect(container.textContent).toContain("Couldn't save the preset");
  });
});
