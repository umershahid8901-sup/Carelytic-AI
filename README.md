# Carelytics AI 🩺

**An AI-powered healthcare assistant that turns confusing lab reports into plain-language health insights — and connects patients with doctors for consultations.**

Built as a Final Year Project (FYP), Carelytics AI combines **Google Gemini** multimodal AI with a complete patient + doctor portal: report analysis, health tracking, appointment booking, prescriptions, and video consultations.

> ⚠️ **Disclaimer:** Carelytics AI is an educational/demo project. It is **not** a medical device and must not replace professional medical advice, diagnosis, or treatment. Always consult a qualified doctor.

---

## 📸 Screenshots

| Landing page | AI report analyzer |
|---|---|
| ![Landing](docs/screenshots/01-landing.png) | ![Analyzer](docs/screenshots/02-analyzer.png) |

| Find & book doctors | Patient dashboard |
|---|---|
| ![Doctors](docs/screenshots/03-doctors.png) | ![Patient dashboard](docs/screenshots/05-patient-dashboard.png) |

| Doctor portal | Profile & security |
|---|---|
| ![Doctor dashboard](docs/screenshots/08-doctor-dashboard.png) | ![Profile](docs/screenshots/06-profile.png) |

---

## ✨ Features

### 🧠 AI Report Analysis
- Upload a photo/scan of any lab report (CBC, lipid profile, LFT, etc.)
- **Gemini multimodal AI** extracts every test marker, value, and unit
- Classifies each result as **Normal / Low / High** against healthy ranges
- Explains each marker in **simple, jargon-free language**
- Gives practical **lifestyle, diet, and medication** recommendations
- Produces an overall status: **Healthy**, **Attention Required**, or **Critical**
- Automatically falls back through multiple Gemini models if one is rate-limited

### 💬 AI Health Assistant (Chat + Voice)
- ChatGPT-style widget available on every page
- Powered by **Gemini 2.5 Flash**
- Understands **English, Urdu, and Roman Urdu**
- Replies are spoken aloud via **gTTS** text-to-speech
- Can create a patient account directly from the conversation

### 👤 Patient Portal
- Secure register / login / profile management / password change
- 6-month **report history** with trend charts (Chart.js)
- Medication tracker and digital prescriptions
- Appointment list with status tracking (Pending / Accepted / Completed / Declined)
- **Family/dependent profiles** (add parents, children, etc.)
- Book appointments with specialists in a few clicks
- Export reports & prescriptions to **PDF**
- **SOS emergency panel** with countdown for critical results

### 🧑‍⚕️ Doctor Portal
- Separate doctor login (demo PIN)
- Dashboard with live statistics and patient list
- View the patient's **attached AI report** before the consultation
- **Accept / Decline** consultation requests
- Write and save **digital prescriptions**
- **AI Voice Scribe** — dictate diagnosis, medicines, and notes using the Web Speech API
- One-click **Jitsi video call** with the patient

### 🎨 UI / UX
- Responsive, modern glassmorphism design
- **Dark mode** with saved preference
- Multi-language support (Google Translate widget)
- Toasts, modals, and animated empty states

---

## 🏗️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Backend** | Python 3.10, Flask 3, Flask-CORS, Flask-SQLAlchemy |
| **Database** | SQLite (`backend/app.db`) |
| **AI / LLM** | Google Gemini via `google-genai` SDK (2.0/2.5 Flash with fallback) |
| **Text-to-Speech** | gTTS (Google Text-to-Speech) |
| **Frontend** | HTML5, CSS3, vanilla JavaScript (ES6) |
| **Charts** | Chart.js |
| **PDF Export** | html2pdf.js |
| **Video Calls** | Jitsi Meet External API (`meet.jit.si`) |
| **Voice Input** | Web Speech API (`SpeechRecognition`) |
| **Auth** | Werkzeug password hashing + localStorage session (demo) |

---

## 🧩 Architecture

```mermaid
flowchart LR
    U["👤 Patient / Doctor<br/>(Browser)"] -->|HTML · CSS · JS| F["Frontend<br/>static pages"]
    F -->|REST · JSON| A["Flask API<br/>127.0.0.1:8080"]
    A --> DB[("SQLite<br/>app.db")]
    A -->|image + prompt| G["Google Gemini<br/>Vision + Chat"]
    A -->|text| T["gTTS<br/>speech audio"]
    F -->|Jitsi External API| J["meet.jit.si<br/>video call"]
```

---

## 📁 Project Structure

