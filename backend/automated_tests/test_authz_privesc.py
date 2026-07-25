"""
Test Category 2 - Authorization / Privilege Escalation
Low-privilege roles calling high-privilege endpoints.
Expected: 403. 2xx or 404 (when 403 expected) = FINDING.
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from helpers import req, make_record, save_results, symbol

CATEGORY = "authz_privesc"

# (method, path, roles_that_SHOULD_be_denied, expected_status_for_denied)
PRIVILEGE_CHECKS = [
    # Super-admin only
    ("POST",   "/admin/admins",           ["student","worker","hostel_admin"], 403),
    ("GET",    "/admin/admins",           ["student","worker","hostel_admin"], 403),
    ("PUT",    "/admin/admins/1",         ["student","worker","hostel_admin"], 403),
    ("DELETE", "/admin/admins/1",         ["student","worker","hostel_admin"], 403),
    ("POST",   "/hostels/",              ["student","worker","hostel_admin"], 403),

    # Admin only (hostel_admin or super_admin)
    ("GET",    "/admin/workers",          ["student","worker"], 403),
    ("POST",   "/admin/workers",          ["student","worker"], 403),
    ("GET",    "/admin/students",         ["student","worker"], 403),
    ("POST",   "/admin/students",         ["student","worker"], 403),
    ("GET",    "/admin/analytics",        ["student","worker"], 403),
    ("GET",    "/admin/users/search",     ["student","worker"], 403),
    ("GET",    "/admin/users/1",          ["student","worker"], 403),
    ("PUT",    "/admin/users/1",          ["student","worker"], 403),
    ("DELETE", "/admin/users/1",          ["student","worker"], 403),
    ("PUT",    "/admin/users/1/status",   ["student","worker"], 403),
    ("POST",   "/admin/complaints/1/assign", ["student","worker"], 403),
    ("POST",   "/rooms/",                ["student","worker"], 403),
    ("PUT",    "/rooms/1",               ["student","worker"], 403),
    ("POST",   "/notices/",              ["student","worker"], 403),
    ("DELETE", "/notices/1",             ["student","worker"], 403),
    ("POST",   "/notifications/send",    ["student","worker"], 403),
    ("POST",   "/emergency-hotline/",    ["student","worker"], 403),
    ("PUT",    "/emergency-hotline/",    ["student","worker"], 403),

    # Worker or admin only (status updates)
    ("PUT",    "/complaints/1/status",   ["student"], 403),
]

def run():
    results = []
    total = 0

    for method, path, denied_roles, expected in PRIVILEGE_CHECKS:
        for role in denied_roles:
            body = {}
            # Supply minimal body to prevent 422 from masking the authz error
            if method in ("POST", "PUT"):
                body = {"name": "test", "title": "test", "description": "test",
                        "status": "in_progress", "email": "x@x.com", "password": "pass"}

            resp, elapsed = req(method, path, role=role, json=body)
            if resp is None:
                status = "NET_ERR"
                finding = False
            else:
                status = resp.status_code
                # Finding: received 200-299 (access granted to denied role)
                finding = 200 <= status < 300

            severity = "critical" if finding else "info"
            note = f"Role {role} called {method} {path}"
            if finding:
                note += f" -> PRIVESC: got {status}"

            r = make_record(path, method, role, status, expected,
                            finding, severity, elapsed, CATEGORY, note)
            results.append(r)
            total += 1
            sym = symbol(finding, severity)
            print(f"  {sym} {method:6s} {path:45s} [{role:12s}] -> {status}")

    save_results(results, "tmp_test_authz_privesc.json")
    findings = [r for r in results if r["finding"]]
    print(f"\n  AuthZ/PrivEsc - {total} tests, {len(findings)} findings\n")

if __name__ == "__main__":
    run()
