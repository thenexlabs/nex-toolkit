import * as React from "react";
import { cn } from "../../lib/cn";

export interface TabItem<T extends string = string> {
  value: T;
  label: React.ReactNode;
  disabled?: boolean;
}

export interface TabsProps<T extends string = string>
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue" | "role" | "id"> {
  /** Prefix for the tab and panel ids. Pass the same id to `TabPanel` / `tabPanelProps`. */
  id: string;
  /** Names the tablist for screen readers, for example "Training views". */
  label: string;
  tabs: readonly TabItem<T>[];
  value: T;
  onValueChange: (value: T) => void;
  /** sm 32px, md 40px (default). */
  size?: "sm" | "md";
}

const sizes = { sm: "px-2.5 py-1.5 text-xs", md: "px-3 py-2.5 text-sm" } as const;

// ARIA splits references at whitespace. Keep encoded values separate from literal ones like "a%20b".
const tabId = (id: string, value: string) =>
  /\s/.test(value) ? `${id}-tab:${value.replace(/[%\s]/g, encodeURIComponent)}` : `${id}-tab-${value}`;
const panelId = (id: string) => `${id}-panel`;

/**
 * Tabs — switch between panels of one work area. A tablist with roving focus: Tab reaches the chosen tab, the
 * arrow keys, Home and End move and choose (disabled tabs are skipped). The chosen tab is underlined in the accent
 * and its words are in the text colour; the row scrolls sideways when it does not fit. Not for moving between pages
 * (use links) or for filtering one list (use SegmentedControl). Render the panel with `TabPanel` or `tabPanelProps`.
 */
export function Tabs<T extends string>({
  id, label, tabs, value, onValueChange, size = "md", className, ...props
}: TabsProps<T>) {
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const enabled = tabs.map((tab, index) => (tab.disabled ? -1 : index)).filter((index) => index >= 0);
  const chosen = tabs.findIndex((tab) => tab.value === value && !tab.disabled);
  // With nothing chosen (for example while a new item is being made), the first enabled tab keeps the row reachable.
  const focusable = chosen >= 0 ? chosen : enabled[0];

  const move = (event: React.KeyboardEvent, index: number) => {
    if (!enabled.length) return;
    const at = enabled.indexOf(index);
    const target = {
      ArrowRight: enabled[(at + 1) % enabled.length],
      ArrowLeft: enabled[(at - 1 + enabled.length) % enabled.length],
      Home: enabled[0],
      End: enabled[enabled.length - 1],
    }[event.key];
    const tab = target === undefined ? undefined : tabs[target];
    if (target === undefined || !tab) return;
    event.preventDefault();
    onValueChange(tab.value);
    refs.current[target]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      aria-orientation="horizontal"
      // The padding keeps the focus ring inside the scrolling row, which would clip it.
      className={cn("flex gap-1 overflow-x-auto border-b border-line px-1 pt-1 [scrollbar-width:none]", className)}
      {...props}
    >
      {tabs.map((tab, index) => {
        const selected = index === chosen;
        return (
          <button
            key={tab.value}
            ref={(element) => {
              refs.current[index] = element;
            }}
            type="button"
            role="tab"
            id={tabId(id, tab.value)}
            aria-selected={selected}
            aria-controls={panelId(id)}
            disabled={tab.disabled}
            tabIndex={index === focusable ? 0 : -1}
            onClick={() => onValueChange(tab.value)}
            onKeyDown={(event) => move(event, index)}
            className={cn(
              "relative inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-control font-semibold",
              // The underline sits just above the row's hairline, drawn apart from the box so the focus ring stays a plain rectangle.
              "after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:transition-colors after:duration-fast",
              "transition-colors duration-fast ease-standard",
              "focus-visible:outline-none focus-visible:shadow-focus disabled:pointer-events-none disabled:opacity-50",
              "[&_svg]:size-4 [&_svg]:shrink-0",
              selected ? "text-fg after:bg-accent" : "text-fg-muted after:bg-transparent hover:text-fg hover:after:bg-line-strong",
              sizes[size],
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

/** Props for the panel the chosen tab controls: `<section {...tabPanelProps("training", view)}>`. */
export const tabPanelProps = (id: string, value: string) => ({
  role: "tabpanel" as const,
  id: panelId(id),
  "aria-labelledby": tabId(id, value),
  tabIndex: 0,
});

export interface TabPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The same id as the Tabs. */
  tabsId: string;
  /** The chosen tab's value. */
  value: string;
}

/** The panel the chosen tab shows. Focusable, so a keyboard user can reach a panel with nothing interactive in it. */
export function TabPanel({ tabsId, value, className, ...props }: TabPanelProps) {
  return (
    <div
      {...tabPanelProps(tabsId, value)}
      className={cn("rounded-control focus-visible:outline-none focus-visible:shadow-focus", className)}
      {...props}
    />
  );
}
