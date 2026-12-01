import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// "server-only" throws when imported outside a server bundle; tests run in jsdom.
vi.mock("server-only", () => ({}));

afterEach(() => {
  cleanup();
});

// jsdom does not implement the dialog methods; these follow the browser behaviour
// the components rely on: the `open` attribute and the `close` event.
HTMLDialogElement.prototype.showModal = function showModal() {
  this.setAttribute("open", "");
};
HTMLDialogElement.prototype.close = function close() {
  this.removeAttribute("open");
  this.dispatchEvent(new Event("close"));
};
// jsdom has no calendar to open; tests check that it is requested.
HTMLInputElement.prototype.showPicker = vi.fn();
