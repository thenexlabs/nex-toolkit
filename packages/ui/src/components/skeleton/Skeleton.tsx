import * as React from "react";
import { cn } from "../../lib/cn";

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  /** block (default): size it with classes (h-24, w-40). text: one line of body text. circle: an avatar or icon. */
  shape?: "block" | "text" | "circle";
}

const shapes = { block: "rounded-control", text: "h-4 w-full rounded-badge", circle: "size-8 rounded-pill" } as const;

/**
 * Skeleton — one placeholder shape, sized like the content that is loading, so nothing moves when it arrives.
 * Decorative (hidden from screen readers): put skeletons inside a `LoadingRegion`, which says what is loading.
 * The pulse stops under reduced motion.
 */
export function Skeleton({ shape = "block", className, ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      data-slot="skeleton"
      className={cn("animate-pulse bg-line motion-reduce:animate-none", shapes[shape], className)}
      {...props}
    />
  );
}

export interface SkeletonTextProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Number of lines (default 3). The last one is shorter, like a paragraph. */
  lines?: number;
}

/** A paragraph of placeholder lines. */
export function SkeletonText({ lines = 3, className, ...props }: SkeletonTextProps) {
  return (
    <div aria-hidden="true" className={cn("grid gap-2", className)} {...props}>
      {Array.from({ length: Math.max(1, lines) }, (_, index) => (
        <Skeleton key={index} shape="text" className={index === lines - 1 && lines > 1 ? "w-2/3" : undefined} />
      ))}
    </div>
  );
}

export interface LoadingRegionProps extends React.HTMLAttributes<HTMLDivElement> {
  /** What is loading, read once by screen readers: "Loading controls". */
  label: string;
}

/**
 * LoadingRegion — holds the skeletons while something loads. A busy status region: screen readers hear its label
 * once, never the shapes. Swap it for the content when it arrives (the content itself is not a live region, so a
 * long list is not read out):
 *
 *   {data ? <ControlList data={data} /> : (
 *     <LoadingRegion label="Loading controls"><SkeletonText lines={4} /></LoadingRegion>
 *   )}
 */
export function LoadingRegion({ label, className, children, ...props }: LoadingRegionProps) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className={className} {...props}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}
