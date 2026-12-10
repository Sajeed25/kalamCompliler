import { useEffect, useState } from "react";
import { api } from "./api";

export interface ServerConfig {
  share_enabled: boolean;
  accounts_enabled: boolean;
  /** "piston" | "local" = the server runs C/C++; "browser" = everything runs in the browser. */
  executor: string;
  /** "browser" = assignment tests run in the student's browser and the server compares outputs. */
  grading?: "server" | "browser";
  /** No teacher account exists yet: the first sign-up becomes the admin. */
  setup_needed?: boolean;
  /** Anyone may create a personal account (username + password). */
  learner_signup?: boolean;
  limits: { cpu_seconds: number; memory_mb: number; max_output_kb: number; min_seconds_between_runs: number };
}

let cached: Promise<ServerConfig | null> | null = null;
let failedAt = 0;

/**
 * Features the server has switched on. null = no Kalam backend reachable (static or
 * Node.js web hosting): Python and C/C++ still run in the browser. A failure is
 * remembered for 30 s so pages don't keep asking.
 */
export function loadServerConfig(): Promise<ServerConfig | null> {
  if (cached && (failedAt === 0 || Date.now() - failedAt < 30_000)) return cached;
  failedAt = 0;
  cached = api<ServerConfig>("/api/config").catch(() => {
    failedAt = Date.now();
    return null;
  });
  return cached;
}

const listeners = new Set<() => void>();

/** Ask the server again (e.g. after the first teacher account was created). */
export function refreshServerConfig(): void {
  cached = null;
  failedAt = 0;
  listeners.forEach((l) => l());
}

export function useServerConfig(): ServerConfig | null {
  return useServerConfigState()[0];
}

/** The config and whether asking the server has finished (null + true = no Kalam backend). */
export function useServerConfigState(): [ServerConfig | null, boolean] {
  const [cfg, setCfg] = useState<ServerConfig | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const l = () => setVersion((v) => v + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  useEffect(() => {
    let alive = true;
    void loadServerConfig().then((c) => {
      if (!alive) return;
      setCfg(c);
      setLoaded(true);
    });
    return () => {
      alive = false;
    };
  }, [version]);
  return [cfg, loaded];
}
