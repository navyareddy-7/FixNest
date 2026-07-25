"""
Test Category 8 - Hardcoded Credentials / Secrets Scan
Static analysis of the codebase (no network calls).
Flags committed secrets not covered by .gitignore.
"""
import sys, os, re, json, datetime
from pathlib import Path

CATEGORY = "hardcoded_creds"
REPO_ROOT = Path(__file__).parent.parent   # c:\FixNest\backend

# Patterns that indicate hardcoded secrets
PATTERNS = [
    # Passwords
    (r'(?i)password\s*=\s*["\'](?!.*getenv)[^"\']{6,}["\']',       "HARDCODED_PASSWORD",  "high"),
    (r'(?i)passwd\s*=\s*["\'][^"\']{4,}["\']',                      "HARDCODED_PASSWORD",  "high"),
    # API keys / secrets
    (r'(?i)(api_key|apikey|secret_key|auth_token)\s*=\s*["\'][^"\']{8,}["\']',
                                                                      "HARDCODED_SECRET",   "critical"),
    # DB connection strings with embedded credentials
    (r'(?i)postgresql://[^:]+:[^@]{4,}@',                            "DB_CONN_WITH_CREDS",  "critical"),
    # JWT / secret strings
    (r'(?i)SECRET_KEY\s*=\s*[0-9a-fA-F]{20,}',                      "HARDCODED_JWT_SECRET","critical"),
    # Supabase / cloud keys
    (r'sb_publishable_[A-Za-z0-9_-]{10,}',                          "SUPABASE_KEY",        "critical"),
    # Generic long hex tokens
    (r'[0-9a-f]{40,}',                                               "LONG_HEX_TOKEN",      "medium"),
    # Email:password in comments or strings
    (r'(?i)email\s*[=:]\s*["\'][^"\']+@[^"\']+["\'].*password\s*[=:]\s*["\'][^"\']+["\']',
                                                                      "INLINE_CREDENTIAL",   "high"),
]

# Files to scan (exclude binary, venv, git)
EXTENSIONS = {".py", ".env", ".env.example", ".json", ".yaml", ".yml",
              ".toml", ".cfg", ".ini", ".txt", ".md", ".sh", ".bat"}
EXCLUDE_DIRS = {"venv", ".git", "__pycache__", "node_modules", ".venv",
                "automated_tests"}  # exclude our own test files

# Files that SHOULD contain secrets (covered by .gitignore or intentional)
GITIGNORED = {".env"}  # .gitignore excludes .env

def should_scan(path: Path) -> bool:
    parts = set(path.parts)
    if parts & EXCLUDE_DIRS:
        return False
    if path.suffix not in EXTENSIONS and path.stem not in {".env", ".env.example"}:
        return False
    return True

def run():
    results = []
    findings_count = 0

    print(f"  [*] Scanning codebase: {REPO_ROOT}")

    for fpath in REPO_ROOT.rglob("*"):
        if not fpath.is_file():
            continue
        if not should_scan(fpath):
            continue

        rel = str(fpath.relative_to(REPO_ROOT))
        in_gitignore = fpath.name in GITIGNORED

        try:
            content = fpath.read_text(encoding="utf-8", errors="ignore")
        except Exception:
            continue

        for lineno, line in enumerate(content.splitlines(), 1):
            for pattern, label, base_severity in PATTERNS:
                if re.search(pattern, line):
                    # Downgrade if file is already gitignored
                    severity = "info" if in_gitignore else base_severity
                    finding = not in_gitignore
                    findings_count += int(finding)

                    note = (
                        f"[{label}] in {rel}:{lineno} - "
                        f"{'gitignored (lower risk)' if in_gitignore else 'NOT gitignored - EXPOSED'}"
                    )
                    r = {
                        "endpoint":          f"FILE:{rel}:{lineno}",
                        "method":            "STATIC",
                        "role":              "codebase",
                        "status":            "N/A",
                        "expected_status":   "secret-free file",
                        "finding":           finding,
                        "severity":          severity,
                        "response_time_ms":  0,
                        "test_category":     CATEGORY,
                        "note":              note,
                        "timestamp":         datetime.datetime.utcnow().isoformat() + "Z",
                    }
                    results.append(r)
                    sym = "[!]" if finding else "[W]"
                    sev_tag = f"[{severity.upper()}]"
                    print(f"    {sym} {sev_tag:12s} {rel}:{lineno} - {label}")

    # .env NOT in gitignore -> finding
    env_file = REPO_ROOT / ".env"
    if env_file.exists() and ".env" not in open(REPO_ROOT / ".gitignore").read():
        r = {
            "endpoint":         "FILE:.env",
            "method":           "STATIC",
            "role":             "codebase",
            "status":           "N/A",
            "expected_status":  ".env gitignored",
            "finding":          True,
            "severity":         "critical",
            "response_time_ms": 0,
            "test_category":    CATEGORY,
            "note":             ".env file EXISTS and NOT in .gitignore - secrets may be committed",
            "timestamp":        datetime.datetime.utcnow().isoformat() + "Z",
        }
        results.append(r)

    # Committed .env.example with real-looking values
    env_example = REPO_ROOT / ".env.example"
    if env_example.exists():
        content = env_example.read_text(errors="ignore")
        if "postgresql://" in content and "supabase" in content.lower():
            r = {
                "endpoint":         "FILE:.env.example",
                "method":           "STATIC",
                "role":             "codebase",
                "status":           "N/A",
                "expected_status":  "placeholder-only values",
                "finding":          True,
                "severity":         "medium",
                "response_time_ms": 0,
                "test_category":    CATEGORY,
                "note":             ".env.example contains real-looking DB/Supabase URLs - review for real credentials",
                "timestamp":        datetime.datetime.utcnow().isoformat() + "Z",
            }
            results.append(r)

    # scripts/create_super_admin.py - hardcoded admin password
    script_path = REPO_ROOT / "scripts" / "create_super_admin.py"
    if script_path.exists():
        content = script_path.read_text(errors="ignore")
        if "SuperAdminPassword123!" in content:
            r = {
                "endpoint":         "FILE:scripts/create_super_admin.py",
                "method":           "STATIC",
                "role":             "codebase",
                "status":           "N/A",
                "expected_status":  "no hardcoded password",
                "finding":          True,
                "severity":         "high",
                "response_time_ms": 0,
                "test_category":    CATEGORY,
                "note":             "Hardcoded super admin password 'SuperAdminPassword123!' in create_super_admin.py - should use env var or prompt",
                "timestamp":        datetime.datetime.utcnow().isoformat() + "Z",
            }
            results.append(r)

    out = Path(__file__).parent / "tmp_test_hardcoded_creds.json"
    with open(out, "w") as f:
        json.dump(results, f, indent=2, default=str)
    print(f"  [+] Saved {len(results)} records -> tmp_test_hardcoded_creds.json")

    total_findings = sum(1 for r in results if r["finding"])
    print(f"\n  Hardcoded Creds - {len(results)} scans, {total_findings} findings\n")

if __name__ == "__main__":
    run()
