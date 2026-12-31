import * as React from "react";
import { expect, it } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Modal, ModalContent, ModalDescription, ModalTitle } from "./Modal";

it("returns focus to the opener after Escape without a ModalTrigger", async () => {
  function Example() {
    const [open, setOpen] = React.useState(false);
    return (
      <>
        <button onClick={() => setOpen(true)}>Edit</button>
        <Modal open={open} onOpenChange={setOpen}>
          <ModalContent aria-describedby={undefined}><ModalTitle>Details</ModalTitle></ModalContent>
        </Modal>
      </>
    );
  }
  render(<Example />);
  const opener = screen.getByRole("button", { name: "Edit" });
  opener.focus();
  fireEvent.click(opener);
  const close = screen.getByRole("button", { name: "Close" });
  expect(document.activeElement).toBe(close);
  fireEvent.keyDown(close, { key: "Escape" });
  expect(screen.queryByRole("dialog")).toBeNull();
  await waitFor(() => expect(document.activeElement).toBe(opener));
});

it("uses a custom content element and keeps the built-in close button inside it", () => {
  render(
    <Modal defaultOpen>
      <ModalContent asChild aria-describedby={undefined}>
        <section><ModalTitle>Details</ModalTitle></section>
      </ModalContent>
    </Modal>,
  );
  const dialog = screen.getByRole("dialog", { name: "Details" });
  expect(dialog.tagName).toBe("SECTION");
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("limits a long dialog to the viewport and lets its contents scroll", () => {
  render(
    <Modal defaultOpen>
      <ModalContent>
        <ModalTitle>Read and accept</ModalTitle>
        <ModalDescription>{"Please read this carefully. ".repeat(120)}</ModalDescription>
      </ModalContent>
    </Modal>,
  );
  const dialog = screen.getByRole("dialog");
  expect(dialog.className).toContain("max-h-[calc(100dvh-2rem)]");
  expect(dialog.classList.contains("overflow-y-auto")).toBe(true);
});

it("respects a caller that cancels focus return", async () => {
  let closed!: () => void;
  const onClose = new Promise<void>((done) => { closed = done; });
  const { rerender } = render(<button>Start</button>);
  const start = screen.getByRole("button");
  start.focus();
  rerender(
    <>
      <button>Start</button>
      <Modal defaultOpen>
        <ModalContent aria-describedby={undefined} onCloseAutoFocus={(event) => {
          event.preventDefault();
          closed();
        }}>
          <ModalTitle>Settings</ModalTitle>
        </ModalContent>
      </Modal>
    </>,
  );
  fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
  await onClose;
  await Promise.resolve();
  expect(document.activeElement).toBe(document.body);
});
