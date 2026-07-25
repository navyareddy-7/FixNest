"""
FixNest DAST Runner - orchestrates all test categories
Usage: python automated_tests/run_dast.py
"""
import json, os, sys, time, subprocess
from pathlib import Path

TESTS_DIR = Path(__file__).parent
REPORT_FILE = TESTS_DIR / "report.json"
SAVEPOINT_FILE = TESTS_DIR / "savepoint.json"

CATEGORIES = [
    "test_authn_bypass.py",
    "test_authz_privesc.py",
    "test_idor.py",
    "test_rbac_matrix.py",
    "test_token_tampering.py",
    "test_injection.py",
    "test_rate_limit.py",
    "test_hardcoded_creds.py",
]

def main():
    print("=" * 60)
    print("  FixNest DAST Runner - Starting full test pass")
    print("=" * 60)

    all_results = []

    for cat_file in CATEGORIES:
        cat_path = TESTS_DIR / cat_file
        if not cat_path.exists():
            print(f"[WARN] Missing test file: {cat_file}")
            continue

        print(f"\n[*] Running: {cat_file}")
        result = subprocess.run(
            [sys.executable, str(cat_path)],
            capture_output=True, text=True
        )
        print(result.stdout)
        if result.returncode != 0:
            print(f"[!] STDERR: {result.stderr[:500]}")

        # Each category appends to a tmp results file
        tmp = TESTS_DIR / f"tmp_{cat_file.replace('.py', '.json')}"
        if tmp.exists():
            with open(tmp) as f:
                data = json.load(f)
            all_results.extend(data)
            tmp.unlink()

    # Write consolidated report
    with open(REPORT_FILE, "w") as f:
        json.dump(all_results, f, indent=2, default=str)

    print(f"\n[+] Report written to {REPORT_FILE}")
    print(f"[+] Total records: {len(all_results)}")

    # Print summary
    findings = [r for r in all_results if r.get("finding")]
    by_sev = {}
    for f in findings:
        s = f.get("severity", "info")
        by_sev[s] = by_sev.get(s, 0) + 1

    print("\n=== SUMMARY ===")
    print(f"  Total tests  : {len(all_results)}")
    print(f"  Findings     : {len(findings)}")
    for sev in ["critical", "high", "medium", "low", "info"]:
        if sev in by_sev:
            print(f"  {sev.upper():8s}: {by_sev[sev]}")

    if findings:
        print("\n=== TOP FINDINGS ===")
        for f in sorted(findings, key=lambda x: ["critical","high","medium","low","info"].index(x.get("severity","info"))):
            sym = "[!]" if f.get("severity") in ["critical","high"] else "[W]"
            print(f"  {sym} [{f.get('severity','?').upper()}] {f.get('method','?')} {f.get('endpoint','?')} - {f.get('note','')}")

    print(f"\n[+] Excel generation: python automated_tests/generate_excel.py")

if __name__ == "__main__":
    main()
