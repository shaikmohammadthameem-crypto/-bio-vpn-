import random
import time

# Store verification codes with expiration (in memory for testing)
verification_codes = {}

def generate_verification_code(email):
    """Generate a test verification code - for demonstration only"""
    # For testing, generate a predictable code based on email
    # In production, this should be random and sent via email/SMS
    code = '123456'  # Fixed code for testing
    verification_codes[email] = {
        'code': code,
        'expires': time.time() + 600  # 10 minutes expiration
    }
    return code

def verify_code(email, code):
    """Verify the code for the given email"""
    if email not in verification_codes:
        return False
    
    stored = verification_codes[email]
    if time.time() > stored['expires']:
        del verification_codes[email]
        return False
    
    if stored['code'] == code:
        del verification_codes[email]
        return True
    
    return False

# For testing purposes, print the verification code
def get_test_code(email):
    return '123456'  # Fixed code for all users during testing