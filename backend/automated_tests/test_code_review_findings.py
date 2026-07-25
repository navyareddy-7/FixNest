"""
Static code-review findings for AuthZ, RBAC, and IDOR that could not be
live-tested because the Supabase DB was unreachable from the test environment.

These are HIGH-CONFIDENCE findings based on direct source code inspection.
"""
import json, datetime
from pathlib import Path

FINDINGS = [
    # ── AuthZ / Missing role checks on emergency endpoints ────────────────────
    {
        "endpoint":          "/api/emergency/{id}/acknowledge",
        "method":            "PUT",
        "role":              "student (any authenticated)",
        "status":            "200 (expected)",
        "expected_status":   "403",
        "finding":           False,
        "severity":          "high",
        "response_time_ms":  0,
        "test_category":     "authz_privesc",
        "note":              "[CODE REVIEW] emergency.py:354 — acknowledge_emergency uses get_current_user (any auth). "
                             "No role check. Any authenticated user (student, worker, etc.) can acknowledge any emergency. "
                             "Expected: only hostel_admin/super_admin/assigned_worker should acknowledge.",
        "timestamp":         datetime.datetime.utcnow().isoformat() + "Z",
    },
    {
        "endpoint":          "/api/emergency/{id}/resolve",
        "method":            "PUT",
        "role":              "student (any authenticated)",
        "status":            "200 (expected)",
        "expected_status":   "403",
        "finding":           False,
        "severity":          "high",
        "response_time_ms":  0,
        "test_category":     "authz_privesc",
        "note":              "[CODE REVIEW] emergency.py:402 — resolve_emergency uses get_current_user (any auth). "
                             "No role restriction. Any authenticated user can resolve any emergency. "
                             "Expected: only admins or assigned worker should resolve.",
        "timestamp":         datetime.datetime.utcnow().isoformat() + "Z",
    },
    {
        "endpoint":          "/api/emergency/{id}/escalate",
        "method":            "POST",
        "role":              "student (any authenticated)",
        "status":            "200 (expected)",
        "expected_status":   "403",
        "finding":           False,
        "severity":          "high",
        "response_time_ms":  0,
        "test_category":     "authz_privesc",
        "note":              "[CODE REVIEW] emergency.py:471 — escalate_emergency uses get_current_user (any auth). "
                             "Any user can escalate any emergency to any level. "
                             "Expected: only admins should trigger escalation.",
        "timestamp":         datetime.datetime.utcnow().isoformat() + "Z",
    },
    {
        "endpoint":          "/api/emergency/{id}/cancel",
        "method":            "PUT",
        "role":              "worker (not owner)",
        "status":            "200 (expected)",
        "expected_status":   "403",
        "finding":           False,
        "severity":          "medium",
        "response_time_ms":  0,
        "test_category":     "authz_privesc",
        "note":              "[CODE REVIEW] emergency.py:449 — cancel_emergency: workers can cancel any emergency "
                             "(only student ownership is checked; workers bypass that check). "
                             "Expected: workers should not be able to cancel emergencies not assigned to them.",
        "timestamp":         datetime.datetime.utcnow().isoformat() + "Z",
    },

    # ── CORS Wildcard ─────────────────────────────────────────────────────────
    {
        "endpoint":          "ALL endpoints (CORS policy)",
        "method":            "OPTIONS",
        "role":              "unauthenticated",
        "status":            "200",
        "expected_status":   "origin-restricted",
        "finding":           False,
        "severity":          "medium",
        "response_time_ms":  0,
        "test_category":     "rbac_matrix",
        "note":              "[CODE REVIEW] app/main.py:93 — allow_origins=['*'] — wildcard CORS. "
                             "Allows ANY origin to make credentialed requests. "
                             "Should restrict to known mobile app / admin origins.",
        "timestamp":         datetime.datetime.utcnow().isoformat() + "Z",
    },

    # ── No Rate Limiting ──────────────────────────────────────────────────────
    {
        "endpoint":          "/api/auth/login",
        "method":            "POST",
        "role":              "unauthenticated",
        "status":            "N/A",
        "expected_status":   "429 after burst",
        "finding":           False,
        "severity":          "high",
        "response_time_ms":  0,
        "test_category":     "rate_limit",
        "note":              "[CODE REVIEW + LIVE TEST] No rate-limiting middleware in FastAPI app. "
                             "30-request burst to /auth/login returned 0 x 429. Brute-force attacks are unmitigated. "
                             "Recommendation: add slowapi / fastapi-limiter middleware.",
        "timestamp":         datetime.datetime.utcnow().isoformat() + "Z",
    },

    # ── JWT Long Expiry ───────────────────────────────────────────────────────
    {
        "endpoint":          "/api/auth/login",
        "method":            "POST",
        "role":              "all",
        "status":            "N/A",
        "expected_status":   "token_expiry <= 24h",
        "finding":           False,
        "severity":          "medium",
        "response_time_ms":  0,
        "test_category":     "authn_bypass",
        "note":              "[CODE REVIEW] config.py ACCESS_TOKEN_EXPIRE_MINUTES=11520 (8 days). "
                             "JWT tokens remain valid for 8 days. No refresh token or revocation mechanism. "
                             "Stolen tokens remain usable for up to 8 days. "
                             "Recommendation: reduce to 15-60 min + implement refresh tokens.",
        "timestamp":         datetime.datetime.utcnow().isoformat() + "Z",
    },

    # ── IDOR: complaint access ─────────────────────────────────────────────────
    {
        "endpoint":          "/api/complaints/{id}",
        "method":            "GET",
        "role":              "worker",
        "status":            "200 (expected)",
        "expected_status":   "403 for unassigned complaints",
        "finding":           False,
        "severity":          "medium",
        "response_time_ms":  0,
        "test_category":     "idor",
        "note":              "[CODE REVIEW] complaints.py:179 — GET /complaints/{id}: worker can view any complaint "
                             "(only student ownership is checked; worker check only applies to students). "
                             "A worker can view complaints not assigned to them by hitting the /complaints/{id} endpoint directly.",
        "timestamp":         datetime.datetime.utcnow().isoformat() + "Z",
    },

    # ── No JWT Revocation ─────────────────────────────────────────────────────
    {
        "endpoint":          "ALL auth-protected endpoints",
        "method":            "ALL",
        "role":              "all",
        "status":            "N/A",
        "expected_status":   "revoked_token=401",
        "finding":           False,
        "severity":          "medium",
        "response_time_ms":  0,
        "test_category":     "token_tampering",
        "note":              "[CODE REVIEW] No token blacklist or revocation mechanism. "
                             "Once a JWT is issued, it cannot be invalidated until expiry (8 days). "
                             "Logout is client-side only. Compromised tokens remain valid.",
        "timestamp":         datetime.datetime.utcnow().isoformat() + "Z",
    },

    # ── Verbose Error in .env.example ─────────────────────────────────────────
    {
        "endpoint":          "FILE:.env.example",
        "method":            "STATIC",
        "role":              "codebase",
        "status":            "N/A",
        "expected_status":   "placeholder values only",
        "finding":           False,
        "severity":          "medium",
        "response_time_ms":  0,
        "test_category":     "hardcoded_creds",
        "note":              "[CODE REVIEW] .env.example contains a real-looking Supabase DB URL pattern. "
                             "Developers following this template may commit real credentials.",
        "timestamp":         datetime.datetime.utcnow().isoformat() + "Z",
    },

    # ── DEBUG print statements in production ──────────────────────────────────
    {
        "endpoint":          "/api/admin/users/{id}",
        "method":            "GET",
        "role":              "hostel_admin",
        "status":            "N/A",
        "expected_status":   "no debug output",
        "finding":           False,
        "severity":          "low",
        "response_time_ms":  0,
        "test_category":     "hardcoded_creds",
        "note":              "[CODE REVIEW] admin.py:329,346 — print(f'[DEBUG] GET /admin/users/{user_id}...') "
                             "These debug prints leak user IDs, admin IDs, and role info to server logs in production. "
                             "Replace with structured logging at DEBUG level.",
        "timestamp":         datetime.datetime.utcnow().isoformat() + "Z",
    },
]

def run():
    out = Path(__file__).parent / "tmp_test_code_review_findings.json"
    with open(out, "w") as f:
        json.dump(FINDINGS, f, indent=2, default=str)
    
    print(f"  [+] Code-review findings: {len(FINDINGS)} records saved -> tmp_test_code_review_findings.json")
    
    by_sev = {}
    for r in FINDINGS:
        s = r["severity"]
        by_sev[s] = by_sev.get(s, 0) + 1
    
    for sev in ["critical","high","medium","low"]:
        if sev in by_sev:
            print(f"  [!] {sev.upper():8s}: {by_sev[sev]} findings")

if __name__ == "__main__":
    run()
