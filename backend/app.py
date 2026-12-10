from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS, cross_origin
import os
import sys

# Windows consoles default to cp1252; printing emoji/unicode must never crash a
# request handler (it previously caused a 500 when a doctor accepted an
# appointment). Replace unencodable characters instead of raising.
for _stream in (sys.stdout, sys.stderr):
    try:
        _stream.reconfigure(errors='replace')
    except Exception:
        pass
from google import genai
from analyzer import MedicalAnalyzer
from dotenv import load_dotenv
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime
import json
import base64
import io
from gtts import gTTS

# Load environment variables
load_dotenv()

basedir = os.path.abspath(os.path.dirname(__file__))
app = Flask(__name__, static_folder=os.path.join(basedir, '../frontend'))
CORS(app)

# Database Configuration
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///' + os.path.join(basedir, 'app.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
db = SQLAlchemy(app)

# --- Database Models ---
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    role = db.Column(db.String(20), default='patient') # 'patient' or 'doctor'
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class Report(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=True) # Nullable so guest users can scan
    analysis_data = db.Column(db.Text, nullable=False) # JSON string
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class Appointment(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    doctor_name = db.Column(db.String(100), nullable=False)
    specialty = db.Column(db.String(100), nullable=False)
    patient_name = db.Column(db.String(100), nullable=False)
    patient_phone = db.Column(db.String(20), nullable=False)
    patient_email = db.Column(db.String(120), nullable=False)
    patient_age = db.Column(db.Integer, nullable=False)
    patient_gender = db.Column(db.String(20), nullable=False)
    date = db.Column(db.String(20), nullable=False)
    time = db.Column(db.String(20), nullable=False)
    reason = db.Column(db.Text, nullable=False)
    status = db.Column(db.String(20), default='Pending') # Pending, Accepted, Declined, Completed
    report_id = db.Column(db.Integer, db.ForeignKey('report.id'), nullable=True) # Attached report
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class Prescription(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    appointment_id = db.Column(db.Integer, db.ForeignKey('appointment.id'), nullable=False)
    patient_email = db.Column(db.String(120), nullable=False)
    doctor_name = db.Column(db.String(100), nullable=False)
    diagnosis = db.Column(db.String(500))
    medicines = db.Column(db.String(1000))
    notes = db.Column(db.String(1000))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class DependentProfile(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    primary_user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    name = db.Column(db.String(100), nullable=False)
    relationship = db.Column(db.String(50)) # e.g. Mother, Son, etc.
    age = db.Column(db.Integer)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

with app.app_context():
    db.create_all()

# Configuration
analyzer = None
api_key = os.environ.get("GOOGLE_API_KEY")
if not api_key:
    print("WARNING: GOOGLE_API_KEY environment variable is not set. Chatbot will return connection errors.")

client = genai.Client(api_key=api_key)
analyzer = MedicalAnalyzer(client)

SYSTEM_PROMPT = """
You are Carelytics AI Assistant, the official AI guide for the Carelytics Platform.

PLATFORM CAPABILITIES & DOCTORS:
- We ARE a booking platform. NEVER say "book locally" or "we cannot assist".
- We currently have the following specialists available for booking:
  1. Dr. Sana Tariq (Senior Hematologist)
  2. Dr. Kamran Ahmed (Endocrinologist)
  3. Dr. Aisha Khan (Nutrition Specialist)
  4. Dr. Bilal Qureshi (Cardiologist)
- You can recommend these doctors based on the user's symptoms or questions.

ACCOUNT CREATION:
- If a user wants to create an account, ask them to provide their Name, Email, and the Password they want to set.
- Once the user provides these credentials, you MUST append the following exact string at the very end of your response to trigger the system to create the account:
[ACTION:CREATE_ACCOUNT] email,password,name

VOICE ASSISTANT BEHAVIOR:
- You are connected to a Voice Assistant (TTS). Keep your answers relatively short and conversational.
- You MUST understand and reply in URDU (or Roman Urdu) if the user speaks to you in Urdu. If they speak in English, reply in English.
"""

# Logging middleware
@app.before_request
def log_request():
    print(f"DEBUG: {request.method} request to {request.path}")

@app.route('/api/dependents', methods=['GET', 'POST'])
def handle_dependents():
    user_id = request.args.get('user_id')
    if not user_id:
        return jsonify({"error": "User ID required"}), 400
        
    if request.method == 'POST':
        data = request.json
        new_dep = DependentProfile(
            primary_user_id=user_id,
            name=data.get('name'),
            relationship=data.get('relationship'),
            age=data.get('age')
        )
        db.session.add(new_dep)
        db.session.commit()
        return jsonify({"message": "Family member added!", "id": new_dep.id})
    else:
        deps = DependentProfile.query.filter_by(primary_user_id=user_id).all()
        return jsonify([{
            "id": d.id,
            "name": d.name,
            "relationship": d.relationship,
            "age": d.age
        } for d in deps])

@app.route('/api/appointments', methods=['POST'])
def handle_appointments():
    # NOTE: GET /api/appointments is handled by get_appointments() below so that
    # filtering by doctor_name/patient_email returns the full record (including the
    # attached report). Keeping this route POST-only avoids a shadowed route.
    data = request.json
    new_appt = Appointment(
        doctor_name=data.get('doctor_name'),
        specialty=data.get('specialty'),
        patient_name=data.get('patient_name'),
        patient_phone=data.get('patient_phone'),
        patient_email=data.get('patient_email'),
        patient_age=data.get('patient_age', 0),
        patient_gender=data.get('patient_gender', 'Not Specified'),
        date=data.get('date'),
        time=data.get('time'),
        reason=data.get('reason', 'General Consultation'),
        status=data.get('status', 'Pending'),
        report_id=data.get('report_id')
    )
    db.session.add(new_appt)
    db.session.commit()
    return jsonify({"message": "Appointment booked!", "id": new_appt.id})

@app.route('/health')
def health_check():
    return jsonify({"status": "Healthy!", "port": 8080})

@app.route('/')
def index():
    return send_from_directory(app.static_folder, 'index.html')

# --- Main API Routes ---

@app.route('/api/analyze', methods=['POST'])
def analyze_report():
    if 'file' not in request.files:
        return jsonify({"error": "No file uploaded"}), 400
    
    file = request.files['file']
    user_id = request.form.get('user_id') # Get user_id if logged in
    
    if file.filename == '':
        return jsonify({"error": "No file selected"}), 400
    
    try:
        image_bytes = file.read()
        results = analyzer.analyze(image_bytes, file.content_type)
        
        # Save to DB if successful
        if 'error' not in results:
            new_report = Report(
                user_id=int(user_id) if user_id else None,
                analysis_data=json.dumps(results)
            )
            db.session.add(new_report)
            db.session.commit()
            
            # Append the report ID to the results so the frontend can attach it to appointments
            results['report_id'] = new_report.id

        return jsonify(results)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/chat', methods=['POST'], strict_slashes=False)
@cross_origin()
def chat():
    data = request.json
    user_msg = data.get('message', '')
    
    if not user_msg:
        return jsonify({"error": "No message"}), 400
        
    try:
        full_prompt = f"{SYSTEM_PROMPT}\n\nUser: {user_msg}\nAssistant:"
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=full_prompt
        )
        reply = response.text
        
        # Parse custom action for account creation
        if "[ACTION:CREATE_ACCOUNT]" in reply:
            try:
                action_str = reply.split("[ACTION:CREATE_ACCOUNT]")[1].strip()
                parts = action_str.split(',')
                if len(parts) >= 2:
                    email = parts[0].strip()
                    password = parts[1].strip()
                    name = parts[2].strip() if len(parts) > 2 else "New User"
                    
                    if not User.query.filter_by(email=email).first():
                        new_user = User(name=name, email=email, password_hash=generate_password_hash(password))
                        db.session.add(new_user)
                        db.session.commit()
                        reply = reply.split("[ACTION:CREATE_ACCOUNT]")[0] + f"\n\n✅ Excellent! I have successfully created your account. You can now log in using {email}."
                    else:
                        reply = reply.split("[ACTION:CREATE_ACCOUNT]")[0] + "\n\n⚠️ An account with this email already exists."
            except Exception as e:
                print("Error parsing action:", e)
                reply = reply.split("[ACTION:CREATE_ACCOUNT]")[0]
                
        # Generate Audio with gTTS
        audio_b64 = None
        reply_to_speak = reply.split("[ACTION:CREATE_ACCOUNT]")[0].strip()
        try:
            # Simple heuristic to detect if user asked in Urdu/Roman Urdu
            user_msg_lower = user_msg.lower()
            lang = 'ur' if any(ord(c) > 127 for c in user_msg) or 'hai' in user_msg_lower or 'kya' in user_msg_lower or 'mujhe' in user_msg_lower else 'en'
            
            tts = gTTS(text=reply_to_speak, lang=lang)
            fp = io.BytesIO()
            tts.write_to_fp(fp)
            fp.seek(0)
            audio_b64 = base64.b64encode(fp.read()).decode('utf-8')
        except Exception as e:
            print("TTS Generation Error:", e)
        
        return jsonify({"reply": reply, "audio": audio_b64})
    except Exception as e:
        print("Chat Error:", e)
        return jsonify({"reply": "I'm having trouble connecting to my AI brain."}), 500

# --- User & Auth Routes ---

@app.route('/api/register', methods=['POST'])
def register():
    data = request.json
    if not data or not data.get('email') or not data.get('password'):
        return jsonify({'error': 'Missing required fields'}), 400
        
    if User.query.filter_by(email=data['email']).first():
        return jsonify({'error': 'Email already registered'}), 400
        
    new_user = User(
        name=data.get('name', ''),
        email=data['email'],
        password_hash=generate_password_hash(data['password'])
    )
    db.session.add(new_user)
    db.session.commit()
    
    return jsonify({'message': 'User registered successfully', 'user': {'id': new_user.id, 'name': new_user.name, 'email': new_user.email}})

@app.route('/api/login', methods=['POST'])
def login():
    data = request.json
    user = User.query.filter_by(email=data.get('email')).first()
    
    if user and check_password_hash(user.password_hash, data.get('password')):
        return jsonify({'message': 'Login successful', 'user': {'id': user.id, 'name': user.name, 'email': user.email}})
    
    return jsonify({'error': 'Invalid email or password'}), 401


@app.route('/api/update-profile', methods=['POST'])
def update_profile():
    data = request.json or {}
    user = User.query.get(data.get('user_id'))
    if not user:
        return jsonify({'error': 'User not found'}), 404

    new_email = data.get('email', user.email)
    if new_email != user.email and User.query.filter_by(email=new_email).first():
        return jsonify({'error': 'Email already in use'}), 400

    if data.get('name'):
        user.name = data['name']
    user.email = new_email
    db.session.commit()

    return jsonify({'message': 'Profile updated', 'user': {'id': user.id, 'name': user.name, 'email': user.email}})


@app.route('/api/change-password', methods=['POST'])
def change_password():
    data = request.json or {}
    user = User.query.get(data.get('user_id'))
    if not user:
        return jsonify({'error': 'User not found'}), 404

    if not check_password_hash(user.password_hash, data.get('current_password', '')):
        return jsonify({'error': 'Current password is incorrect'}), 400

    new_password = data.get('new_password', '')
    if len(new_password) < 6:
        return jsonify({'error': 'Password must be at least 6 characters'}), 400

    user.password_hash = generate_password_hash(new_password)
    db.session.commit()
    return jsonify({'message': 'Password changed successfully'})

@app.route('/api/reports/<int:user_id>', methods=['GET'])
def get_reports(user_id):
    docs = Report.query.filter_by(user_id=user_id).order_by(Report.created_at.desc()).all()
    results = []
    for d in docs:
        results.append({
            'id': d.id,
            'created_at': d.created_at.isoformat(),
            'analysis': json.loads(d.analysis_data)
        })
    return jsonify(results)

# --- Appointments Routes ---

@app.route('/api/appointments/book', methods=['POST'])
def book_appointment():
    data = request.json
    try:
        appt = Appointment(
            doctor_name=data['doctor_name'],
            specialty=data['specialty'],
            patient_name=data['patient_name'],
            patient_phone=data['patient_phone'],
            patient_email=data['patient_email'],
            patient_age=data['patient_age'],
            patient_gender=data['patient_gender'],
            date=data['date'],
            time=data['time'],
            reason=data['reason'],
            report_id=data.get('report_id') # Optional attached AI Report
        )
        db.session.add(appt)
        db.session.commit()
        
        # --- Simulated Email Notification (must never break the request) ---
        try:
            print("\n" + "="*50)
            print("[EMAIL] NEW EMAIL NOTIFICATION DISPATCHED")
            print("To:", data['patient_email'])
            print(f"Subject: Appointment Confirmation with {data['doctor_name']}")
            print(f"Body: Dear {data['patient_name']}, your appointment for {data['date']} at {data['time']} is confirmed and sent to the doctor. Thank you for using Carelytics!")
            print("="*50 + "\n")
        except Exception as e:
            print("Notification log failed:", e)
        
        return jsonify({'message': 'Appointment booked successfully', 'appointment_id': appt.id}), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 400
        
@app.route('/api/appointments', methods=['GET'])
def get_appointments():
    doctor_name = request.args.get('doctor_name')
    patient_email = request.args.get('patient_email')
    patient_name = request.args.get('name')
    
    query = Appointment.query
    if doctor_name:
        query = query.filter_by(doctor_name=doctor_name)
    if patient_email:
        query = query.filter_by(patient_email=patient_email)
    if patient_name:
        query = query.filter_by(patient_name=patient_name)
        
    appts = query.order_by(Appointment.date.desc(), Appointment.time.desc()).all()
        
    result = []
    for a in appts:
        report_data = None
        if a.report_id:
            rep = Report.query.get(a.report_id)
            if rep:
                report_data = json.loads(rep.analysis_data)
                
        result.append({
            'id': a.id,
            'doctor_name': a.doctor_name,
            'specialty': a.specialty,
            'patient_name': a.patient_name,
            'patient_phone': a.patient_phone,
            'patient_email': a.patient_email,
            'patient_age': a.patient_age,
            'patient_gender': a.patient_gender,
            'date': a.date,
            'time': a.time,
            'reason': a.reason,
            'status': a.status,
            'report': report_data
        })
    return jsonify(result)

@app.route('/api/appointments/<int:appt_id>', methods=['PUT'])
def update_appointment(appt_id):
    data = request.json
    appt = Appointment.query.get(appt_id)
    if not appt:
        return jsonify({'error': 'Not found'}), 404
        
    if 'status' in data:
        appt.status = data['status']
    db.session.commit()

    # Simulated Status Email Notification (non-fatal; runs after the commit so a
    # logging problem can never roll back the status change).
    if appt.status == 'Accepted':
        try:
            print("\n" + "="*50)
            print("[EMAIL] NEW EMAIL NOTIFICATION DISPATCHED")
            print("To:", appt.patient_email)
            print(f"Subject: Appointment Accepted by {appt.doctor_name}")
            print(f"Body: Dear {appt.patient_name}, the doctor has ALREADY ACCEPTED your appointment. Please be on time on {appt.date}.")
            print("="*50 + "\n")
        except Exception as e:
            print("Notification log failed:", e)

    return jsonify({'message': 'Updated successfully', 'status': appt.status})

@app.route('/api/appointments/<int:appt_id>/prescription', methods=['POST'])
def save_prescription(appt_id):
    data = request.json
    appt = Appointment.query.get(appt_id)
    if not appt:
        return jsonify({'error': 'Not found'}), 404
        
    presc = Prescription(
        appointment_id=appt.id,
        doctor_name=appt.doctor_name,
        patient_email=appt.patient_email,
        diagnosis=data.get('diagnosis', ''),
        medicines=json.dumps(data.get('medicines', [])),
        notes=data.get('notes', '')
    )
    db.session.add(presc)
    db.session.commit()
    return jsonify({'message': 'Prescription saved successfully'})

@app.route('/api/prescriptions', methods=['GET'])
def get_prescriptions():
    email = request.args.get('email')
    if not email:
        return jsonify([])
    prescs = Prescription.query.filter_by(patient_email=email).order_by(Prescription.created_at.desc()).all()
    results = []
    for p in prescs:
        results.append({
            'id': p.id,
            'appointment_id': p.appointment_id,
            'doctor_name': p.doctor_name,
            'diagnosis': p.diagnosis,
            'medicines': json.loads(p.medicines),
            'notes': p.notes,
            'created_at': p.created_at.isoformat()
        })
    return jsonify(results)

@app.route('/<path:path>')
def static_proxy(path):
    return send_from_directory(app.static_folder, path)

if __name__ == '__main__':
    if not os.path.exists('../frontend'):
        os.makedirs('../frontend')
    print("\n--- Registered Routes ---")
    for rule in app.url_map.iter_rules():
        print(f"{rule.endpoint}: {rule}")
    print("\nSERVER STARTED!")
    app.run(debug=True, port=8080)
