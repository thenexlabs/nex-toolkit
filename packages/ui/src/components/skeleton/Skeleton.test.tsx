import * as React from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { LoadingRegion, Skeleton, SkeletonText } from "./Skeleton";

describe("Skeleton", () => {
  it("is decorative, pulses, and stops under reduced motion", () => {
    const { container } = render(<Skeleton className="h-24" />);
    const block = container.firstChild as HTMLElement;
    expect(block.getAttribute("aria-hidden")).toBe("true");
    expect(block.className).toContain("animate-pulse");
    expect(block.className).toContain("motion-reduce:animate-none");
    expect(block.className).toContain("h-24");
  });

  it("LoadingRegion is a busy status with one label, never the shapes", () => {
    render(<LoadingRegion label="Loading controls"><SkeletonText lines={4} /></LoadingRegion>);
    const region = screen.getByRole("status");
    expect(region.getAttribute("aria-busy")).toBe("true");
    expect(region.textContent).toBe("Loading controls");
    expect(region.querySelectorAll("[data-slot=skeleton]")).toHaveLength(4);
  });
});
