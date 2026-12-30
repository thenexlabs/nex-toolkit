import * as React from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Field, Input } from "./Input";

describe("Input aria-invalid precedence (NB-012)", () => {
  it("invalid wins over an explicit aria-invalid={false}", () => {
    render(<Input aria-label="k" invalid aria-invalid={false} />);
    expect(screen.getByLabelText("k").getAttribute("aria-invalid")).toBe("true");
  });

  it("invalid wins over an explicit aria-invalid={undefined}", () => {
    render(<Input aria-label="k" invalid aria-invalid={undefined} />);
    expect(screen.getByLabelText("k").getAttribute("aria-invalid")).toBe("true");
  });

  it("passes a consumer's aria-invalid through when invalid is not set", () => {
    render(<Input aria-label="k" aria-invalid="grammar" />);
    expect(screen.getByLabelText("k").getAttribute("aria-invalid")).toBe("grammar");
  });

  it("omits aria-invalid when the input is valid", () => {
    render(<Input aria-label="k" />);
    expect(screen.getByLabelText("k").hasAttribute("aria-invalid")).toBe(false);
  });
});

it("keeps the control's own description with and without a Field message", () => {
  const field = (error?: string) => (
    <>
      <span id="policy">Eight characters minimum</span>
      <Field label="Code" error={error}><Input aria-describedby="policy" /></Field>
    </>
  );
  const { rerender } = render(field());
  screen.getByRole("textbox", { description: "Eight characters minimum" });
  rerender(field("Too short"));
  screen.getByRole("textbox", { description: "Eight characters minimum Too short" });
});

it("does not repeat a Field message already referenced by the control", () => {
  render(<Field label="Code" hint="Keep it safe"><Input id="code" aria-describedby="code-msg" /></Field>);
  expect(screen.getByRole("textbox").getAttribute("aria-describedby")).toBe("code-msg");
});
