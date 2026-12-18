import * as React from "react";
import { cn } from "../../lib/cn";
import { inputClasses } from "../input/Input";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "multiple" | "size"> {
  /** The choices. Or pass `<option>` / `<optgroup>` children instead. */
  options?: readonly SelectOption[];
  /** A first line shown while nothing is chosen ("Choose a role"). It cannot be chosen again once something is. */
  placeholder?: string;
  /** Error state: danger border + aria-invalid. */
  invalid?: boolean;
  /** Monospace, for IDs and versions. */
  mono?: boolean;
  /** Classes for the wrapper (width, margin). `className` styles the select itself. */
  wrapperClassName?: string;
}

/**
 * Select — pick one of a list, styled like `Input`. It is the platform's own select, so it is a listbox to every
 * screen reader, opens the native picker on a phone, works in a form and with `Field`, and needs no JavaScript to
 * open. Use it when the choices are too many or too long for SegmentedControl.
 */
export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { options, placeholder, invalid, mono, className, wrapperClassName, children, value, defaultValue, "aria-invalid": ariaInvalid, ...props },
  ref,
) {
  // With a placeholder and no value given, start on the placeholder rather than the first real option.
  const start = placeholder !== undefined && value === undefined && defaultValue === undefined ? "" : defaultValue;
  return (
    <div className={cn("relative w-full", wrapperClassName)}>
      <select
        ref={ref}
        value={value}
        defaultValue={start}
        className={cn(
          inputClasses,
          "cursor-pointer appearance-none truncate pr-9",
          "[&>option]:bg-raised [&>option]:text-fg [&>optgroup]:bg-raised [&>optgroup]:text-fg-muted",
          // The placeholder line reads as a hint, like an Input's placeholder, controlled or not.
          "[&:has(>option[disabled]:checked)]:text-fg-subtle",
          mono && "font-mono",
          className,
        )}
        {...props}
        // After the spread: `invalid` must always win over an explicit aria-invalid.
        aria-invalid={invalid || ariaInvalid || undefined}
      >
        {placeholder !== undefined ? (
          <option value="" disabled>
            {placeholder}
          </option>
        ) : null}
        {options?.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
        {children}
      </select>
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-fg-subtle"
      >
        <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
});
