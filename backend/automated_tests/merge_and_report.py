"""
Merge all tmp_*.json files produced by individual test runners
into a single report.json, then run Excel generation.
Run this AFTER all tests complete:
  python automated_tests/merge_and_report.py
"""
import json, sys, os
from pathlib import Path

TESTS_DIR = Path(__file__).parent

def merge():
    all_results = []
    tmp_files = sorted(TESTS_DIR.glob("tmp_*.json"))
    if not tmp_files:
        print("[!] No tmp_*.json files found. Run the individual tests first.")
        return

    for f in tmp_files:
        try:
            with open(f) as fp:
                data = json.load(fp)
            all_results.extend(data)
            print(f"  [+] Merged {len(data):4d} records from {f.name}")
        except Exception as e:
            print(f"  [W] Could not read {f.name}: {e}")

    out = TESTS_DIR / "report.json"
    with open(out, "w") as fp:
        json.dump(all_results, fp, indent=2, default=str)
    print(f"\n[+] report.json written: {len(all_results)} total records")

    # Summary
    findings = [r for r in all_results if r.get("finding")]
    by_sev = {}
    for r in findings:
        s = r.get("severity","info")
        by_sev[s] = by_sev.get(s,0)+1

    print("\n=== DAST SUMMARY ===")
    print(f"  Total tests  : {len(all_results)}")
    print(f"  Findings     : {len(findings)}")
    for sev in ["critical","high","medium","low","info"]:
        if sev in by_sev:
            print(f"  {sev.upper():10s}: {by_sev[sev]}")

    if findings:
        print("\n=== TOP FINDINGS ===")
        for r in sorted(findings, key=lambda x: ["critical","high","medium","low","info"].index(x.get("severity","info") if x.get("severity","info") in ["critical","high","medium","low","info"] else "info")):
            s = r.get("severity","?").upper()
            print(f"  [!] [{s:8s}] {r.get('method','?'):6s} {r.get('endpoint','?'):50s} | {r.get('note','')[:80]}")

    # Generate Excel
    excel_script = TESTS_DIR / "generate_excel.py"
    if excel_script.exists():
        import subprocess
        print("\n[*] Generating Excel report...")
        result = subprocess.run(
            [sys.executable, str(excel_script)],
            capture_output=True, text=True
        )
        print(result.stdout)
        if result.returncode != 0:
            print(f"[W] Excel error: {result.stderr[:300]}")
    else:
        print("[W] generate_excel.py not found — skipping Excel generation")

if __name__ == "__main__":
    merge()
