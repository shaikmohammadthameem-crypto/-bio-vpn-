import json
import os
import time
import hashlib

# File to store user credentials
USER_DB_PATH = os.path.join(os.path.dirname(__file__), 'user_db.json')

def _load_users():
    if not os.path.exists(USER_DB_PATH):
        return {}
    try:
        with open(USER_DB_PATH, 'r') as f:
            return json.load(f)
    except Exception:
        return {}

def _save_users(users):
    with open(USER_DB_PATH, 'w') as f:
        json.dump(users, f, indent=2)

def hash_password(password):
    return hashlib.sha256(password.encode()).hexdigest()

def register_user(email, password, name=""):
    users = _load_users()
    if email.lower() in users:
        return False
    
    users[email.lower()] = {
        'password_hash': hash_password(password),
        'name': name
    }
    _save_users(users)
    return True

def verify_user(email, password):
    users = _load_users()
    user = users.get(email.lower())
    if not user:
        return False
    
    return user['password_hash'] == hash_password(password)

def create_session(email):
    import secrets
    token = secrets.token_urlsafe(32)
    users = _load_users()
    user = users.get(email.lower())
    if user:
        user['session_token'] = token
        user['session_expires'] = time.time() + (24 * 60 * 60)  # 24 hours
        _save_users(users)
        return token
    return None

def verify_session(token):
    users = _load_users()
    for email, user in users.items():
        if user.get('session_token') == token:
            if time.time() < user.get('session_expires', 0):
                return {'email': email, 'name': user.get('name', '')}
    return None

# Create default test users if no users exist
if not os.path.exists(USER_DB_PATH):
    # Admin user
    register_user('admin@vpn.com', 'admin123!', 'System Administrator')
    
    # Regular users
    register_user('john.doe@example.com', 'user123!', 'John Doe')
    register_user('sarah.smith@example.com', 'user456!', 'Sarah Smith')
    register_user('test@test.com', 'test123!', 'Test User')