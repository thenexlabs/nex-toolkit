import * as React from "react";
import { cn } from "../../lib/cn";

export interface SwitchProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onChange" | "value" | "role" | "type"> {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  /**
   * Draws the state as words inside the track, so it reads without colour. Pass `false` to hide them, or your own
   * pair, for example `["Live", "Paused"]`. Default `["On", "Off"]`.
   */
  stateLabels?: readonly [React.ReactNode, React.ReactNode] | false;
  /**
   * A save is in flight: the switch shows the state it is going to, sets aria-busy and ignores clicks, but keeps
   * keyboard focus (aria-disabled, not disabled), so a screen reader does not lose its place.
   */
  loading?: boolean;
  /** sm 24px, md 32px (default). */
  size?: "sm" | "md";
}

const track = { sm: "h-6 min-w-11 px-0.5", md: "h-8 min-w-14 px-1" } as const;
const thumb = { sm: "size-4", md: "size-6" } as const;
const words = { sm: "text-xs px-1", md: "text-xs px-1.5" } as const;

/**
 * Switch — turns one setting on or off at once (no Save button). A button with role="switch" and aria-checked.
 * Give it a name: wrap it in `Field`, point a `<label htmlFor>` at it, or pass `aria-label`.
 * On is an accent track with an on-accent thumb; off is a sunk track. The state words keep it readable without colour.
 * For a choice that is submitted with a form, use a checkbox.
 */
export const Switch = React.forwardRef<HTMLButtonElement, SwitchProps>(function Switch(
  { checked, onCheckedChange, stateLabels = ["On", "Off"], loading = false, size = "md", disabled, className, onClick, ...props },
  ref,
) {
  const label = stateLabels === false ? null : checked ? stateLabels[0] : stateLabels[1];
  return (
    <button
      ref={ref}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-busy={loading || undefined}
      aria-disabled={loading || undefined}
      disabled={disabled}
      onClick={(event) => {
        if (loading) return;
        onClick?.(event);
        if (!event.defaultPrevented) onCheckedChange(!checked);
      }}
      className={cn(
        "group relative inline-flex shrink-0 items-center rounded-pill border font-mono font-semibold",
        "transition-[background-color,border-color,box-shadow] duration-fast ease-standard motion-reduce:transition-none",
        "focus-visible:outline-none focus-visible:shadow-focus",
        "disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-progress",
        checked ? "border-accent bg-accent text-on-accent" : "border-line-strong bg-sunken text-fg-muted shadow-well",
        checked ? "justify-end" : "justify-start",
        track[size],
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          "rounded-pill shadow-key transition-[background-color] duration-fast motion-reduce:transition-none",
          checked ? "order-2 bg-on-accent" : "order-1 bg-fg-muted",
          loading && "animate-pulse motion-reduce:animate-none",
          thumb[size],
        )}
      />
      {label === null ? null : (
        <span aria-hidden="true" className={cn("flex-1 text-center uppercase tracking-caps", checked ? "order-1" : "order-2", words[size])}>
          {label}
        </span>
      )}
    </button>
  );
});
