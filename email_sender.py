import smtplib
import random
import string
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

# Store verification codes temporarily (in production, use a proper database)
verification_codes = {}

def generate_verification_code():
    """Generate a 6-digit verification code"""
    return ''.join(random.choices(string.digits, k=6))

def send_verification_email(to_email):
    """Send verification code via email"""
    # Generate a verification code
    code = generate_verification_code()
    verification_codes[to_email] = code

    # Email settings (replace with your email settings)
    smtp_server = "smtp.gmail.com"
    smtp_port = 587
    sender_email = "your-email@gmail.com"  # Replace with your email
    sender_password = "your-app-password"   # Replace with your app password

    # Create message
    message = MIMEMultipart()
    message["From"] = sender_email
    message["To"] = to_email
    message["Subject"] = "VPN Login Verification Code"

    body = f"""
    Your VPN verification code is: {code}
    
    This code will expire in 10 minutes.
    If you didn't request this code, please ignore this email.
    """
    message.attach(MIMEText(body, "plain"))

    try:
        # Connect to SMTP server
        server = smtplib.SMTP(smtp_server, smtp_port)
        server.starttls()
        server.login(sender_email, sender_password)
        
        # Send email
        server.send_message(message)
        server.quit()
        return True
    except Exception as e:
        print(f"Failed to send email: {e}")
        return False

def verify_code(email, code):
    """Verify the code for the given email"""
    stored_code = verification_codes.get(email)
    if not stored_code:
        return False
    
    # Check if code matches
    if stored_code == code:
        # Remove the code after successful verification
        del verification_codes[email]
        return True
        
    return False