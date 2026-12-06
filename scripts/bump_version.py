#!/usr/bin/env python3
"""Bump the platform version everywhere it appears and add a CHANGELOG entry.

Version rule: one digit after the decimal point — 2.9 → 3.0, never 2.10.
Usage:  python3 scripts/bump_version.py ["change note" ...]
Prints the new version on stdout.
"""
import datetime, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
CODE = ROOT / "apps-script" / "Code.gs"

def current():
    m = re.search(r"const APP_VERSION\s*=\s*'(\d+)\.(\d)'", CODE.read_text(encoding="utf-8"))
    if not m:
        sys.exit("APP_VERSION not found in apps-script/Code.gs")
    return int(m.group(1)), int(m.group(2))

def nxt(major, minor):
    return (major + 1, 0) if minor >= 9 else (major, minor + 1)

def sub(path, pattern, repl, count=0):
    p = ROOT / path
    if not p.exists():
        return
    s = p.read_text(encoding="utf-8")
    s2 = re.sub(pattern, repl, s, count=count)
    p.write_text(s2, encoding="utf-8")

def main():
    old = "%d.%d" % current()
    new = "%d.%d" % nxt(*current())
    notes = [n.strip() for n in sys.argv[1:] if n.strip()] or ["تحديث"]
    today = datetime.date.today().isoformat()

    sub("apps-script/Code.gs", r"(const APP_VERSION\s*=\s*')[\d.]+(')", r"\g<1>%s\2" % new)
    sub("apps-script/Index.html", r'(<span class="badge" id="verBadge">v)[\d.]+', r"\g<1>%s" % new)
    sub("apps-script/Index.html", r'(id="footVer">v)[\d.]+', r"\g<1>%s" % new)
    sub("index.html", r'(<meta name="version" content=")[\d.]+', r"\g<1>%s" % new)
    sub("index.html", r'(VERSION:\s*")[\d.]+', r"\g<1>%s" % new)
    sub("SRU-ICTD-Report-Template.html", r'(<meta name="version" content=")[\d.]+', r"\g<1>%s" % new)
    sub("SRU-ICTD-Report-Template.html", r"(منصة التقارير الموحّدة v)[\d.]+", r"\g<1>%s" % new)
    sub("README.md", r"^(# منصة التقارير الموحّدة — v)[\d.]+", r"\g<1>%s" % new, count=1)

    cl = ROOT / "CHANGELOG.md"
    if cl.exists():
        s = cl.read_text(encoding="utf-8")
        entry = "## v%s — %s\n%s\n\n" % (new, today, "\n".join("- " + n for n in notes))
        i = s.find("\n## ")
        s = s[: i + 1] + entry + s[i + 1:] if i != -1 else s + "\n" + entry
        cl.write_text(s, encoding="utf-8")

    print(new)
    sys.stderr.write("version %s -> %s\n" % (old, new))

if __name__ == "__main__":
    main()
