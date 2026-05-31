/** Human-facing labels for the authenticated workspace (sidebar + top bar). */

export function getWorkspaceHeader(pathname: string): { kicker: string; title: string } {
  const p = pathname.split("?")[0] ?? pathname;

  if (p === "/builder") {
    return { kicker: "Workspace", title: "Tailor a resume" };
  }
  if (p === "/builder/history") {
    return { kicker: "Workspace", title: "Saved versions" };
  }
  if (/^\/builder\/history\/.+/.test(p)) {
    return { kicker: "History", title: "Review this save" };
  }
  if (p.startsWith("/builder/settings")) {
    return { kicker: "Workspace", title: "Settings" };
  }
  return { kicker: "Workspace", title: "Resume builder" };
}
