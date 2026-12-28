// refresh — live releases replace the baked data when available
import { RELEASES, type Release } from "./data";

const API = "https://api.github.com/repos/codewiththiha/mareader/releases?per_page=30";
const CACHE_KEY = "mareader-releases-cache";
const TIMEOUT_MS = 8000;

let all = $state<Release[]>(RELEASES);
let live = $state(false);
let inflight: Promise<void> | null = null;

function shape(raw: Record<string, unknown>[]): Release[] {
  return raw
    .filter((r) => !r.draft)
    .map((r) => ({
      tag: String(r.tag_name ?? ""),
      date: String(r.published_at ?? "").slice(0, 10),
      body: String(r.body ?? ""),
      assets: ((r.assets ?? []) as Record<string, unknown>[])
        .map((a) => ({
          name: String(a.name ?? ""),
          size: Number(a.size ?? 0),
          url: String(a.browser_download_url ?? "")
        }))
        .sort((x, y) => x.name.localeCompare(y.name))
    }));
}

function valid(value: unknown): value is Release[] {
  if (!Array.isArray(value) || !value.length) return false;
  return value.every((item) => {
    const r = item as Record<string, unknown>;
    return (
      typeof r.tag === "string" &&
      typeof r.date === "string" &&
      typeof r.body === "string" &&
      Array.isArray(r.assets)
    );
  });
}

// Keep the last good response so blocked networks never show old builds.
function hydrate() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return;
    const cached: unknown = JSON.parse(raw);
    if (valid(cached) && cached[0].date >= RELEASES[0].date) {
      all = cached;
      live = true;
    }
  } catch {
    // unreadable cache: baked data stands
  }
}

function remember(fresh: Release[]) {
  try {
    const payload = JSON.stringify(fresh);
    if (localStorage.getItem(CACHE_KEY) !== payload) localStorage.setItem(CACHE_KEY, payload);
  } catch {
    // storage blocked or full: keep it in memory only
  }
}

hydrate();

export const releases = {
  get all(): Release[] {
    return all;
  },
  get latest(): Release {
    return all[0];
  },
  get live(): boolean {
    return live;
  },
  refresh(): Promise<void> {
    if (inflight) return inflight;
    inflight = (async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
      try {
        const res = await fetch(API, {
          headers: { Accept: "application/vnd.github+json" },
          cache: "no-store",
          signal: controller.signal
        });
        if (!res.ok) return;
        const fresh = shape(await res.json());
        if (fresh.length) {
          all = fresh;
          live = true;
          remember(fresh);
        }
      } catch {
        // offline, slow or rate limited: baked or cached data stands
      } finally {
        clearTimeout(timer);
        inflight = null;
      }
    })();
    return inflight;
  }
};
