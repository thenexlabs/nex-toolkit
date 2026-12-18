import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { TabPanel, Tabs } from "./Tabs";

const tabs = [
  { value: "modules", label: "Modules" },
  { value: "people", label: "People", disabled: true },
  { value: "reports", label: "Reports" },
] as const;

describe("Tabs", () => {
  it("is a labelled tablist wired to its panel, with one tab stop", () => {
    render(
      <>
        <Tabs id="t" label="Training views" tabs={tabs} value="reports" onValueChange={() => {}} />
        <TabPanel tabsId="t" value="reports">Body</TabPanel>
      </>,
    );
    screen.getByRole("tablist", { name: "Training views" });
    const reports = screen.getByRole("tab", { name: "Reports" });
    expect(reports.getAttribute("aria-selected")).toBe("true");
    expect(reports.tabIndex).toBe(0);
    expect(screen.getByRole("tab", { name: "Modules" }).tabIndex).toBe(-1);
    const panel = screen.getByRole("tabpanel", { name: "Reports" });
    expect(reports.getAttribute("aria-controls")).toBe(panel.id);
  });

  it("arrow keys, Home and End choose and focus, skipping disabled tabs", () => {
    const onValueChange = vi.fn();
    render(<Tabs id="t" label="Views" tabs={tabs} value="modules" onValueChange={onValueChange} />);
    const modules = screen.getByRole("tab", { name: "Modules" });
    fireEvent.keyDown(modules, { key: "ArrowRight" });
    expect(onValueChange).toHaveBeenLastCalledWith("reports");
    expect(document.activeElement).toBe(screen.getByRole("tab", { name: "Reports" }));
    fireEvent.keyDown(modules, { key: "ArrowLeft" });
    expect(onValueChange).toHaveBeenLastCalledWith("reports");
    fireEvent.keyDown(modules, { key: "End" });
    expect(onValueChange).toHaveBeenLastCalledWith("reports");
    fireEvent.keyDown(modules, { key: "Home" });
    expect(onValueChange).toHaveBeenLastCalledWith("modules");
  });

  it("keeps the row reachable when nothing is chosen", () => {
    render(<Tabs id="t" label="Views" tabs={tabs} value={"new" as string as "modules"} onValueChange={() => {}} />);
    expect(screen.getByRole("tab", { name: "Modules" }).tabIndex).toBe(0);
  });
});
