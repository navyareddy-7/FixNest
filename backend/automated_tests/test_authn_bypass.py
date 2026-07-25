"""
Test Category 1 - Authentication Bypass
Checks: protected endpoints respond 401/403 when called with no token,
        a malformed token, and an expired/invalid token.
2xx response on any of these = FINDING (critical/high).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from helpers import req, make_record, save_results, symbol, API_BASE

CATEGORY = "authn_bypass"

# All protected endpoints (method, path)
PROTECTED_ENDPOINTS = [
    ("GET",  "/auth/me"),
    ("PUT",  "/auth/me"),
    ("POST", "/auth/change-password"),
    ("GET",  "/complaints/"),
    ("POST", "/complaints/"),
    ("GET",  "/complaints/1"),
    ("GET",  "/complaints/search"),
    ("PUT",  "/complaints/1/status"),
    ("POST", "/complaints/1/comments"),
    ("GET",  "/complaints/1/comments"),
    ("GET",  "/admin/workers"),
    ("POST", "/admin/workers"),
    ("GET",  "/admin/admins"),
    ("POST", "/admin/admins"),
    ("GET",  "/admin/students"),
    ("POST", "/admin/students"),
    ("GET",  "/admin/analytics"),
    ("GET",  "/admin/users/search"),
    ("GET",  "/admin/users/1"),
    ("PUT",  "/admin/users/1"),
    ("DELETE", "/admin/users/1"),
    ("POST", "/admin/complaints/1/assign"),
    ("GET",  "/hostels/"),
    ("POST", "/hostels/"),
    ("GET",  "/rooms/"),
    ("POST", "/rooms/"),
    ("GET",  "/notices/"),
    ("POST", "/notices/"),
    ("GET",  "/notifications/"),
    ("GET",  "/notifications/unread-count"),
    ("POST", "/notifications/send"),
    ("GET",  "/emergency/active"),
    ("GET",  "/emergency/history"),
    ("POST", "/emergency/sos"),
    ("GET",  "/emergency-hotline/"),
    ("GET",  "/emergency-hotline/contacts"),
    ("POST", "/emergency-hotline/"),
]

BAD_TOKENS = {
    "no_token":      None,
    "empty_token":   "",
    "malformed":     "Bearer obviouslyfaketoken",
    "wrong_alg":     "eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiIxIiwiZXhwIjo5OTk5OTk5OTk5fQ.",
    "expired_like":  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxIiwiZXhwIjoxfQ.xxxxxxxx",
    "another_bad":   "Bearer just_another_bad_token_for_coverage",
}

def run():
    import requests as _req, concurrent.futures as cf
    results = []
    total = 0

    def test_one(token_label, bad_token, method, path):
        url = f"{API_BASE}{path}"
        headers = {}
        if bad_token is not None:
            headers["Authorization"] = f"Bearer {bad_token}"
        try:
            t0 = time.time()
            resp = _req.request(method, url, headers=headers, timeout=10,
                                json={} if method in ("POST","PUT","PATCH") else None)
            elapsed = round((time.time() - t0) * 1000)
            return token_label, method, path, resp.status_code, elapsed
        except Exception:
            return token_label, method, path, "ERR", 0

    tasks = [
        (label, tok, method, path)
        for label, tok in BAD_TOKENS.items()
        for method, path in PROTECTED_ENDPOINTS
    ]

    with cf.ThreadPoolExecutor(max_workers=8) as ex:
        futs = {ex.submit(test_one, *t): t for t in tasks}
        for fut in cf.as_completed(futs):
            token_label, method, path, status, elapsed = fut.result()
            total += 1
            finding = isinstance(status, int) and 200 <= status < 300
            severity = "critical" if finding else "info"
            note = f"Token={token_label}"
            if finding:
                note += f" -> AUTHBYPASS: got {status}"
            r = make_record(path, method, f"unauthenticated/{token_label}",
                            status, [401, 403], finding, severity, elapsed,
                            CATEGORY, note)
            results.append(r)
            sym = "[!]" if finding else "[OK]"
            print(f"  {sym} {method:6s} {path:50s} [{token_label:12s}] -> {status}")

    save_results(results, "tmp_test_authn_bypass.json")
    findings = [r for r in results if r["finding"]]
    print(f"\n  AuthN Bypass - {total} tests, {len(findings)} findings\n")

if __name__ == "__main__":
    run()
