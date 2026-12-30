import * as React from "react";
import { Button } from "../button/Button";
import { Field, Input } from "../input/Input";
import { Modal, ModalContent, ModalDescription, ModalFooter, ModalHeader, ModalTitle } from "../modal/Modal";
import { cn } from "../../lib/cn";

export interface ConfirmOptions {
  title: string;
  body?: React.ReactNode;
  /** Say what the button does ("Delete task", "Run step"), never just "OK". Default "Continue", or "Close" for a notice. */
  confirmLabel?: string;
  cancelLabel?: string;
  /** Destructive: the confirm button is drawn as danger. */
  danger?: boolean;
  /** A result to acknowledge, not a question: one button, and `confirm` resolves true when it closes. */
  notice?: boolean;
  /** Colours the body of a notice: `danger` also announces it (role="alert"). */
  tone?: "neutral" | "success" | "danger";
  /**
   * For an action with no undo: the confirm button stays disabled until the person types `value` exactly (spaces
   * around it are ignored). `label` says what to type: "Type the workspace name to confirm".
   */
  typeToConfirm?: { label: string; value: string };
  /**
   * Run the action inside the dialog. While it runs the confirm button spins, Cancel is disabled and Escape and
   * outside clicks are ignored, so it cannot close mid-action. Resolve to nothing to close it (confirm resolves
   * true); resolve to a string to show that message and keep the dialog open for a retry. A rejection shows
   * `failureText`: never an error's own message, which may hold detail the person should not see.
   */
  action?: () => Promise<void | string>;
  /** Shown when `action` rejects. Default "That did not work. Nothing was changed; try again." */
  failureText?: string;
}

const bodyTone = { neutral: "text-fg-muted", success: "text-fg", danger: "text-danger-text" } as const;

/**
 * useConfirm — the kit's replacement for window.confirm and window.alert, drawn on Modal. Some embedded browsers
 * dismiss the native ones silently, and they cannot say what the button does.
 *
 *   const { confirm, dialog } = useConfirm();
 *   if (!(await confirm({ title: "Delete this task?", confirmLabel: "Delete task", danger: true }))) return;
 *   return <>{…}{dialog}</>;
 *
 * A second question replaces the first, which counts as cancelled; unmounting cancels too.
 */
export function useConfirm() {
  const [options, setOptions] = React.useState<ConfirmOptions | null>(null);
  const [open, setOpen] = React.useState(false);
  const [typed, setTyped] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const resolver = React.useRef<((ok: boolean) => void) | null>(null);

  const finish = React.useCallback((ok: boolean) => {
    resolver.current?.(ok);
    resolver.current = null;
    setOpen(false);
  }, []);

  const confirm = React.useCallback(
    (next: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        resolver.current?.(false);
        resolver.current = resolve;
        setOptions(next);
        setTyped("");
        setBusy(false);
        setError(null);
        setOpen(true);
      }),
    [],
  );
  const notify = React.useCallback(
    (next: Omit<ConfirmOptions, "notice" | "action" | "typeToConfirm">) =>
      confirm({ ...next, notice: true }).then(() => undefined),
    [confirm],
  );
  React.useEffect(() => () => {
    resolver.current?.(false);
    resolver.current = null;
  }, []);
  // The confirm button was disabled while the action ran, which drops focus: put it back for the retry.
  const confirmRef = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => {
    if (error && !busy) confirmRef.current?.focus();
  }, [error, busy]);

  const mustType = options?.notice ? undefined : options?.typeToConfirm;
  const typedOk = !mustType || (!!mustType.value && typed.trim() === mustType.value);

  const accept = async () => {
    if (!typedOk || busy) return;
    if (!options?.action || options.notice) return finish(true);
    // A different question can replace this one while the action is pending.
    const pending = resolver.current;
    setBusy(true);
    setError(null);
    try {
      const message = await options.action();
      if (resolver.current !== pending) return;
      if (typeof message === "string" && message) setError(message);
      else finish(true);
    } catch {
      if (resolver.current !== pending) return;
      setError(options.failureText ?? "That did not work. Nothing was changed; try again.");
    }
    setBusy(false);
  };
  const block = (event: Event) => {
    if (busy) event.preventDefault();
  };

  const tone = options?.tone ?? "neutral";
  const dialog = (
    <Modal open={open} onOpenChange={(next) => !next && !busy && finish(!!options?.notice)}>
      <ModalContent
        size="sm"
        showClose={false}
        aria-busy={busy || undefined}
        onEscapeKeyDown={block}
        onPointerDownOutside={block}
        onInteractOutside={block}
        {...(options?.body ? null : { "aria-describedby": undefined })}
      >
        <ModalHeader className="pr-0">
          <ModalTitle>{options?.title}</ModalTitle>
          {options?.body ? (
            <ModalDescription asChild>
              <div role={options.notice && tone === "danger" ? "alert" : undefined} className={cn("leading-relaxed", bodyTone[tone])}>
                {options.body}
              </div>
            </ModalDescription>
          ) : null}
        </ModalHeader>
        {mustType ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void accept();
            }}
          >
            <Field label={mustType.label}>
              <Input
                mono
                value={typed}
                disabled={busy}
                onChange={(event) => setTyped(event.target.value)}
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
              />
            </Field>
          </form>
        ) : null}
        {error ? (
          <p role="alert" className="text-sm text-danger-text">
            {error}
          </p>
        ) : null}
        <ModalFooter>
          {options?.notice ? null : (
            <Button variant="secondary" disabled={busy} onClick={() => finish(false)}>
              {options?.cancelLabel ?? "Cancel"}
            </Button>
          )}
          <Button
            ref={confirmRef}
            variant={options?.danger ? "danger" : "primary"}
            disabled={!typedOk}
            loading={busy}
            onClick={() => void accept()}
          >
            {options?.confirmLabel ?? (options?.notice ? "Close" : "Continue")}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );

  return { confirm, notify, dialog };
}

let host: ((options: ConfirmOptions) => Promise<boolean>) | null = null;

/**
 * ConfirmHost — mount once near the root (beside `<Toaster />`) so code outside a component (a hook, a store, an
 * event handler) can ask with `askConfirm` and `askNotice`.
 */
export function ConfirmHost() {
  const { confirm, dialog } = useConfirm();
  React.useEffect(() => {
    host = confirm;
    return () => {
      if (host === confirm) host = null;
    };
  }, [confirm]);
  return dialog;
}

/**
 * Asks in the mounted ConfirmHost. With no host (it should always be mounted) it falls back to the browser's own
 * dialog, so the question is never skipped; on the server it resolves false.
 */
export function askConfirm(options: ConfirmOptions): Promise<boolean> {
  if (host) return host(options);
  if (typeof window === "undefined") return Promise.resolve(false);
  if (options.notice) {
    window.alert(options.title);
    return Promise.resolve(true);
  }
  if (options.action) return Promise.resolve(false);
  if (options.typeToConfirm) {
    const { label, value } = options.typeToConfirm;
    return Promise.resolve(!!value && (window.prompt(`${options.title} ${label}:`) ?? "").trim() === value);
  }
  return Promise.resolve(window.confirm(options.title));
}

/** Shows a result to acknowledge in the mounted ConfirmHost. */
export function askNotice(options: Omit<ConfirmOptions, "notice" | "action" | "typeToConfirm">): Promise<void> {
  return askConfirm({ ...options, notice: true }).then(() => undefined);
}
