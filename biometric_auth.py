import os
import json
import hashlib
from typing import Optional

# Simple file-backed biometric store. This mirrors the minimal logic used in the
# JS `lib/auth.ts` but implemented for the VPN server so we can gate /connect
# with a fingerprint check. This is a mock/simulated implementation suitable
# for development and testing.

DB_PATH = os.path.join(os.path.dirname(__file__), 'biometric_db.json')

def _load_db():
    if not os.path.exists(DB_PATH):
        return {}
    try:
        with open(DB_PATH, 'r', encoding='utf-8') as f:
            return json.load(f)
    except Exception:
        return {}

def _save_db(db: dict):
    with open(DB_PATH, 'w', encoding='utf-8') as f:
        json.dump(db, f, indent=2)

def generate_fingerprint_hash(email: str) -> str:
    # Create a deterministic fingerprint hash based on email - mirrors JS generateFingerprintHash
    base = f"FP_{email.lower()}_enrolled"
    # Keep only safe characters
    cleaned = ''.join(c for c in base if c.isalnum() or c == '_')
    return cleaned

def register_fingerprint(email: str, fingerprint_data: str) -> bool:
    """Register a fingerprint for an email. Stores the deterministic hash."""
    db = _load_db()
    user_key = email.lower()
    fingerprint_hash = generate_fingerprint_hash(email)
    db[user_key] = {
        'fingerprint': fingerprint_hash,
        'meta': {
            'stored_from': 'imported-js',
        }
    }
    _save_db(db)
    return True

def verify_fingerprint(email: str, fingerprint_data: Optional[str]) -> bool:
    """Verify the provided fingerprint_data for the given email.
    For compatibility with the JS implementation we accept any fingerprint_data
    but verify by checking the deterministic hash for that email.
    """
    db = _load_db()
    user = db.get(email.lower())
    if not user or 'fingerprint' not in user:
        return False
    expected = generate_fingerprint_hash(email)
    return user.get('fingerprint') == expected

def has_fingerprint(email: str) -> bool:
    db = _load_db()
    return email.lower() in db and 'fingerprint' in db[email.lower()]

def simulate_webauthn_register(email: str, user_name: str) -> str:
    """Simulate WebAuthn registration and return a fake credential id.
    This is useful for local testing when platform authenticators are not available.
    """
    # Use deterministic but unique-looking id
    raw = f"{email}:{user_name}:{os.urandom(8).hex()}"
    return hashlib.sha256(raw.encode('utf-8')).hexdigest()