```
Carelytic-AI/
├── backend/
│   ├── app.py              # Flask app: routes, models, chat, TTS
│   ├── analyzer.py         # Gemini report-analysis logic + model fallback
│   ├── seed_data.py        # Demo data seeder (wipes & recreates DB)
│   ├── run_server.py       # Simple local server runner (port 8080)
│   ├── test_api.py         # Standalone Gemini API connectivity test
│   └── .env.example        # Template for your API key
├── frontend/
│   ├── index.html          # Landing page
│   ├── analyze.html        # Upload & analyze a report
│   ├── reports.html        # Report types / information
│   ├── doctors.html        # Find & book doctors
│   ├── dashboard.html      # Patient dashboard
│   ├── profile.html        # Profile & password settings
│   ├── login.html          # Patient login
│   ├── dr-login.html       # Doctor login (PIN)
│   ├── dr-dashboard.html   # Doctor portal
│   ├── video-call.html     # Jitsi video consultation
│   ├── contact.html        # Contact page
│   ├── clear-data.html     # Wipe local data utility
│   ├── script.js           # Shared: nav, theme, chat, SOS, TTS
│   ├── auth.js             # Login/register/session helpers
│   ├── dashboard.js        # Patient dashboard logic
│   ├── profile.js          # Profile update logic
│   ├── style.css           # Global styles + dark mode
│   └── assets/             # Logo, favicon, brand icon
├── requirements.txt
├── .env.example
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites
- **Python 3.10+**
- A **Google Gemini API key** — free at <https://aistudio.google.com/apikey>

### 1. Clone the repository
```bash
git clone https://github.com/umershahid8901-sup/Carelytic-AI.git
cd Carelytic-AI
```

### 2. Create a virtual environment
**Windows (PowerShell):**
```powershell
py -3.10 -m venv .venv
.\.venv\Scripts\Activate.ps1
```
**macOS / Linux:**
```bash
python3 -m venv .venv
source .venv/bin/activate
```

### 3. Install dependencies
```bash
pip install -r requirements.txt
```

### 4. Configure your API key
Copy the example file and add your key:
```bash
# Windows
copy .env.example backend\.env

# macOS / Linux
cp .env.example backend/.env
```
Then edit `backend/.env`:
```env
GOOGLE_API_KEY=your_actual_key_here
```

### 5. Seed the demo database (optional but recommended)
```bash
python backend/seed_data.py
```
> ⚠️ This **drops all tables and recreates them** — it wipes any existing data.

### 6. Run the app
```bash
python backend/run_server.py
```
Open **<http://127.0.0.1:8080>** in your browser.

---

## 🔑 Demo Credentials

### Patients — login at `login.html`
Password for every seeded patient: **`password123`**

| Name | Email |
|------|-------|
| Ahmed Raza | `ahmed@carelytics.pk` |
| Fatima Noor | `fatima@carelytics.pk` |
| Zainab Ali | `zainab@carelytics.pk` |
| Usman Khan | `usman@carelytics.pk` |
| Bilal Saeed | `bilal@carelytics.pk` |

### Doctors — login at `dr-login.html`
PIN for every doctor: **`1234`**

| Doctor | Specialty |
|--------|-----------|
| Dr. Sana Tariq | Senior Hematologist |
| Dr. Kamran Ahmed | Endocrinologist |
| Dr. Aisha Khan | Nutrition Specialist |
| Dr. Bilal Qureshi | Cardiologist |

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/health` | Health check |
| `POST` | `/api/register` | Create a patient account |
| `POST` | `/api/login` | Authenticate a patient |
| `POST` | `/api/update-profile` | Update name / email |
| `POST` | `/api/change-password` | Change password (verifies current) |
| `POST` | `/api/analyze` | Analyze a lab-report image with Gemini |
| `POST` | `/api/chat` | AI assistant (returns text + base64 audio) |
| `GET` | `/api/reports/<user_id>` | Get a patient's report history |
| `GET` | `/api/appointments` | List appointments (filter by `doctor_name`, `patient_email`, `name`) |
| `POST` | `/api/appointments` | Book an appointment |
| `POST` | `/api/appointments/book` | Book with a simulated email confirmation |
| `PUT` | `/api/appointments/<id>` | Update status (Accepted / Declined / Completed) |
| `POST` | `/api/appointments/<id>/prescription` | Save a prescription |
| `GET` | `/api/prescriptions?email=` | Get prescriptions for a patient |
| `GET/POST` | `/api/dependents?user_id=` | List / add family members |

All responses are JSON. The frontend is served directly by Flask, so no separate web server is needed.

---

## 🔒 Security & Limitations (Demo)

This project is built for demonstration, so some parts are intentionally simplified:

- **No JWT/session tokens** — authentication state is kept in `localStorage`.
- **Doctor PIN (`1234`) is hard-coded** in `dr-login.html`.
- **Email notifications are simulated** (printed to the server console).
- **Payment is simulated** — no real payment gateway is integrated.
- **The Flask development server is not production-ready.**
- **`.env` is git-ignored.** Never commit your real API key. If a key is ever exposed, **rotate it immediately** in Google AI Studio.

> For production you would add hashed sessions/JWT, a real database (PostgreSQL), HTTPS, server-side authorization checks, rate limiting, and a proper WSGI server (e.g., Gunicorn).

---

## 🗺️ Roadmap Ideas
- Real email / SMS notifications
- Real payment integration
- Doctor-side availability calendar
- PDF/Word prescription exports with clinic branding
- Role-based API authorization
- Deployment (Docker + cloud) with HTTPS

---

## 👨‍💻 Author

**Umer Shahid**
GitHub: [@umershahid8901-sup](https://github.com/umershahid8901-sup)

---

## 📄 License

Released under the **MIT License** — see [LICENSE](LICENSE).

This project is also intended for educational purposes. It is not a medical device and its AI output must not be used as a substitute for professional medical advice.
