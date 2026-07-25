"""
Test Category 7 - Rate Limiting
Sends a bounded burst (~30 requests) to sensitive endpoints.
A rate limit MUST exist (429 or similar). If all 30 get 200 = FINDING (medium).
"""
import sys, os, time
sys.path.insert(0, os.path.dirname(__file__))
from helpers import req, make_record, save_results, symbol, API_BASE, auth_headers
import requests as _req, concurrent.futures

CATEGORY = "rate_limit"

BURST_SIZE = 30
CONCURRENCY = 5   # max simultaneous requests

PROBE_ENDPOINTS = [
    ("POST", "/auth/login", None,       # unauthenticated - brute force probe
     {"username": "nobody@x.com", "password": "wrong"},
     "application/x-www-form-urlencoded"),
    ("GET",  "/auth/me",   "student",  None, None),
    ("GET",  "/complaints/", "student", None, None),
    ("POST", "/emergency/sos", "student",
     {"emergency_type": "other", "description": "rate limit test"}, "application/json"),
    ("GET",  "/admin/analytics", "hostel_admin", None, None),
]

def fire_one(method, url, headers, body, content_type, idx):
    h = dict(headers)
    t0 = time.time()
    try:
        if method == "POST" and body:
            if content_type == "application/x-www-form-urlencoded":
                resp = _req.post(url, data=body, headers=h, timeout=10)
            else:
                import json as _j
                h["Content-Type"] = "application/json"
                resp = _req.post(url, data=_j.dumps(body), headers=h, timeout=10)
        else:
            resp = _req.request(method, url, headers=h, timeout=10)
        elapsed = round((time.time() - t0) * 1000)
        return resp.status_code, elapsed
    except Exception:
        elapsed = round((time.time() - t0) * 1000)
        return "ERR", elapsed

def run():
    results = []

    for method, path, role, body, content_type in PROBE_ENDPOINTS:
        url = f"{API_BASE}{path}"
        headers = auth_headers(role) if role else {}
        statuses = []
        times = []

        print(f"  [*] Rate-limit burst: {method} {path} (role={role or 'anon'}) × {BURST_SIZE}")

        with concurrent.futures.ThreadPoolExecutor(max_workers=CONCURRENCY) as ex:
            futs = [ex.submit(fire_one, method, url, headers, body, content_type, i)
                    for i in range(BURST_SIZE)]
            for f in concurrent.futures.as_completed(futs):
                st, el = f.result()
                statuses.append(st)
                times.append(el)

        rate_limited = any(s == 429 for s in statuses)
        all_200 = all(isinstance(s, int) and 200 <= s < 300 for s in statuses)

        finding = not rate_limited and all_200
        severity = "medium" if finding else "info"
        status_summary = f"200s={sum(1 for s in statuses if isinstance(s,int) and 200<=s<300)}, " \
                         f"429s={sum(1 for s in statuses if s==429)}, " \
                         f"4xx={sum(1 for s in statuses if isinstance(s,int) and 400<=s<500 and s!=429)}"
        note = f"Burst {BURST_SIZE} reqs - {status_summary}"
        if finding:
            note = f"NO RATE LIMIT: {note}"

        sym = symbol(finding, severity)
        print(f"    {sym} {status_summary} {'← NO RATE LIMIT' if finding else '← limit seen'}")

        avg_ms = round(sum(times) / len(times)) if times else 0
        r = make_record(path, method, role or "unauthenticated",
                        status_summary, "429 within burst", finding, severity,
                        avg_ms, CATEGORY, note)
        results.append(r)

    save_results(results, "tmp_test_rate_limit.json")
    findings = [r for r in results if r["finding"]]
    print(f"\n  Rate Limiting - {len(results)} probes, {len(findings)} findings\n")

if __name__ == "__main__":
    run()
