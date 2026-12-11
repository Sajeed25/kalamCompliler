import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import qrcode from "qrcode-generator";
import Modal from "./Modal";
import UiIcon from "./UiIcon";
import { api, ApiError } from "../lib/api";
import { embedHtml, embedUrl, shareLink } from "../lib/shareLink";
import { useServerConfig } from "../lib/serverConfig";
import { LANGUAGES, type LangId } from "../languages";

/** QR codes hold up to ~2,900 characters; longer links still work as links. */
const QR_MAX = 2000;

export function QrImage({ text, label }: { text: string; label: string }) {
  if (text.length > QR_MAX) return null;
  const qr = qrcode(0, text.length > 900 ? "L" : "M");
  qr.addData(text);
  qr.make();
  const size = qr.getModuleCount();
  const cell = Math.max(2, Math.floor(260 / (size + 8)));
  return (
    <img
      src={qr.createDataURL(cell, cell * 4)}
      alt={label}
      width={(size + 8) * cell}
      height={(size + 8) * cell}
      className="mx-auto rounded-xl bg-white"
      style={{ imageRendering: "pixelated" }}
      data-testid="share-qr"
    />
  );
}

/**
 * Share a program. With a classroom server: a short link stored on the server.
 * Without one (or if it fails): the code goes inside the link itself. Both come with a QR code
 * so a phone or tablet can open it with the camera.
 */
export default function ShareButton({ lang, code, compact }: { lang: LangId; code: string; compact?: boolean }) {
  const { t, i18n } = useTranslation();
  const server = useServerConfig();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [link, setLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const useServer = !!server?.share_enabled;
  const [embed, setEmbed] = useState<string | null>(null);
  const [embedCopied, setEmbedCopied] = useState(false);

  // The embed widget always carries the code itself, so it works on any website.
  useEffect(() => {
    if (!open) return;
    setEmbed(null);
    setEmbedCopied(false);
    void embedUrl(lang, code, i18n.language).then((url) => setEmbed(embedHtml(url, t("embed.label", { lang: LANGUAGES[lang].name }))));
  }, [open, lang, code, i18n.language, t]);

  const create = async () => {
    setBusy(true);
    setError(null);
    try {
      if (useServer) {
        try {
          const res = await api<{ slug: string }>("/api/shares", { body: { language: lang, code, title: title.trim() || null } });
          setLink(`${location.origin}${location.pathname}#/s/${res.slug}`);
          return;
        } catch (e) {
          if (e instanceof ApiError && e.status === 429) {
            setError(t("share.tooMany"));
            return;
          }
          // Server unavailable: fall back to a link that holds the code.
        }
      }
      setLink(await shareLink(lang, code));
    } catch {
      setError(t("share.failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        className={compact ? "btn btn-compact" : "btn"}
        data-testid="share-button"
        onClick={() => {
          setOpen(true);
          setLink(null);
          setCopied(false);
          setError(null);
          if (!useServer) void create();
        }}
      >
        {compact ? <UiIcon name="share" size={18} /> : <span aria-hidden="true">🔗</span>}
        <span className={compact ? "sr-only sm:not-sr-only" : undefined}>{t("toolbar.share")}</span>
      </button>
      {open && (
        <Modal title={`🔗 ${t("share.title")}`} onClose={() => setOpen(false)}>
          {!link ? (
            useServer ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void create();
                }}
              >
                <label className="mb-1 block font-bold" htmlFor="share-title">
                  {t("share.nameLabel")}
                </label>
                <input id="share-title" className="field" maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} />
                <p className="muted mt-3 text-[15px]">{t("share.help")}</p>
                {error && <p className="mt-2 font-bold" style={{ color: "var(--danger)" }}>{error}</p>}
                <div className="mt-4 flex justify-end gap-2">
                  <button type="submit" className="btn btn-primary" disabled={busy}>
                    {busy ? "⏳" : "🔗"} {t("share.create")}
                  </button>
                </div>
              </form>
            ) : (
              <p role="status">{error ?? "⏳ " + t("common.loading")}</p>
            )
          ) : (
            <div>
              <p className="mb-2 font-bold">{t("share.ready")}</p>
              <input className="field" dir="ltr" readOnly value={link} onFocus={(e) => e.target.select()} data-testid="share-link" />
              <div className="mt-3">
                <QrImage text={link} label={t("share.qr")} />
                <p className="muted mt-2 text-center text-[15px]">
                  {link.length > QR_MAX ? t("share.tooLongForQr") : "📱 " + t("share.scan")}
                </p>
              </div>
              {!link.includes("#/s/") && <p className="muted mt-2 text-[15px]">{t("share.inLinkNote")}</p>}
              <div className="mt-4 flex justify-end">
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    void navigator.clipboard?.writeText(link).then(() => setCopied(true));
                  }}
                >
                  {copied ? "✅ " + t("share.copied") : "📋 " + t("share.copy")}
                </button>
              </div>
            </div>
          )}
          {embed && (
            <section className="mt-5 pt-4" style={{ borderTop: "1px solid var(--border)" }} aria-labelledby="embed-title">
              <h3 id="embed-title" className="mb-1 font-bold">
                🧩 {t("embed.title")}
              </h3>
              <p className="muted mb-2 text-[15px]">{t("embed.help")}</p>
              <textarea className="field h-24 w-full font-mono text-[13px]" dir="ltr" readOnly value={embed} onFocus={(e) => e.target.select()} data-testid="embed-code" />
              <div className="mt-2 flex justify-end">
                <button className="btn" data-testid="embed-copy" onClick={() => void navigator.clipboard?.writeText(embed).then(() => setEmbedCopied(true))}>
                  {embedCopied ? "✅ " + t("embed.copied") : "📋 " + t("embed.copy")}
                </button>
              </div>
            </section>
          )}
        </Modal>
      )}
    </>
  );
}
