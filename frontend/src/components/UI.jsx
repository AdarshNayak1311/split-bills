import { useState, useRef, useLayoutEffect } from "react";
import { Layers, LoaderCircle, X } from "lucide-react";
import { message } from "../api";

export function Brand() {
  return (
    <div className="flex items-center gap-2 font-bold text-xl tracking-tight">
      <span className="rounded-xl bg-emerald-600 p-2 text-white">
        <Layers />
      </span>
      Split Bills
    </div>
  );
}
export function Avatar({ name }) {
  const colors = {
    A: "bg-teal-100 text-teal-800",
    P: "bg-amber-100 text-amber-900",
  };
  return (
    <span
      aria-hidden
      className={
        "inline-grid shrink-0 size-9 place-items-center rounded-full text-xs font-bold " +
        (name.startsWith("Muskan")
          ? "bg-violet-100 text-violet-800"
          : colors[name[0]] || "bg-slate-100")
      }
    >
      {name
        .split(" ")
        .map((word) => word[0])
        .slice(0, 2)
        .join("")}
    </span>
  );
}
export function Notice({ error, children }) {
  if (!error && !children) return null;
  return (
    <div
      role={error ? "alert" : "status"}
      className={
        "rounded-xl px-4 py-3 text-sm " +
        (error ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-800")
      }
    >
      {error || children}
    </div>
  );
}
export function Loading() {
  return (
    <p role="status" className="flex items-center gap-2 py-4">
      <LoaderCircle className="animate-spin" />
      Loading…
    </p>
  );
}
export function Form({ submit, title, children, disabled = false }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function send(event) {
    event.preventDefault();
    if (busy || disabled) return;
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      await submit(data);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={send} className="space-y-5">
      <fieldset disabled={busy} className="space-y-4 min-w-0">
        {children}
      </fieldset>
      <Notice error={error} />
      <button disabled={busy || disabled} className="primary w-full">
        {busy ? (
          <>
            <LoaderCircle className="animate-spin" />
            Please wait…
          </>
        ) : (
          title
        )}
      </button>
    </form>
  );
}
export function Modal({ title, close, children }) {
  const ref = useRef();
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    dialog.querySelector("input,select")?.focus();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="modal-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!ref.current.querySelector("fieldset:disabled")) close();
      }}
    >
      <div className="row mb-6">
        <h2 id="modal-title">{title}</h2>
        <button
          type="button"
          className="p-2"
          aria-label="Close"
          onClick={() => {
            if (!ref.current.querySelector("fieldset:disabled")) close();
          }}
        >
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
