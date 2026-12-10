import { lazy, Suspense, useEffect } from "react";
import { useTranslation } from "react-i18next";
import Home from "./components/Home";
import ErrorBoundary from "./components/ErrorBoundary";
import { useRoute, routeQuery } from "./lib/router";
import { isLangId } from "./languages";
import { useSession } from "./lib/auth";
import { api } from "./lib/api";
import { getProgress, mergeProgress, useProgress, type Progress } from "./lib/progress";
import { maybeStartTour, useTourOpen } from "./lib/tour";
import { startProgramSync, syncPrograms } from "./lib/programSync";

// Screens are split into separate files so the home page loads instantly.
const loadEditor = () => import("./components/EditorScreen");
const EditorScreen = lazy(loadEditor);
const LoginScreen = lazy(() => import("./components/LoginScreen"));
const ShareView = lazy(() => import("./components/ShareView"));
const BadgesScreen = lazy(() => import("./components/BadgesScreen"));
const StudentHome = lazy(() => import("./components/StudentScreens").then((m) => ({ default: m.StudentHome })));
const AssignmentScreen = lazy(() => import("./components/StudentScreens").then((m) => ({ default: m.AssignmentScreen })));
const TeacherHome = lazy(() => import("./components/TeacherScreens").then((m) => ({ default: m.TeacherHome })));
const TeacherClass = lazy(() => import("./components/TeacherScreens").then((m) => ({ default: m.TeacherClass })));
const AssignmentEditor = lazy(() => import("./components/TeacherScreens").then((m) => ({ default: m.AssignmentEditor })));
const AssignmentSubmissions = lazy(() => import("./components/TeacherScreens").then((m) => ({ default: m.AssignmentSubmissions })));
const ChallengesScreen = lazy(() => import("./components/LearnScreens").then((m) => ({ default: m.ChallengesScreen })));
const ChallengeScreen = lazy(() => import("./components/LearnScreens").then((m) => ({ default: m.ChallengeScreen })));
const QuizHome = lazy(() => import("./components/QuizScreen").then((m) => ({ default: m.QuizHome })));
const QuizScreen = lazy(() => import("./components/QuizScreen").then((m) => ({ default: m.QuizScreen })));
const RobotScreen = lazy(() => import("./components/RobotScreen"));
const BlocksScreen = lazy(() => import("./components/BlocksScreen"));
const AccountScreen = lazy(() => import("./components/AccountScreen"));
const WelcomeScreen = lazy(() => import("./components/WelcomeScreen"));
const IconGallery = lazy(() => import("./components/IconGallery"));
const CheatsheetScreen = lazy(() => import("./components/CheatsheetScreen"));
const CertificatesScreen = lazy(() => import("./components/CertificatesScreen"));
const Tour = lazy(() => import("./components/Tour"));
const AdminScreen = lazy(() => import("./components/TeacherScreens").then((m) => ({ default: m.AdminScreen })));

/** Warm the editor bundle while the student looks at the home page. */
export function prefetchEditor(): void {
  void loadEditor();
}

function Loading() {
  const { t } = useTranslation();
  return (
    <div className="flex h-full items-center justify-center text-xl" role="status">
      ⏳ {t("common.loading")}
    </div>
  );
}

function useProgressSync() {
  const session = useSession();
  const progress = useProgress();
  // Class students and personal accounts keep stars, badges and "My programs" on the server.
  const isStudent = session?.role === "student" || session?.role === "learner";
  const who = isStudent ? `${session.role}:${session.token.slice(-12)}` : null;
  useEffect(() => {
    if (!who) return;
    void syncPrograms(true);
    return startProgramSync();
  }, [who]);
  useEffect(() => {
    if (!isStudent) return;
    api<Partial<Progress>>("/api/progress").then(mergeProgress).catch(() => {});
  }, [isStudent]);
  useEffect(() => {
    if (!isStudent) return;
    const id = window.setTimeout(() => {
      api("/api/progress", { method: "PUT", body: getProgress() }).catch(() => {});
    }, 2000);
    return () => window.clearTimeout(id);
  }, [progress, isStudent]);
}

function Screen() {
  const r = useRoute();
  // A new boundary per page, so going to another page clears an error.
  return (
    <ErrorBoundary key={r.join("/")}>
      <ScreenFor r={r} />
    </ErrorBoundary>
  );
}

function ScreenFor({ r }: { r: string[] }) {
  const [a, b, c, d] = r;
  if (!a) return <Home />;
  if (a === "code" && b && isLangId(b)) return <EditorScreen key={b} lang={b} />;
  if (a === "s" && b) return <ShareView slug={b} />;
  if (a === "login") return <LoginScreen />;
  if (a === "badges") return <BadgesScreen />;
  if (a === "student") return <StudentHome />;
  if (a === "assignment" && b) return <AssignmentScreen key={b} id={+b} />;
  if (a === "admin") return <AdminScreen />;
  if (a === "challenges") return <ChallengesScreen />;
  if (a === "challenge" && b) return <ChallengeScreen key={b} id={b} />;
  if (a === "quiz") return b ? <QuizScreen key={b} id={b} /> : <QuizHome />;
  if (a === "robot") return <RobotScreen key={b ?? "1"} id={Number(b ?? 1) || 1} />;
  if (a === "blocks") return <BlocksScreen />;
  if (a === "account") return <AccountScreen />;
  if (a === "welcome") return <WelcomeScreen />;
  if (a === "icons") return <IconGallery />;
  if (a === "cheatsheet") return <CheatsheetScreen key={b} lang={b && isLangId(b) ? b : "python"} />;
  if (a === "certificates") return <CertificatesScreen />;
  if (a === "teacher") {
    if (b === "class" && c) return <TeacherClass key={c} id={+c} />;
    if (b === "assignment" && c === "new") return <AssignmentEditor id={null} classId={+(routeQuery().get("class") ?? 0)} />;
    if (b === "assignment" && c && d === "edit") return <AssignmentEditor key={c} id={+c} classId={null} />;
    if (b === "assignment" && c) return <AssignmentSubmissions key={c} id={+c} />;
    return <TeacherHome />;
  }
  return <Home />;
}

export default function App() {
  useProgressSync();
  const tourOpen = useTourOpen();
  useEffect(() => {
    const id = window.setTimeout(prefetchEditor, 800);
    maybeStartTour();
    return () => window.clearTimeout(id);
  }, []);
  return (
    <Suspense fallback={<Loading />}>
      <Screen />
      {tourOpen && <Tour />}
    </Suspense>
  );
}
