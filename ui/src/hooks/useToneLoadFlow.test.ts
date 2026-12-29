// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { useToneLoadFlow } from './useToneLoadFlow';

// React only flushes act() work synchronously when told it is under test.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// Pick a card, close the browser, click + on another slot: the first tone used
// to land there when its fetch finally resolved.
it('stops wanting a pick once the browser is closed', () => {
  let flow!: ReturnType<typeof useToneLoadFlow>;
  const Harness = () => {
    flow = useToneLoadFlow({
      actions: {} as Parameters<typeof useToneLoadFlow>[0]['actions'],
      stereoEnabled: false,
      requireConnection: (action) => void action(),
      setShowToneBrowser: vi.fn(),
    });
    return null;
  };
  const root = createRoot(document.createElement('div'));
  act(() => root.render(createElement(Harness)));

  const firstWanted = flow.beginPick();
  expect(firstWanted()).toBe(true);
  flow.clearPendingTargets();
  flow.handleAddModel('left', 'insert-2');
  const secondWanted = flow.beginPick();
  expect(firstWanted()).toBe(false);
  expect(secondWanted()).toBe(true);

  act(() => root.unmount());
});
