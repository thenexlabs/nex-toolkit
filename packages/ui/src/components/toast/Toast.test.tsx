import * as React from "react";
import { expect, it } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { Toaster, toast } from "./Toast";

it("wraps unbroken text so Dismiss stays in view and closes only that toast", () => {
  render(<Toaster />);
  const title = "T".repeat(150);
  act(() => {
    toast(title, { description: "D".repeat(150) });
    toast("Saved");
  });
  const viewport = within(screen.getByRole("region"));
  const text = viewport.getByText(title);
  expect(text.parentElement?.className).toContain("[overflow-wrap:anywhere]");
  fireEvent.click(within(text.closest("li")!).getByRole("button", { name: "Dismiss" }));
  expect(viewport.queryByText(title)).toBeNull();
  expect(viewport.getByText("Saved")).toBeTruthy();
  fireEvent.click(viewport.getByRole("button", { name: "Dismiss" }));
});
