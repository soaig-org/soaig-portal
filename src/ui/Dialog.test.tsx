import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../i18n";
import { Dialog } from "./Dialog";
import { SecretDialog } from "./SecretDialog";

const INSIDE = { clientX: 150, clientY: 150 };
const OUTSIDE = { clientX: 10, clientY: 10 };

/** Presses the mouse at a place and releases it at another one. */
function press(from: typeof INSIDE, to = from) {
  const dialog = screen.getByRole("dialog");
  vi.spyOn(dialog, "getBoundingClientRect").mockReturnValue(new DOMRect(100, 100, 200, 100));
  fireEvent.mouseDown(dialog, from);
  fireEvent.click(dialog, to);
}

describe("a click beside a window", () => {
  it.each([
    ["closes it", OUTSIDE, OUTSIDE, 1],
    ["is not a click on its margin", INSIDE, INSIDE, 0],
    ["is not the end of a selection", INSIDE, OUTSIDE, 0],
  ])("%s", (_, from, to, times) => {
    const onClose = vi.fn();
    render(
      <Dialog title="Go to" onClose={onClose}>
        text
      </Dialog>,
    );
    press(from, to);
    expect(onClose).toHaveBeenCalledTimes(times);
  });

  it("does not lose a secret that is shown once", () => {
    const onClose = vi.fn();
    render(<SecretDialog title="Copy this key now" secret="s" onClose={onClose} />, {
      wrapper: I18nProvider,
    });
    press(OUTSIDE);
    expect(onClose).not.toHaveBeenCalled();
  });
});
