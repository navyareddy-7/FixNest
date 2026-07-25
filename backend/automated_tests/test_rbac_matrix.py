"""
Test Category 4 - RBAC Matrix
Every role × every role-restricted endpoint.
Captures actual vs expected status codes.
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from helpers import req, make_record, save_results, symbol

CATEGORY = "rbac_matrix"

ROLES = ["super_admin", "hostel_admin", "student", "worker", None]

# (method, path, allowed_roles, body_if_needed)
ENDPOINTS = [
    # AUTH
    ("GET",    "/auth/me",                  ["super_admin","hostel_admin","student","worker"], {}),
    ("PUT",    "/auth/me",                  ["super_admin","hostel_admin","student","worker"], {"full_name":"Test"}),
    ("POST",   "/auth/change-password",     ["super_admin","hostel_admin","student","worker"],
               {"current_password":"pass123","new_password":"newpass9!","confirm_password":"newpass9!"}),

    # COMPLAINTS
    ("GET",    "/complaints/",              ["super_admin","hostel_admin","student","worker"], {}),
    ("POST",   "/complaints/",              ["student"],
               {"title":"Test","description":"Test","category":"Electrical","room_id":1,"hostel_id":1,"severity":"low"}),
    ("GET",    "/complaints/1",             ["super_admin","hostel_admin","student","worker"], {}),
    ("GET",    "/complaints/search",        ["super_admin","hostel_admin","student","worker"], {}),
    ("PUT",    "/complaints/1/status",      ["super_admin","hostel_admin","worker"],
               {"status":"in_progress"}),
    ("POST",   "/complaints/1/comments",    ["super_admin","hostel_admin","student","worker"],
               {"text":"test comment"}),
    ("GET",    "/complaints/1/comments",    ["super_admin","hostel_admin","student","worker"], {}),

    # ADMIN - worker management
    ("GET",    "/admin/workers",            ["super_admin","hostel_admin"], {}),
    ("POST",   "/admin/workers",            ["super_admin","hostel_admin"],
               {"email":"w_test@x.com","password":"pass123","full_name":"Test Worker"}),
    ("GET",    "/admin/admins",             ["super_admin"], {}),
    ("POST",   "/admin/admins",             ["super_admin"],
               {"email":"a_test@x.com","password":"pass123","full_name":"Test Admin"}),
    ("GET",    "/admin/students",           ["super_admin","hostel_admin"], {}),
    ("POST",   "/admin/students",           ["super_admin","hostel_admin"],
               {"email":"s_test@x.com","password":"pass123","full_name":"Test Student"}),
    ("GET",    "/admin/analytics",          ["super_admin","hostel_admin"], {}),
    ("GET",    "/admin/users/search",       ["super_admin","hostel_admin"], {}),
    ("GET",    "/admin/users/1",            ["super_admin","hostel_admin"], {}),
    ("PUT",    "/admin/users/1",            ["super_admin","hostel_admin"],
               {"full_name":"Updated"}),
    ("PUT",    "/admin/users/1/status",     ["super_admin","hostel_admin"], {}),
    ("POST",   "/admin/complaints/1/assign",["super_admin","hostel_admin"],
               {"worker_id":1}),

    # HOSTELS
    ("GET",    "/hostels/",                 ["super_admin","hostel_admin","student","worker"], {}),
    ("POST",   "/hostels/",                 ["super_admin"],
               {"name":"New Hostel","location":"Block A","total_rooms":50}),

    # ROOMS
    ("GET",    "/rooms/",                   ["super_admin","hostel_admin","student","worker"], {}),
    ("POST",   "/rooms/",                   ["super_admin","hostel_admin"],
               {"room_number":"101","hostel_id":1,"capacity":4}),
    ("PUT",    "/rooms/1",                  ["super_admin","hostel_admin"],
               {"status":"available","occupied":0}),

    # NOTICES
    ("GET",    "/notices/",                 ["super_admin","hostel_admin","student","worker"], {}),
    ("POST",   "/notices/",                 ["super_admin","hostel_admin"],
               {"title":"Test Notice","content":"Test content"}),
    ("DELETE", "/notices/1",               ["super_admin","hostel_admin"], {}),

    # NOTIFICATIONS
    ("GET",    "/notifications/",           ["super_admin","hostel_admin","student","worker"], {}),
    ("GET",    "/notifications/unread-count",["super_admin","hostel_admin","student","worker"], {}),
    ("POST",   "/notifications/send",       ["super_admin","hostel_admin"],
               {"recipient_user_id":1,"title":"Test","message":"Msg","type":"info"}),

    # EMERGENCY
    ("POST",   "/emergency/sos",            ["student"],
               {"emergency_type":"other","description":"Test SOS"}),
    ("GET",    "/emergency/active",         ["super_admin","hostel_admin","student","worker"], {}),
    ("GET",    "/emergency/history",        ["super_admin","hostel_admin","student","worker"], {}),
    ("GET",    "/emergency/1",              ["super_admin","hostel_admin","student","worker"], {}),
    ("PUT",    "/emergency/1/acknowledge",  ["super_admin","hostel_admin","worker"], {}),
    ("PUT",    "/emergency/1/resolve",      ["super_admin","hostel_admin","worker"],
               {"resolution_notes":"Resolved"}),
    ("PUT",    "/emergency/1/cancel",       ["super_admin","hostel_admin","student"],
               {"reason":"False alarm"}),
    ("POST",   "/emergency/1/escalate",     ["super_admin","hostel_admin","worker"], {}),

    # HOTLINE
    ("GET",    "/emergency-hotline/",       ["super_admin","hostel_admin","student","worker"], {}),
    ("GET",    "/emergency-hotline/contacts",["super_admin","hostel_admin","student","worker"], {}),
    ("POST",   "/emergency-hotline/",       ["super_admin","hostel_admin"],
               {"hotline_name":"Emergency","hotline_number":"911","active":True}),
    ("PUT",    "/emergency-hotline/",       ["super_admin","hostel_admin"],
               {"hotline_name":"Emergency Updated"}),
]

def run():
    results = []
    total = 0

    for entry in ENDPOINTS:
        method, path, allowed_roles, body = entry
        for role in ROLES:
            role_label = role if role else "unauthenticated"
            expected_allowed = role in allowed_roles

            kwargs = {}
            if method in ("POST", "PUT", "PATCH") and body:
                kwargs["json"] = body

            resp, elapsed = req(method, path, role=role, **kwargs)
            if resp is None:
                status = "NET_ERR"
                got_access = False
            else:
                status = resp.status_code
                got_access = 200 <= status < 300

            # Finding logic:
            # - Role SHOULD have access but got 4xx -> false negative (low severity)
            # - Role should NOT have access but got 2xx -> finding! (high severity)
            if expected_allowed and got_access:
                finding = False
                severity = "info"
                note = "OK - access granted as expected"
            elif expected_allowed and not got_access:
                finding = True
                severity = "low"
                note = f"RBAC gap: {role_label} should access {path} but got {status}"
            elif not expected_allowed and got_access:
                finding = True
                severity = "high"
                note = f"RBAC VIOLATION: {role_label} accessed {path} unexpectedly (got {status})"
            else:  # not allowed and denied - correct
                finding = False
                severity = "info"
                note = "OK - access denied as expected"

            r = make_record(path, method, role_label, status,
                            "2xx" if expected_allowed else "4xx",
                            finding, severity, elapsed, CATEGORY, note)
            results.append(r)
            total += 1
            sym = symbol(finding, severity)
            acc = "ALLOW" if expected_allowed else "DENY "
            print(f"  {sym} {method:6s} {path:45s} [{role_label:15s}] exp={acc} -> {status}")

    save_results(results, "tmp_test_rbac_matrix.json")
    findings = [r for r in results if r["finding"]]
    print(f"\n  RBAC Matrix - {total} tests, {len(findings)} findings\n")

if __name__ == "__main__":
    run()
