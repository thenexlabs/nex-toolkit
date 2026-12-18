import * as React from "react";
import { describe, expect, it } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { ConfirmHost, askConfirm, useConfirm, type ConfirmOptions } from "./ConfirmDialog";

let ask: (options: ConfirmOptions) => Promise<boolean> = async () => false;
function Harness() {
  const { confirm, dialog } = useConfirm();
  ask = confirm;
  return dialog;
}

describe("useConfirm", () => {
  it("resolves true on the named confirm button and false on Cancel", async () => {
    render(<Harness />);
    let result!: Promise<boolean>;
    act(() => { result = ask({ title: "Delete this task?", body: "It cannot be restored.", confirmLabel: "Delete task", danger: true }); });
    const dialog = screen.getByRole("dialog", { name: "Delete this task?" });
    expect(dialog.getAttribute("aria-describedby")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Delete task" }));
    await expect(result).resolves.toBe(true);

    act(() => { result = ask({ title: "Run step?" }); });
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await expect(result).resolves.toBe(false);
  });

  it("type-to-confirm keeps the button disabled until the value matches", async () => {
    render(<Harness />);
    let result!: Promise<boolean>;
    act(() => { result = ask({ title: "Delete workspace?", confirmLabel: "Delete", typeToConfirm: { label: "Type acme to confirm", value: "acme" } }); });
    const button = screen.getByRole("button", { name: "Delete" }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Type acme to confirm"), { target: { value: " acme " } });
    expect(button.disabled).toBe(false);
    fireEvent.click(button);
    await expect(result).resolves.toBe(true);
  });

  it("runs an action busy, shows a returned message, and closes on success", async () => {
    render(<Harness />);
    let release!: (value: void | string) => void;
    let result!: Promise<boolean>;
    act(() => {
      result = ask({ title: "Revoke key?", confirmLabel: "Revoke", action: () => new Promise((resolve) => { release = resolve; }) });
    });
    fireEvent.click(screen.getByRole("button", { name: "Revoke" }));
    expect((screen.getByRole("button", { name: "Cancel" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeNull();
    await act(async () => { release("The key is in use by a running scan."); });
    expect(screen.getByRole("alert").textContent).toBe("The key is in use by a running scan.");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Revoke" }));
    fireEvent.click(screen.getByRole("button", { name: "Revoke" }));
    await act(async () => { release(); });
    await expect(result).resolves.toBe(true);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("a rejected action shows the generic failure, never the error's message", async () => {
    render(<Harness />);
    act(() => { void ask({ title: "Sync?", action: () => Promise.reject(new Error("internal host db-7 refused")) }); });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Continue" })); });
    expect(screen.getByRole("alert").textContent).toContain("Nothing was changed");
    expect(screen.queryByText(/db-7/)).toBeNull();
  });

  it("askConfirm uses the mounted ConfirmHost", async () => {
    render(<ConfirmHost />);
    let result!: Promise<boolean>;
    act(() => { result = askConfirm({ title: "Disconnect GitHub?", confirmLabel: "Disconnect" }); });
    fireEvent.click(screen.getByRole("button", { name: "Disconnect" }));
    await expect(result).resolves.toBe(true);
  });
});
