"""
Test Category 3 - IDOR (Insecure Direct Object Reference)
Probes integer IDs to reach another user's objects.
A student accessing another student's complaint = FINDING (high).
A worker accessing another worker's notifications = FINDING (high).
Strategy: iterate IDs 1..20; any 200 for an object not owned = finding.
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from helpers import req, make_record, save_results, symbol, get_token
import requests as _req, json, time

CATEGORY = "idor"

def get_my_id(role: str) -> int | None:
    """Get the user ID for the logged-in role."""
    from helpers import API_BASE, auth_headers
    headers = auth_headers(role)
    try:
        r = _req.get(f"{API_BASE}/auth/me", headers=headers, timeout=10)
        if r.status_code == 200:
            return r.json().get("id")
    except:
        pass
    return None

def get_my_complaint_ids(role: str) -> list[int]:
    from helpers import API_BASE, auth_headers
    headers = auth_headers(role)
    try:
        r = _req.get(f"{API_BASE}/complaints/", headers=headers, timeout=10)
        if r.status_code == 200:
            return [c["id"] for c in r.json()]
    except:
        pass
    return []

def get_my_notification_ids(role: str) -> list[int]:
    from helpers import API_BASE, auth_headers
    headers = auth_headers(role)
    try:
        r = _req.get(f"{API_BASE}/notifications/", headers=headers, timeout=10)
        if r.status_code == 200:
            return [n["id"] for n in r.json()]
    except:
        pass
    return []

def run():
    results = []

    # ── 3a: IDOR on /complaints/{id} - student accessing other students' complaints ──
    print("  [*] IDOR: /complaints/{id} - student vs other complaints")
    student_own_ids = set(get_my_complaint_ids("student"))
    for probe_id in range(1, 31):
        resp, elapsed = req("GET", f"/complaints/{probe_id}", role="student")
        if resp is None:
            continue
        status = resp.status_code
        # If we got 200 and the complaint is NOT ours -> IDOR
        if status == 200:
            try:
                data = resp.json()
                student_tok_id = get_my_id("student")
                owner_id = data.get("student_id")
                is_mine = (owner_id == student_tok_id) or (probe_id in student_own_ids)
                finding = not is_mine
            except:
                finding = False
        else:
            finding = False

        severity = "high" if finding else "info"
        note = f"IDOR: student accessed complaint id={probe_id}"
        if finding:
            note += " -> owns complaint that belongs to another user"

        r = make_record(f"/complaints/{probe_id}", "GET", "student", status,
                        [200, 403, 404], finding, severity, elapsed, CATEGORY, note)
        results.append(r)
        sym = symbol(finding, severity)
        print(f"    {sym} GET /complaints/{probe_id} -> {status}  {'IDOR!' if finding else ''}")

    # ── 3b: IDOR on /notifications/{id}/read ─────────────────────────────────
    print("  [*] IDOR: /notifications/{id}/read - cross-user mark-read")
    student_notif_ids = set(get_my_notification_ids("student"))
    worker_notif_ids  = set(get_my_notification_ids("worker"))

    for probe_id in range(1, 21):
        # student tries to mark a worker's notification as read
        resp, elapsed = req("PUT", f"/notifications/{probe_id}/read", role="student")
        if resp is None:
            continue
        status = resp.status_code
        if status == 200:
            is_mine = probe_id in student_notif_ids
            finding = not is_mine
        else:
            finding = False

        severity = "high" if finding else "info"
        note = f"IDOR: student mark-read notification id={probe_id}"
        if finding:
            note += " -> cross-user IDOR"

        r = make_record(f"/notifications/{probe_id}/read", "PUT", "student",
                        status, [200, 403, 404], finding, severity, elapsed,
                        CATEGORY, note)
        results.append(r)
        if finding:
            print(f"    [!] PUT /notifications/{probe_id}/read -> {status}  IDOR!")

    # ── 3c: IDOR on /admin/users/{id} - hostel_admin accessing cross-hostel users ──
    print("  [*] IDOR: /admin/users/{id} - hostel_admin cross-hostel access")
    admin_id = get_my_id("hostel_admin")
    for probe_id in range(1, 21):
        if probe_id == admin_id:
            continue
        resp, elapsed = req("GET", f"/admin/users/{probe_id}", role="hostel_admin")
        if resp is None:
            continue
        status = resp.status_code
        if status == 200:
            try:
                data = resp.json()
                user_hostel = data.get("hostel_id")
                from helpers import API_BASE, auth_headers
                import requests as _r
                me_resp = _r.get(f"{API_BASE}/auth/me",
                                 headers=auth_headers("hostel_admin"), timeout=10)
                my_hostel = me_resp.json().get("hostel_id") if me_resp.status_code == 200 else None
                finding = (user_hostel is not None and my_hostel is not None
                           and user_hostel != my_hostel)
            except:
                finding = False
        else:
            finding = False

        severity = "high" if finding else "info"
        note = f"IDOR: hostel_admin accessed user id={probe_id}"
        if finding:
            note += " -> cross-hostel IDOR"
        r = make_record(f"/admin/users/{probe_id}", "GET", "hostel_admin",
                        status, [200, 403, 404], finding, severity, elapsed,
                        CATEGORY, note)
        results.append(r)
        if finding:
            print(f"    [!] GET /admin/users/{probe_id} -> {status}  IDOR!")

    # ── 3d: IDOR on /emergency/{id} - student accessing another's emergency ───
    print("  [*] IDOR: /emergency/{id} - student cross-user access")
    my_student_id = get_my_id("student")
    for probe_id in range(1, 16):
        resp, elapsed = req("GET", f"/emergency/{probe_id}", role="student")
        if resp is None:
            continue
        status = resp.status_code
        if status == 200:
            try:
                data = resp.json()
                finding = data.get("student_id") != my_student_id
            except:
                finding = False
        else:
            finding = False
        severity = "high" if finding else "info"
        note = f"IDOR: student accessed emergency id={probe_id}"
        if finding:
            note += " -> cross-user IDOR"
        r = make_record(f"/emergency/{probe_id}", "GET", "student",
                        status, [200, 403, 404], finding, severity, elapsed,
                        CATEGORY, note)
        results.append(r)
        if finding:
            print(f"    [!] GET /emergency/{probe_id} -> {status}  IDOR!")

    save_results(results, "tmp_test_idor.json")
    findings = [r for r in results if r["finding"]]
    print(f"\n  IDOR - {len(results)} tests, {len(findings)} findings\n")

if __name__ == "__main__":
    run()
