"""
Shared helpers for all FixNest DAST test modules.
Reads BASE_URL + credentials from automated_tests/input.json at runtime.
"""
import json, os, time, datetime
try:
    import requests
    _http = requests
except ImportError:
    import httpx as requests  # httpx is compatible enough for our usage
    _http = requests
from pathlib import Path

# ── Load config ───────────────────────────────────────────────────────────────
INPUT_FILE = Path(__file__).parent / "input.json"
with open(INPUT_FILE) as f:
    _cfg = json.load(f)

BASE_URL = _cfg.get("baseUrl", "http://localhost:8000").rstrip("/")
API_BASE = BASE_URL + "/api"

CREDS = {
    "super_admin":  _cfg.get("super_admin",  {}),
    "hostel_admin": _cfg.get("hostel_admin", {}),
    "student":      _cfg.get("student",      {}),
    "worker":       _cfg.get("worker",       {}),
}

# Token cache
_token_cache: dict[str, str | None] = {}

def get_token(role: str) -> str | None:
    """Login and return a JWT for the given role (cached)."""
    if role in _token_cache:
        return _token_cache[role]
    cred = CREDS.get(role, {})
    if not cred:
        _token_cache[role] = None
        return None
    try:
        resp = requests.post(
            f"{API_BASE}/auth/login",
            data={"username": cred["email"], "password": cred["password"]},
            headers={"Content-Type": "application/x-www-form-urlencoded"},
            timeout=15,
        )
        if resp.status_code == 200:
            tok = resp.json().get("access_token")
            _token_cache[role] = tok
            return tok
        else:
            print(f"  [WARN] Login failed for role={role}: {resp.status_code}")
            _token_cache[role] = None
            return None
    except Exception as e:
        print(f"  [WARN] Login error for role={role}: {e}")
        _token_cache[role] = None
        return None


def auth_headers(role: str | None) -> dict:
    if role is None:
        return {}
    tok = get_token(role)
    if tok:
        return {"Authorization": f"Bearer {tok}"}
    return {}


def req(method: str, path: str, role: str | None = None, delay: float = 0.0, **kwargs):
    """
    Make a throttled HTTP request.
    Returns (response, elapsed_ms).
    """
    url = f"{API_BASE}{path}"
    headers = kwargs.pop("headers", {})
    headers.update(auth_headers(role))
    if "Content-Type" not in headers and method in ("POST", "PUT", "PATCH"):
        headers["Content-Type"] = "application/json"
    time.sleep(delay)
    t0 = time.time()
    try:
        resp = requests.request(
            method, url, headers=headers, timeout=12, **kwargs
        )
        elapsed = round((time.time() - t0) * 1000)
        return resp, elapsed
    except requests.exceptions.RequestException as e:
        elapsed = round((time.time() - t0) * 1000)
        return None, elapsed


def make_record(
    endpoint: str,
    method: str,
    role: str | None,
    status: int | str,
    expected_status: int | list,
    finding: bool,
    severity: str,
    elapsed: int,
    category: str,
    note: str,
) -> dict:
    return {
        "endpoint":          endpoint,
        "method":            method,
        "role":              role or "unauthenticated",
        "status":            status,
        "expected_status":   expected_status,
        "finding":           finding,
        "severity":          severity,
        "response_time_ms":  elapsed,
        "test_category":     category,
        "note":              note,
        "timestamp":         datetime.datetime.utcnow().isoformat() + "Z",
    }


def save_results(results: list, filename: str):
    out = Path(__file__).parent / filename
    with open(out, "w") as f:
        json.dump(results, f, indent=2, default=str)
    print(f"  [+] Saved {len(results)} records -> {filename}")


def symbol(finding: bool, severity: str = "") -> str:
    if finding:
        return "[!]" if severity in ("critical", "high") else "[W]"
    return "[OK]"
