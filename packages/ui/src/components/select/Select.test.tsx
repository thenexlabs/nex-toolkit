import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { Field } from "../input/Input";
import { Select } from "./Select";

const roles = [{ value: "owner", label: "Owner" }, { value: "auditor", label: "Auditor" }];

describe("Select", () => {
  it("works inside Field: label, error and aria reach the select", () => {
    render(<Field label="Role" error="Choose a role"><Select options={roles} placeholder="Choose a role" /></Field>);
    const select = screen.getByRole("combobox", { name: "Role" }) as HTMLSelectElement;
    expect(select.getAttribute("aria-invalid")).toBe("true");
    expect(select.value).toBe("");
    expect(screen.getByRole("option", { name: "Choose a role" }).hasAttribute("disabled")).toBe(true);
  });

  it("reports changes and takes option children", () => {
    const onChange = vi.fn();
    render(
      <Select aria-label="Region" defaultValue="eu" onChange={(e) => onChange(e.target.value)}>
        <option value="us">US</option>
        <option value="eu">EU</option>
      </Select>,
    );
    const select = screen.getByRole("combobox", { name: "Region" }) as HTMLSelectElement;
    expect(select.value).toBe("eu");
    fireEvent.change(select, { target: { value: "us" } });
    expect(onChange).toHaveBeenCalledWith("us");
  });

  it("invalid wins over an explicit aria-invalid, and wrapperClassName sizes the wrapper", () => {
    const { container } = render(<Select aria-label="R" invalid aria-invalid={false} options={roles} wrapperClassName="w-48" />);
    expect(screen.getByRole("combobox").getAttribute("aria-invalid")).toBe("true");
    expect((container.firstChild as HTMLElement).className).toContain("w-48");
  });
});
