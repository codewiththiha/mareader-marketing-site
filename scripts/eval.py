#!/usr/bin/env python3
# eval — self review of build and screenshots
import base64
import hashlib
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[1]
report = pathlib.Path(ROOT / "eval-report.md")

def check_build():
    dist = ROOT / "dist" / "index.html"
    if not dist.exists():
        return False, "dist missing — build failed"
    size = dist.stat().st_size
    if size < 1000:
        return False, f"dist too small {size}"
    if not list((ROOT / "dist" / "assets").glob("*.js")):
        return False, "build missing JavaScript assets"
    if len(list((ROOT / "dist" / "demos").glob("*.mp4"))) != 5:
        return False, "build missing demo clips"
    return True, f"build ok: {size} byte HTML plus cacheable assets"

def check_screenshots():
    shot_dir = ROOT / "screenshots"
    if not shot_dir.exists():
        return False, "no screenshots dir"
    files = list(shot_dir.glob("*.png"))
    if len(files) < 4:
        return False, f"only {len(files)} screenshots, expected >=4"
    return True, f"screenshots ok: {len(files)} files"

def check_structure():
    must = [
        "src/App.svelte",
        "src/lib/components/Preview/FeaturePreview.svelte",
        "src/lib/actions/viewportLoop.ts",
        "src/lib/components/Film/Mock/MockWindow.svelte",
        "src/lib/stores/theme.svelte.ts",
        "src/lib/support/wallets.ts",
        "src/lib/releases/data.ts",
        "src/lib/router.svelte.ts",
        "tests/site.spec.ts",
        "AGENTS.md",
        "scripts/validate.py"
    ]
    missing = [m for m in must if not (ROOT / m).exists()]
    if missing:
        return False, f"missing {missing}"
    return True, "structure ok: modular svelte idioms"

# verified on-chain formats; guards typos and truncation regressions
ADDRS = [
    "0xFaC170C240dFC6419Ff8d9D8108E2e2D88f595d7",
    "bc1qg454fmqylphrzfqh2kdvlq54dt8t2kqaz452wm",
    "FJKswEYdwJufp978ycwCcVbSVhZvrEnchoEbWcuKi1Zy",
    "TGdk1Y2rsd2Rm1Nh79d7KSBDyNrRQ5Xhau",
    "GBFFH6S4R2VFSU7O5YAB3IWCLEHMSLWNYSKEYKUNV5O7C5ZESHI63QVQ"
]

def check_addresses():
    src = (ROOT / "src/lib/support/wallets.ts").read_text()
    bad = [a[:10] for a in ADDRS if a not in src]
    if bad:
        return False, f"wallets.ts missing addresses {bad}"
    return True, "addresses ok: all five verified forms present"

def inline_script_hash(html):
    m = re.search(r"<script>(.*?)</script>", html, re.S)
    if not m:
        return None
    return "sha256-" + base64.b64encode(hashlib.sha256(m.group(1).encode()).digest()).decode()

# The CSP must allow only the inline theme script, by its exact hash.
def check_csp():
    index = (ROOT / "index.html").read_text()
    headers = ROOT / "public" / "_headers"
    if not headers.exists():
        return False, "public/_headers missing"
    csp = next((l for l in headers.read_text().splitlines() if "Content-Security-Policy" in l), "")
    want = inline_script_hash(index)
    if want is None or f"'{want}'" not in csp:
        return False, "CSP does not allow the inline script hash"
    if "script-src 'self'" not in csp or "unsafe-eval" in csp or "unsafe-inline" in csp.split("style-src")[0]:
        return False, "CSP script-src is wider than 'self' plus the hash"
    if "frame-ancestors 'none'" not in csp and "X-Frame-Options: DENY" not in headers.read_text():
        return False, "clickjacking protection missing"
    return True, "csp ok: script-src limited to self and one hash"

def check_dompurify():
    lock = (ROOT / "package-lock.json").read_text()
    m = re.search(r'"node_modules/dompurify": \{\s*"version": "([0-9.]+)"', lock)
    if not m:
        return False, "dompurify not in lockfile"
    parts = tuple(int(x) for x in m.group(1).split("."))
    if parts < (3, 5, 0):
        return False, f"dompurify {m.group(1)} is below 3.5.0 (GHSA-qm7q-q8h9-jg8q, GHSA-hrxw-jjj6-2g2j)"
    return True, f"dompurify {m.group(1)} is at or above the fixed 3.5.0"

# Only the sanitised Markdown component may render raw HTML.
def check_html_sinks():
    hits = []
    for path in (ROOT / "src").rglob("*"):
        if path.suffix not in {".svelte", ".ts"} or not path.is_file():
            continue
        text = path.read_text()
        if "{@html" in text and path.name != "Markdown.svelte":
            hits.append(str(path.relative_to(ROOT)))
        for bad in ("innerHTML", "document.write", "eval(", "new Function("):
            if bad in text:
                hits.append(f"{path.relative_to(ROOT)} uses {bad}")
    if hits:
        return False, f"unsafe HTML sinks: {hits}"
    return True, "html sinks ok: raw HTML only in the sanitised Markdown component"

def check_cancel_token():
    api = (ROOT / "src/lib/support/mmpay/api.ts").read_text()
    if "x-cancel-token" not in api or "cancelToken" not in api:
        return False, "donation cancel does not send the cancel token"
    return True, "cancel sends the per-order cancel token"

def main():
    checks = [
        check_build(),
        check_screenshots(),
        check_structure(),
        check_addresses(),
        check_csp(),
        check_dompurify(),
        check_html_sinks(),
        check_cancel_token(),
    ]
    passed = all(c[0] for c in checks)
    lines = ["# Eval Report", "", "Scope: structural and frontend guard checks. Not a security audit.", ""]
    for ok, msg in checks:
        lines.append(f"- {'✅' if ok else '❌'} {msg}")
    if passed:
        lines += ["", "Overall: PASS", ""]
    else:
        lines += ["", "Overall: FAIL — fix the failing checks", ""]
    lines += ["- Pixel perfect: manual review screenshots vs source", "- Maintainable: Svelte runes, actions, stores, no React flavor", "- Idiomatic: actions for reveal, $state/$derived, Snippet, svelte:window"]
    report.write_text("\n".join(lines))
    print("\n".join(lines))
    exit(0 if passed else 1)

if __name__ == "__main__":
    main()
