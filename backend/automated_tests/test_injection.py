"""
Test Category 6 - Injection Probes (Detection Only)
SQLi / NoSQLi payloads in string params and path segments.
We NEVER extract data - we only look for anomalous responses:
  - 500 errors (possible unhandled exception)
  - Response-time spike > 3 000 ms (possible time-based blind SQLi)
  - Error strings in the body (DB error leakage)
"""
import sys, os, time
sys.path.insert(0, os.path.dirname(__file__))
from helpers import req, make_record, save_results, symbol, API_BASE, auth_headers
import requests as _req

CATEGORY = "injection"

# Detection payloads - NOT exploiting, just triggering error paths
SQLI_PAYLOADS = [
    "' OR '1'='1",
    "1; DROP TABLE users--",
    "1' AND SLEEP(3)--",
    "1 UNION SELECT NULL--",
    "' OR 1=1--",
    "\\x00",
    "admin'--",
    "1 OR 1=1",
    "' WAITFOR DELAY '0:0:3'--",
]

NOSQL_PAYLOADS = [
    '{"$gt": ""}',
    '{"$ne": null}',
    '{"$where": "sleep(3000)"}',
]

TIME_THRESHOLD_MS = 3000  # flag if response > 3s
ERROR_KEYWORDS = ["sqlalchemy", "psycopg", "syntax error", "relation",
                  "column", "pg_catalog", "traceback", "exception",
                  "pymongo", "mongodb", "database error", "ORA-"]

def probe(method: str, url: str, role: str, payload_str: str,
          as_query: bool = True, param_name: str = "q") -> tuple[int | str, int, str]:
    headers = auth_headers(role)
    time.sleep(0.3)
    t0 = time.time()
    try:
        if as_query:
            resp = _req.request(method, url, headers=headers,
                                params={param_name: payload_str}, timeout=15)
        else:
            body = {param_name: payload_str}
            headers["Content-Type"] = "application/json"
            import json as _json
            resp = _req.request(method, url, headers=headers,
                                data=_json.dumps(body), timeout=15)
        elapsed = round((time.time() - t0) * 1000)
        return resp.status_code, elapsed, resp.text[:500]
    except Exception as e:
        elapsed = round((time.time() - t0) * 1000)
        return "NET_ERR", elapsed, str(e)


def check_anomaly(status: int | str, elapsed: int, body: str) -> tuple[bool, str]:
    if status == 500:
        return True, f"Server 500 on injection probe"
    if elapsed > TIME_THRESHOLD_MS:
        return True, f"Time-spike {elapsed}ms - possible blind SQLi"
    body_lower = body.lower()
    for kw in ERROR_KEYWORDS:
        if kw in body_lower:
            return True, f"DB error keyword '{kw}' in response"
    return False, ""


def run():
    results = []

    # ── 6a: /admin/users/search?query=<payload> ───────────────────────────────
    print("  [*] Injection: /admin/users/search?query")
    for payload in SQLI_PAYLOADS:
        url = f"{API_BASE}/admin/users/search"
        status, elapsed, body = probe("GET", url, "hostel_admin", payload, True, "query")
        finding, reason = check_anomaly(status, elapsed, body)
        severity = "high" if finding else "info"
        note = f"SQLi probe on users/search: {payload[:40]}"
        if finding:
            note += f" -> {reason}"
        r = make_record("/admin/users/search", "GET", "hostel_admin",
                        status, [200, 400, 422], finding, severity, elapsed, CATEGORY, note)
        results.append(r)
        sym = symbol(finding, severity)
        print(f"    {sym} users/search [{payload[:30]:30s}] -> {status} ({elapsed}ms)")

    # ── 6b: /complaints/search?q=<payload> ───────────────────────────────────
    print("  [*] Injection: /complaints/search?q")
    for payload in SQLI_PAYLOADS:
        url = f"{API_BASE}/complaints/search"
        status, elapsed, body = probe("GET", url, "student", payload, True, "q")
        finding, reason = check_anomaly(status, elapsed, body)
        severity = "high" if finding else "info"
        note = f"SQLi probe on complaints/search: {payload[:40]}"
        if finding:
            note += f" -> {reason}"
        r = make_record("/complaints/search", "GET", "student",
                        status, [200, 400, 422], finding, severity, elapsed, CATEGORY, note)
        results.append(r)
        sym = symbol(finding, severity)
        print(f"    {sym} complaints/search [{payload[:30]:30s}] -> {status} ({elapsed}ms)")

    # ── 6c: Path injection - /complaints/<payload> ────────────────────────────
    print("  [*] Injection: /complaints/{id} path segment")
    path_payloads = ["../admin", "1; DROP--", "'", "1 OR 1=1", "0x1"]
    for payload in path_payloads:
        import urllib.parse
        encoded = urllib.parse.quote(payload, safe="")
        url = f"{API_BASE}/complaints/{encoded}"
        headers = auth_headers("student")
        time.sleep(0.2)
        t0 = time.time()
        try:
            resp = _req.get(url, headers=headers, timeout=12)
            elapsed = round((time.time() - t0) * 1000)
            status, body = resp.status_code, resp.text[:500]
        except Exception as e:
            status, elapsed, body = "NET_ERR", 0, str(e)
        finding, reason = check_anomaly(status, elapsed, body)
        severity = "medium" if finding else "info"
        note = f"Path injection: {payload}"
        if finding:
            note += f" -> {reason}"
        r = make_record(f"/complaints/{payload}", "GET", "student",
                        status, [400, 404, 422], finding, severity, elapsed, CATEGORY, note)
        results.append(r)
        if finding:
            print(f"    [!] /complaints/{payload} -> {status} - {reason}")

    # ── 6d: Body injection in POST /auth/login ────────────────────────────────
    print("  [*] Injection: POST /auth/login body")
    for payload in SQLI_PAYLOADS[:5]:
        url = f"{API_BASE}/auth/login"
        time.sleep(0.3)
        t0 = time.time()
        try:
            resp = _req.post(url,
                             data={"username": payload, "password": payload},
                             headers={"Content-Type": "application/x-www-form-urlencoded"},
                             timeout=12)
            elapsed = round((time.time() - t0) * 1000)
            status, body = resp.status_code, resp.text[:500]
        except Exception as e:
            status, elapsed, body = "NET_ERR", 0, str(e)
        finding, reason = check_anomaly(status, elapsed, body)
        severity = "high" if finding else "info"
        note = f"SQLi in login: {payload[:40]}"
        if finding:
            note += f" -> {reason}"
        r = make_record("/auth/login", "POST", "unauthenticated",
                        status, [400], finding, severity, elapsed, CATEGORY, note)
        results.append(r)
        sym = symbol(finding, severity)
        print(f"    {sym} login [{payload[:30]:30s}] -> {status} ({elapsed}ms)")

    save_results(results, "tmp_test_injection.json")
    findings = [r for r in results if r["finding"]]
    print(f"\n  Injection - {len(results)} tests, {len(findings)} findings\n")

if __name__ == "__main__":
    run()
