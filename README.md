# Enterprise VPN System

A secure VPN system with biometric authentication, email verification, and real-time monitoring capabilities.

## Features

- Two-factor authentication
- Email verification system
- Biometric authentication support
- Real-time connection monitoring
- Interactive dashboard
- Server selection with global locations
- Security analytics
- Traffic monitoring
- Session management
- Security alerts
- Connection logs
- Kill switch functionality

## Installation

1. Clone the repository:
```bash
git clone https://github.com/yourusername/enterprise-vpn.git
cd enterprise-vpn
```

2. Install dependencies:
```bash
pip install flask
```

3. Start the server:
```bash
python fake_vpn_api.py
```

## Usage

1. Open `http://localhost:5000` in your web browser
2. Login using one of the test accounts:
   - Email: admin@vpn.com / Password: admin123!
   - Email: john.doe@example.com / Password: user123!
   - Email: sarah.smith@example.com / Password: user456!
   - Email: test@test.com / Password: test123!

3. Use verification code: 123456 (test mode)

## Project Structure

- `fake_vpn_api.py` - Main server application
- `biometric_auth.py` - Biometric authentication system
- `verification.py` - Email verification system
- `user_auth.py` - User authentication and session management
- `*.html` - Web interface files

## Security Note

This is a demonstration project. In a production environment:
- Use proper SSL/TLS certificates
- Implement secure password hashing
- Use real email verification
- Store data in a secure database
- Implement proper VPN protocols

## License

MIT License - Feel free to use and modify for your own projects.