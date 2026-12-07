/** App surfaces that map 1:1 to URL pathnames (ADR 0022). */
export type AppMode =
  | "home"
  | "library"
  | "games"
  | "practice"
  | "write"
  | "freePractice"
  | "fallingLights"
  | "echoGhost"
  | "balloonPop";

export const PATHS = {
  home: "/",
  library: "/library",
  practice: "/practice",
  write: "/write",
  freePractice: "/free-practice",
  games: "/games",
  fallingLights: "/games/falling-lights",
  echoGhost: "/games/echo-ghost",
  balloonPop: "/games/balloon-pop",
} as const satisfies Record<AppMode, string>;

const PATH_TO_MODE = new Map<string, AppMode>(
  (Object.entries(PATHS) as [AppMode, string][]).map(([mode, path]) => [path, mode]),
);

export function modeToPath(mode: AppMode): string {
  return PATHS[mode];
}

/** Returns null for unknown pathnames (caller should redirect home). */
export function pathToMode(pathname: string): AppMode | null {
  const normalized =
    pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  return PATH_TO_MODE.get(normalized) ?? null;
}
