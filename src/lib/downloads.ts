// downloads — the best file for one system, in one place
import { assetOf, sizeLabel, type AssetKind } from "./releases/assets";
import { releases } from "./releases/refresh.svelte";
import type { ReleaseAsset } from "./releases/data";
import type { OS } from "./platform";

export interface Best {
  kind: AssetKind;
  asset: ReleaseAsset;
  os: "mac" | "windows" | "linux";
  meta: string;
}

const META: Record<string, string> = {
  "mac-arm": "Apple Silicon · DMG",
  "mac-intel": "Intel · DMG",
  "win-exe": "Windows 10/11 · x64 installer",
  "win-arm-exe": "Windows 11 on ARM · installer",
  "win-msi": "MSI · managed machines",
  "linux-deb": "Debian/Ubuntu · x86_64 .deb",
  "linux-arm-deb": "Debian/Ubuntu · ARM64 .deb",
  "linux-rpm": "Fedora/RHEL · x86_64 .rpm",
  "linux-arm-rpm": "Fedora/RHEL · ARM64 .rpm"
};

export function bestFor(os: OS, arch: "arm64" | "x64" | "", altKind?: AssetKind): Best | null {
  if (os !== "mac" && os !== "windows" && os !== "linux") return null;
  const rel = releases.latest;
  if (!rel) return null;
  const kind: AssetKind =
    altKind ??
    (os === "mac"
      ? arch === "x64"
        ? "mac-intel"
        : "mac-arm"
      : os === "windows"
        ? arch === "arm64"
          ? "win-arm-exe"
          : "win-exe"
        : arch === "arm64"
          ? "linux-arm-deb"
          : "linux-deb");
  const asset = assetOf(rel, kind);
  if (!asset) return null;
  return {
    kind,
    asset,
    os,
    meta: `${META[kind] ?? kind} · ${sizeLabel(asset.size)} · ${rel.tag}`
  };
}

export const OS_LABEL: Record<string, string> = {
  mac: "macOS",
  windows: "Windows",
  linux: "Linux"
};

export const KIND_LABEL: Record<string, string> = {
  "mac-arm": "macOS · Apple Silicon",
  "mac-intel": "macOS · Intel",
  "win-exe": "Windows · x64 installer",
  "win-arm-exe": "Windows · ARM64 installer",
  "win-msi": "Windows · x64 MSI",
  "linux-deb": "Debian / Ubuntu · x86_64",
  "linux-arm-deb": "Debian / Ubuntu · ARM64",
  "linux-rpm": "Fedora / RHEL · x86_64",
  "linux-arm-rpm": "Fedora / RHEL · ARM64",
  "linux-appimage": "AppImage · x86_64",
  "linux-arm-appimage": "AppImage · ARM64",
  "linux-arch": "Arch · x86_64 tar.gz",
  "linux-arm-arch": "Arch · ARM64 tar.gz",
  "linux-pkgbuild": "Arch · PKGBUILD",
  checksums: "Checksums"
};

export const FIRST_LAUNCH: Record<string, string> = {
  mac: "Not signed or notarized yet. If macOS warns you, open System Settings › Privacy & Security and choose Open Anyway. You only need to do this once.",
  windows:
    "Not signed yet. If SmartScreen asks, choose More info, then Run anyway. You only need to do this once.",
  linux: "Nothing to approve. The AppImage only needs chmod +x; the .deb and .rpm install as usual."
};
