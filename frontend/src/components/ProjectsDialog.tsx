import { useState } from "react";
import { useTranslation } from "react-i18next";
import Modal from "./Modal";
import { LANGUAGES, type LangId } from "../languages";
import { MAX_NAME, MAX_PROJECTS, deleteProject, listProjects, projectSavedAt, renameProject, type Project } from "../lib/projects";

interface Props {
  lang: LangId;
  /** Open project id, or null for the unnamed program. */
  current: string | null;
  /** Logged in: named programs are kept in this account too. */
  accountName?: string | null;
  onOpen: (id: string | null) => void;
  /** Keep the code in the editor under a new name. */
  onKeep: (name: string) => void;
  /** Start a new named program from the language's first example. */
  onNew: (name: string) => void;
  onClose: () => void;
}

/** "My programs": several named programs per language, kept in this browser. */
export default function ProjectsDialog({ lang, current, accountName, onOpen, onKeep, onNew, onClose }: Props) {
  const { t, i18n } = useTranslation();
  const [projects, setProjects] = useState<Project[]>(() => listProjects(lang));
  const [name, setName] = useState("");
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState<Project | null>(null);
  const full = projects.length >= MAX_PROJECTS;
  const langName = LANGUAGES[lang].name;
  const when = (ms: number | undefined) =>
    ms ? new Intl.DateTimeFormat(i18n.language, { dateStyle: "medium", timeStyle: "short" }).format(new Date(ms)) : "";
  const refresh = () => setProjects(listProjects(lang));

  const row = (id: string | null, label: string, savedAt?: number) => {
    const isCurrent = id === current;
    return (
      <li
        key={id ?? "untitled"}
        className="flex flex-wrap items-center gap-2 rounded-xl px-3 py-2"
        style={{ background: isCurrent ? "var(--surface-2)" : undefined, border: "2px solid var(--border)" }}
        data-testid="project-row"
      >
        <div className="min-w-0 flex-1">
          {renaming && renaming.id === id ? (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (renameProject(lang, renaming.id, renaming.name)) {
                  setRenaming(null);
                  refresh();
                }
              }}
            >
              <input
                className="field"
                value={renaming.name}
                maxLength={MAX_NAME}
                onChange={(e) => setRenaming({ ...renaming, name: e.target.value })}
                aria-label={t("projects.nameLabel")}
                autoFocus
                data-testid="rename-input"
              />
              <button type="submit" className="btn btn-primary">
                ✓
              </button>
            </form>
          ) : (
            <>
              <div className="truncate font-bold" data-testid="project-name">
                {id ? "📄" : "📝"} {label}
              </div>
              <div className="muted text-[14px]">
                {isCurrent ? <span className="font-bold">● {t("projects.current")}</span> : savedAt ? t("projects.saved", { when: when(savedAt) }) : null}
              </div>
            </>
          )}
        </div>
        {!isCurrent && (
          <button className="btn" onClick={() => onOpen(id)} data-testid="project-open">
            {t("projects.open")}
          </button>
        )}
        {id && !renaming && (
          <button className="btn" onClick={() => setRenaming({ id, name: label })} aria-label={`${t("projects.rename")}: ${label}`} title={t("projects.rename")}>
            ✏️
          </button>
        )}
        {id && (
          <button
            className="btn"
            onClick={() => setDeleting(projects.find((p) => p.id === id) ?? null)}
            aria-label={`${t("projects.delete")}: ${label}`}
            title={t("projects.delete")}
            data-testid="project-delete"
          >
            🗑️
          </button>
        )}
      </li>
    );
  };

  return (
    <Modal title={`📁 ${t("projects.title")}`} onClose={onClose}>
      <p className="muted mb-4 text-[15px]" data-testid="projects-help">
        {accountName ? "☁️ " + t("projects.helpAccount", { name: accountName }) : t("projects.help")}
      </p>

      <form
        className="mb-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim() && !full) onKeep(name);
        }}
      >
        <label htmlFor="project-name" className="mb-1 block font-bold">
          {t("projects.nameLabel")}
        </label>
        <input
          id="project-name"
          className="field mb-2 w-full"
          value={name}
          maxLength={MAX_NAME}
          placeholder={t("projects.namePlaceholder")}
          onChange={(e) => setName(e.target.value)}
          autoFocus
          data-testid="project-name-input"
        />
        <div className="flex flex-wrap gap-2">
          <button type="submit" className="btn btn-primary" disabled={!name.trim() || full} data-testid="project-keep">
            💾 {t("projects.saveAs")}
          </button>
          <button type="button" className="btn" disabled={!name.trim() || full} onClick={() => onNew(name)} data-testid="project-new">
            ➕ {t("projects.new")}
          </button>
        </div>
        {full && (
          <p className="mt-2 font-bold" role="status">
            {t("projects.full", { max: MAX_PROJECTS })}
          </p>
        )}
      </form>

      <ul className="flex flex-col gap-2" data-testid="project-list">
        {row(null, t("projects.untitled"))}
        {projects.map((p) => row(p.id, p.name, projectSavedAt(p.id)))}
      </ul>
      {projects.length === 0 && <p className="muted mt-3 text-[15px]">{t("projects.empty", { lang: langName })}</p>}

      {deleting && (
        <div className="mt-4 rounded-xl p-3" style={{ background: "var(--surface-2)" }} role="alertdialog" aria-label={t("projects.delete")}>
          <p className="mb-3 font-bold">{t("projects.deleteConfirm", { name: deleting.name })}</p>
          <div className="flex justify-end gap-2">
            <button className="btn" onClick={() => setDeleting(null)}>
              {t("common.cancel")}
            </button>
            <button
              className="btn btn-stop"
              data-testid="confirm-delete"
              onClick={() => {
                const wasCurrent = deleting.id === current;
                deleteProject(lang, deleting.id);
                setDeleting(null);
                refresh();
                if (wasCurrent) onOpen(null);
              }}
            >
              🗑️ {t("projects.delete")}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
