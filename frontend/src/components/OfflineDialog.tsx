import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import Modal from "./Modal";
import { isReadyOffline, offlineSupported, prepareOffline } from "../lib/offline";

export default function OfflineDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const [state, setState] = useState<"checking" | "idle" | "busy" | "ready" | "error" | "unsupported">(offlineSupported() ? "checking" : "unsupported");
  const [progress, setProgress] = useState({ done: 0, total: 1 });
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    if (state === "checking") void isReadyOffline().then((ok) => setState(ok ? "ready" : "idle"));
    return () => abort.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const start = async () => {
    setState("busy");
    abort.current = new AbortController();
    try {
      await prepareOffline((done, total) => setProgress({ done, total }), abort.current.signal);
      setState("ready");
    } catch {
      if (!abort.current.signal.aborted) setState("error");
    }
  };

  const pct = Math.min(100, Math.round((progress.done / Math.max(1, progress.total)) * 100));
  return (
    <Modal title={`📥 ${t("offline.title")}`} onClose={onClose}>
      <p className="mb-3">{t("offline.text")}</p>
      {state === "unsupported" && <p className="font-bold">{t("offline.unsupported")}</p>}
      {state === "checking" && <p role="status">⏳ {t("common.loading")}</p>}
      {state === "ready" && (
        <p className="rounded-xl p-3 font-bold" style={{ background: "var(--success-bg)" }} role="status" data-testid="offline-ready">
          ✅ {t("offline.ready")}
        </p>
      )}
      {state === "error" && (
        <p className="mb-3 font-bold" style={{ color: "var(--danger)" }} role="alert">
          {t("offline.failed")}
        </p>
      )}
      {state === "busy" && (
        <div role="status" data-testid="offline-progress">
          <div className="mb-2">{t("offline.downloading", { percent: pct, mb: Math.round(progress.total / 1e6) })}</div>
          <div className="h-3 overflow-hidden rounded-full" style={{ background: "var(--surface-2)" }}>
            <div className="h-full rounded-full transition-all" style={{ background: "var(--brand-sky)", width: `${pct}%` }} />
          </div>
        </div>
      )}
      <div className="mt-4 flex justify-end gap-2">
        <button className="btn" onClick={onClose}>
          {t("common.close")}
        </button>
        {(state === "idle" || state === "error") && (
          <button className="btn btn-primary" onClick={() => void start()} data-testid="offline-start">
            📥 {t("offline.start")}
          </button>
        )}
      </div>
    </Modal>
  );
}
