import type { ReactElement } from "react";
import { act } from "@testing-library/react";
import { createRoot } from "react-dom/client";

let mounted: { root: ReturnType<typeof createRoot>; container: HTMLElement } | undefined;

// A scenario's steps run as separate tests, and the React Testing Library cleanup unmounts what render mounts after
// each one. A scenario that interacts across its steps mounts with this function instead, so the DOM stays in the
// document until the next call mounts its own element. Each call unmounts the element the call before it mounted.
/**
 * Mount an element into a container that stays in the document across the steps of one scenario.
 * @param {Readonly<ReactElement>} ui - The element to mount.
 * @returns {HTMLElement} The container the element is mounted into.
 */
export function mountAcrossSteps(ui: Readonly<ReactElement>): HTMLElement {
  if (mounted !== undefined) {
    const previous = mounted;
    act(() => {
      previous.root.unmount();
    });
    previous.container.remove();
  }
  const container = globalThis.document.createElement("div");
  globalThis.document.body.append(container);
  const root = createRoot(container);
  act(() => {
    root.render(ui);
  });
  mounted = { root, container };
  return container;
}
