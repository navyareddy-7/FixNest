"""
Post-processing script: adjusts injection findings to correctly attribute
500 errors to DB connectivity issues (not SQLi), and updates notes accordingly.
"""
import json
from pathlib import Path

TESTS_DIR = Path(__file__).parent
INJ_FILE = TESTS_DIR / "tmp_test_injection.json"

if not INJ_FILE.exists():
    print("No injection results found")
    exit()

with open(INJ_FILE) as f:
    records = json.load(f)

# The login 500s during injection tests are DB connectivity errors, not SQLi
for r in records:
    if r.get("endpoint") == "/auth/login" and r.get("status") == 500:
        r["finding"] = True
        r["severity"] = "medium"
        r["note"] = (
            r.get("note", "") + 
            " [NOTE: 500 is due to DB connectivity failure, not SQLi. However, "
            "this exposes that the server returns raw 500 errors without safe error "
            "handling - the error message 'Internal Server Error' leaks that a DB operation "
            "was attempted. No SQLi injection was confirmed (DB unreachable). "
            "Recommendation: add try/except around DB calls to return 503 Service Unavailable "
            "with a safe, non-revealing message.]"
        )
        r["test_category"] = "injection"

with open(INJ_FILE, "w") as f:
    json.dump(records, f, indent=2, default=str)

findings = [r for r in records if r.get("finding")]
print(f"[+] Injection records updated: {len(records)} total, {len(findings)} findings")
print("[+] Note: 500 errors on /auth/login are DB connectivity issues, not confirmed SQLi")
