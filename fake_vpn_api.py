from flask import Flask, jsonify, request, send_from_directory, render_template_string, redirect, make_response
import time
import random
import threading
import logging
import os
import biometric_auth
import user_auth
import verification
from urllib.parse import urljoin

# Configure logging first
logging.basicConfig(
    level=logging.DEBUG,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Get the directory containing the script
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
logger.info(f"Script directory: {SCRIPT_DIR}")

# Configure Flask app with proper static file handling
app = Flask(__name__, 
          static_url_path='',
          static_folder=SCRIPT_DIR,
          template_folder=SCRIPT_DIR)

# Enable debug logging for Flask
app.logger.setLevel(logging.DEBUG)

# Add URL map to handle both .htm and .html extensions
def create_url_map():
    """Create URL map to handle both .htm and .html extensions"""
    static_files = {}
    for root, _, files in os.walk(SCRIPT_DIR):
        for file in files:
            if file.endswith('.html'):
                # Get relative path from SCRIPT_DIR
                rel_path = os.path.relpath(os.path.join(root, file), SCRIPT_DIR)
                # Map both .html and .htm to the same file
                htm_path = rel_path.replace('.html', '.htm')
                static_files[htm_path] = rel_path
                static_files[rel_path] = rel_path
    return static_files

URL_MAP = create_url_map()

class FakeVPNAPI:
    def __init__(self):
        self.connected = False
        self.current_ip = None
        self.original_ip = self.get_real_ip()  # Simulate getting real IP
        self.server_ip = "127.0.0.1"
        self.server_port = 1194
        self.session_id = None
        self.uptime = 0
        self.encryption = "AES-256"
        self.protocol = "OpenVPN"
        self.location = None
        self.uptime_thread = None

    def get_real_ip(self):
        # Simulate getting the real IP (in reality, this would query an external service)
        return f"{random.randint(192, 223)}.{random.randint(0, 255)}.{random.randint(0, 255)}.{random.randint(1, 255)}"

    def generate_fake_vpn_ip(self):
        # Generate a fake IP that looks like a VPN-assigned IP
        return f"{random.randint(10, 99)}.{random.randint(0, 255)}.{random.randint(0, 255)}.{random.randint(1, 255)}"

    def start_uptime_counter(self):
        def count_uptime():
            while self.connected:
                time.sleep(1)
                self.uptime += 1
        self.uptime_thread = threading.Thread(target=count_uptime, daemon=True)
        self.uptime_thread.start()

    def connect(self, location):
        if self.connected:
            return {"error": "Already connected"}

        logger.info(f"Attempting to connect to VPN server at {location}...")
        logger.info(f"Server IP: {self.server_ip}, Port: {self.server_port}")

        # Simulate connection delay
        time.sleep(2)

        self.connected = True
        self.location = location
        self.current_ip = self.generate_fake_vpn_ip()
        self.session_id = f"session_{random.randint(100000, 999999)}"
        self.uptime = 0

        self.start_uptime_counter()

        logger.info("VPN connection established successfully!")
        logger.info(f"Session ID: {self.session_id}")
        logger.info(f"New IP: {self.current_ip}")
        logger.info(f"Encryption: {self.encryption} enabled")
        logger.info(f"Protocol: {self.protocol}")

        return {
            "status": "connected",
            "session_id": self.session_id,
            "new_ip": self.current_ip,
            "server": f"{self.server_ip}:{self.server_port}",
            "location": location,
            "encryption": self.encryption,
            "protocol": self.protocol
        }

    def disconnect(self):
        if not self.connected:
            return {"error": "Not connected"}

        logger.info("Disconnecting from VPN server...")

        # Simulate disconnect delay
        time.sleep(1)

        self.connected = False
        old_ip = self.current_ip
        self.current_ip = self.original_ip
        self.session_id = None
        self.uptime = 0
        self.location = None

        logger.info("VPN connection terminated.")
        logger.info(f"IP restored to: {self.current_ip}")

        return {
            "status": "disconnected",
            "old_ip": old_ip,
            "restored_ip": self.current_ip
        }

    def get_status(self):
        return {
            "connected": self.connected,
            "current_ip": self.current_ip,
            "original_ip": self.original_ip if not self.connected else None,
            "server": f"{self.server_ip}:{self.server_port}" if self.connected else None,
            "location": self.location,
            "session_id": self.session_id,
            "uptime": f"{self.uptime} seconds",
            "encryption": self.encryption if self.connected else None,
            "protocol": self.protocol if self.connected else None
        }

# Global instance
vpn_api = FakeVPNAPI()

@app.route('/send-verification', methods=['POST'])
def send_verification():
    try:
        data = request.get_json() or {}
        email = data.get('email')
        
        if not email:
            return jsonify({"error": "Email is required"}), 400
            
        # Log the verification attempt
        logger.info(f"Sending verification code to {email}")
            
        # Generate verification code (for testing, it's always 123456)
        code = verification.generate_verification_code(email)
        
        # In a real system, this would be sent via email
        # For testing, we'll return it directly
        return jsonify({
            "status": "success",
            "message": "Verification code sent! For testing use: 123456",
            "code": "123456"  # Only for testing!
        })
    except Exception as e:
        logger.error(f"Error sending verification code: {str(e)}")
        return jsonify({"error": "Failed to send verification code", "details": str(e)}), 500

@app.route('/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    email = data.get('email')
    password = data.get('password')
    fingerprint = data.get('fingerprint')
    verification_code = data.get('verification_code')

    if not email:
        return jsonify({"error": "Email is required"}), 400
        
    if not verification_code:
        return jsonify({"error": "Verification code is required"}), 400

    # First verify the email code
    if not verification.verify_code(email, verification_code):
        return jsonify({"error": "Invalid or expired verification code"}), 401

    # Then check authentication method
    if fingerprint:
        verified = biometric_auth.verify_fingerprint(email, fingerprint)
        if not verified:
            return jsonify({"error": "Biometric verification failed"}), 401
    elif password:
        if not user_auth.verify_user(email, password):
            return jsonify({"error": "Invalid email or password"}), 401
    else:
        return jsonify({"error": "Either password or fingerprint is required"}), 400

    # Create session token
    token = user_auth.create_session(email)
    response = make_response(jsonify({
        "status": "success", 
        "message": "Login successful",
        "redirect": "/dashboard.html"
    }))
    response.set_cookie('auth_token', token, httponly=True)
    return response

@app.route('/dashboard.html')
def dashboard():
    auth = check_auth()
    if not auth:
        return redirect('/login.html')
    try:
        return send_from_directory(SCRIPT_DIR, 'dashboard.html')
    except Exception as e:
        logger.error(f"Error serving dashboard: {str(e)}")
        return "Dashboard not found", 404

@app.route('/connect', methods=['POST'])
def connect():
    # Check authentication
    auth = check_auth()
    if not auth:
        return jsonify({"error": "Authentication required"}), 401

    data = request.get_json() or {}
    location = data.get('location', 'US-East-1')
    result = vpn_api.connect(location)
    return jsonify(result)


@app.route('/register', methods=['POST'])
def register():
    """Register a new user with email and password"""
    data = request.get_json() or {}
    email = data.get('email')
    password = data.get('password')
    name = data.get('name', '')

    if not email or not password:
        return jsonify({"error": "Email and password are required"}), 400

    if user_auth.register_user(email, password, name):
        return jsonify({"status": "ok", "message": "User registered successfully"})
    else:
        return jsonify({"error": "Email already registered"}), 400

@app.route('/register_fingerprint', methods=['POST'])
def register_fingerprint():
    """Register a fingerprint for an email. This endpoint simulates WebAuthn
    registration and stores a deterministic fingerprint hash so the VPN server
    can verify it later. The request JSON should include 'email' and 'name'.
    """
    data = request.get_json() or {}
    email = data.get('email')
    name = data.get('name', '')

    if not email:
        return jsonify({"error": "'email' is required"}), 400

    # Simulate platform registration (returns a credential id)
    cred = biometric_auth.simulate_webauthn_register(email, name)
    # Store the fingerprint (JS version stores a deterministic hash; mirror that)
    biometric_auth.register_fingerprint(email, cred)

    return jsonify({"status": "ok", "credential_id": cred})

@app.route('/logout', methods=['POST'])
def logout():
    response = make_response(jsonify({"status": "success", "message": "Logged out successfully"}))
    response.delete_cookie('auth_token')
    return response

@app.route('/disconnect', methods=['POST'])
def disconnect():
    # Check authentication
    auth = check_auth()
    if not auth:
        return jsonify({"error": "Authentication required"}), 401
        
    result = vpn_api.disconnect()
    return jsonify(result)

@app.route('/status', methods=['GET'])
def status():
    result = vpn_api.get_status()
    return jsonify(result)

@app.route('/servers', methods=['GET'])
def servers():
    # Fake server list
    fake_servers = {
        "US-East-1": {"ip": "127.0.0.1", "port": 1194, "load": random.randint(10, 90), "status": "online"},
        "Europe-West": {"ip": "127.0.0.1", "port": 1195, "load": random.randint(10, 90), "status": "online"},
        "Asia-Pacific": {"ip": "127.0.0.1", "port": 1196, "load": random.randint(10, 90), "status": "online"},
        "Australia": {"ip": "127.0.0.1", "port": 1197, "load": random.randint(10, 90), "status": "online"}
    }
    return jsonify(fake_servers)

def check_auth():
    auth_token = request.cookies.get('auth_token')
    if not auth_token:
        return None
    # Verify the token from the session
    session_data = user_auth.verify_session(auth_token)
    return session_data

@app.route('/')
def index():
    logger.debug("Handling root route (/)")
    auth = check_auth()
    if not auth:
        return redirect('/login.html')
    return redirect('/dashboard.html')

@app.route('/<path:path>')
def serve_file(path):
    logger.debug(f"Requested path: {path}")
    logger.debug(f"Current directory: {SCRIPT_DIR}")
    
    # Always allow access to these files
    public_paths = ['login.html', 'login.htm', 'register.html', 'register.htm', 'css/', 'js/', 'images/']
    is_public = any(path.startswith(p.replace('.html', '')) for p in public_paths)
    
    # Check authentication for non-public paths
    if not is_public:
        auth = check_auth()
        if not auth:
            return redirect('/login.html')
    
    try:
        # Handle both .htm and .html extensions
        mapped_path = URL_MAP.get(path)
        if mapped_path:
            path = mapped_path
        elif path.endswith('.htm'):
            html_path = path.replace('.htm', '.html')
            if html_path in URL_MAP:
                path = URL_MAP[html_path]
        
        # Log the full file path we're trying to serve
        file_path = os.path.join(SCRIPT_DIR, path)
        logger.debug(f"Trying to serve file: {file_path}")
        
        if os.path.exists(file_path):
            logger.debug(f"File found: {file_path}")
            return send_from_directory(SCRIPT_DIR, path)
        else:
            logger.error(f"File not found: {file_path}")
            # Return a more helpful error message
            return f"""
            <html>
                <body>
                    <h1>File Not Found</h1>
                    <p>The requested file '{path}' was not found.</p>
                    <p>Looking for file at: {file_path}</p>
                </body>
            </html>
            """, 404
    except Exception as e:
        logger.error(f"Error serving {path}: {str(e)}")
        return f"Error serving file: {str(e)}", 500

if __name__ == '__main__':
    # Bind to all interfaces so it's accessible
    host = '0.0.0.0'
    port = 5000
    logger.info(f"Starting Fake VPN API server on http://{host}:{port}")
    logger.info("Server will be accessible at:")
    logger.info(f"- http://127.0.0.1:{port}")
    logger.info(f"- http://localhost:{port}")
    # Use debug mode for development
    app.run(host=host, port=port, debug=True)
