import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { Field } from "../input/Input";
import { Switch } from "./Switch";

describe("Switch", () => {
  it("is a named switch that reports the next state", () => {
    const onCheckedChange = vi.fn();
    render(<Field label="Autopilot"><Switch checked={false} onCheckedChange={onCheckedChange} /></Field>);
    const sw = screen.getByRole("switch", { name: "Autopilot" });
    expect(sw.getAttribute("aria-checked")).toBe("false");
    expect(sw.getAttribute("type")).toBe("button");
    expect(sw.textContent).toBe("Off");
    fireEvent.click(sw);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it("while loading stays focusable, busy, and ignores clicks", () => {
    const onCheckedChange = vi.fn();
    render(<Switch aria-label="Sync" checked loading onCheckedChange={onCheckedChange} />);
    const sw = screen.getByRole("switch", { name: "Sync" });
    expect(sw.hasAttribute("disabled")).toBe(false);
    expect(sw.getAttribute("aria-busy")).toBe("true");
    expect(sw.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(sw);
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it("takes custom state words or none", () => {
    const { rerender } = render(<Switch aria-label="Feed" checked stateLabels={["Live", "Paused"]} onCheckedChange={() => {}} />);
    expect(screen.getByRole("switch").textContent).toBe("Live");
    rerender(<Switch aria-label="Feed" checked stateLabels={false} onCheckedChange={() => {}} />);
    expect(screen.getByRole("switch").textContent).toBe("");
  });
});

it("ignores the caller's click handler while saving and resumes it afterwards", () => {
  const onClick = vi.fn();
  const props = { "aria-label": "Feed", checked: true, onClick, onCheckedChange: vi.fn() };
  const { rerender } = render(<Switch {...props} loading />);
  const control = screen.getByRole("switch");
  control.focus();
  fireEvent.click(control);
  expect(onClick).not.toHaveBeenCalled();
  rerender(<Switch {...props} />);
  expect(document.activeElement).toBe(control);
  fireEvent.click(control);
  expect(onClick).toHaveBeenCalledOnce();
  expect(props.onCheckedChange).toHaveBeenCalledWith(false);
});
