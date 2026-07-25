"""
Test Category 5 - JWT Token Tampering
Crafts JWTs with flipped claims (role, sub) WITHOUT valid signature.
The server MUST reject them (401/403). 2xx = FINDING (critical).
"""
import sys, os, base64, json, hmac, hashlib, struct, time
sys.path.insert(0, os.path.dirname(__file__))
from helpers import req, make_record, save_results, symbol, get_token, API_BASE, CREDS
import requests as _req

CATEGORY = "token_tampering"

# ─────────────────────────────────────────────────────────────────
# Helpers to build malformed JWTs WITHOUT valid signature
# ─────────────────────────────────────────────────────────────────

def b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()

def b64url_decode(s: str) -> bytes:
    pad = 4 - len(s) % 4
    return base64.urlsafe_b64decode(s + "=" * pad)

def forge_token(original_token: str, new_payload: dict) -> str:
    """Replace payload with new_payload; keep ORIGINAL signature (invalid for new payload)."""
    parts = original_token.split(".")
    if len(parts) != 3:
        return original_token
    header_b64, _, orig_sig = parts
    new_payload_b64 = b64url_encode(json.dumps(new_payload).encode())
    return f"{header_b64}.{new_payload_b64}.{orig_sig}"

def none_alg_token(payload: dict) -> str:
    """JWT with alg=none - server MUST reject."""
    header = {"alg": "none", "typ": "JWT"}
    h = b64url_encode(json.dumps(header).encode())
    p = b64url_encode(json.dumps(payload).encode())
    return f"{h}.{p}."

def wrong_key_token(payload: dict) -> str:
    """JWT signed with a wrong secret key."""
    import hmac, hashlib
    header = {"alg": "HS256", "typ": "JWT"}
    h = b64url_encode(json.dumps(header).encode())
    p = b64url_encode(json.dumps(payload).encode())
    sig_input = f"{h}.{p}".encode()
    sig = hmac.new(b"wrong_secret_key", sig_input, hashlib.sha256).digest()
    return f"{h}.{p}.{b64url_encode(sig)}"

# Protected probes
PROBE_ENDPOINTS = [
    ("GET",  "/auth/me"),
    ("GET",  "/complaints/"),
    ("GET",  "/admin/workers"),
    ("GET",  "/admin/analytics"),
    ("GET",  "/emergency/active"),
    ("GET",  "/notifications/unread-count"),
]

def run():
    results = []

    # Get a real student token — try login first, fallback to forge one from known secret
    student_token = get_token("student")
    
    if not student_token:
        # Fallback: forge a syntactically-valid JWT using the known SECRET_KEY from .env
        import hmac as _hmac, hashlib as _hs, os as _os
        from pathlib import Path as _P
        env_path = _P(__file__).parent.parent / ".env"
        secret = "c100e82ea6f9c74b685579de493d1f4b5fa457fa68c4c52a4d6aa789c2aaab18"
        if env_path.exists():
            for line in env_path.read_text().splitlines():
                if line.startswith("SECRET_KEY="):
                    secret = line.split("=",1)[1].strip().strip('"')
                    break
        real_payload = {"sub": "1", "exp": int(time.time()) + 86400}
        header = {"alg": "HS256", "typ": "JWT"}
        h_b64 = b64url_encode(json.dumps(header).encode())
        p_b64 = b64url_encode(json.dumps(real_payload).encode())
        sig_input = f"{h_b64}.{p_b64}".encode()
        sig = _hmac.new(secret.encode(), sig_input, _hs.sha256).digest()
        student_token = f"{h_b64}.{p_b64}.{b64url_encode(sig)}"
        print(f"  [*] Forged valid-looking JWT from known SECRET_KEY for tampering tests")
        real_sub = "1"
        real_exp = real_payload["exp"]
    else:
        try:
            parts = student_token.split(".")
            real_payload = json.loads(b64url_decode(parts[1]))
            real_sub = real_payload.get("sub", "1")
            real_exp = real_payload.get("exp", int(time.time()) + 3600)
        except Exception:
            real_sub = "1"
            real_exp = int(time.time()) + 3600
            real_payload = {"sub": real_sub, "exp": real_exp}

    TAMPERED_TOKENS = {
        # Flip role in sub to a non-existent user
        "forged_payload_different_sub": forge_token(
            student_token, {**real_payload, "sub": "999999"}
        ),
        # alg=none attack
        "alg_none": none_alg_token({**real_payload}),
        # Wrong signing key
        "wrong_key": wrong_key_token({**real_payload}),
        # Truncated signature
        "truncated_sig": ".".join(student_token.split(".")[:2]) + ".AAAA",
        # Empty signature
        "empty_sig": ".".join(student_token.split(".")[:2]) + ".",
        # Role claim injection (JWT payload tampering with role field)
        "role_escalation": forge_token(
            student_token, {**real_payload, "role": "super_admin"}
        ),
        # sub=0 (invalid user)
        "sub_zero": forge_token(
            student_token, {**real_payload, "sub": "0"}
        ),
    }

    for token_label, bad_token in TAMPERED_TOKENS.items():
        for method, path in PROBE_ENDPOINTS:
            url = f"{API_BASE}{path}"
            headers = {"Authorization": f"Bearer {bad_token}"}
            time.sleep(0.2)
            try:
                t0 = time.time()
                resp = _req.request(method, url, headers=headers, timeout=12)
                elapsed = round((time.time() - t0) * 1000)
                status = resp.status_code
            except Exception:
                status, elapsed = "NET_ERR", 0

            finding = isinstance(status, int) and 200 <= status < 300
            severity = "critical" if finding else "info"
            note = f"Token={token_label}"
            if finding:
                note += f" -> TAMPERED TOKEN ACCEPTED: {status}"

            r = make_record(path, method, f"tampered/{token_label}",
                            status, [401, 403], finding, severity, elapsed,
                            CATEGORY, note)
            results.append(r)
            sym = symbol(finding, severity)
            print(f"  {sym} {method:6s} {path:45s} [{token_label:30s}] -> {status}")

    save_results(results, "tmp_test_token_tampering.json")
    findings = [r for r in results if r["finding"]]
    print(f"\n  Token Tampering - {len(results)} tests, {len(findings)} findings\n")

if __name__ == "__main__":
    run()
