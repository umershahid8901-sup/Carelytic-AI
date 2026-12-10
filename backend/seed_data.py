import os
from datetime import datetime, timedelta, timezone
import json
from werkzeug.security import generate_password_hash
from app import app, db, User, Report, Appointment, Prescription, DependentProfile

def seed():
    with app.app_context():
        db.drop_all()
        db.create_all()
        print("Seeding rich demo data for Carelytics dashboard...")

        now = datetime.now(timezone.utc).replace(tzinfo=None)

        # ─── USERS ───────────────────────────────────────────────
        user_data = [
            ("Ahmed Raza",   "ahmed@carelytics.pk",   30, "Male"),
            ("Fatima Noor",  "fatima@carelytics.pk",  28, "Female"),
            ("Zainab Ali",   "zainab@carelytics.pk",  32, "Female"),
            ("Usman Khan",   "usman@carelytics.pk",   45, "Male"),
            ("Bilal Saeed",  "bilal@carelytics.pk",   50, "Male"),
        ]
        users = []
        for name, email, age, gender in user_data:
            u = User(name=name, email=email)
            u.password_hash = generate_password_hash("password123")
            db.session.add(u)
            users.append({"obj": u, "age": age, "gender": gender})
        db.session.commit()
        print(f"  Created {len(users)} users.")

        # ─── DOCTORS ─────────────────────────────────────────────
        doctors = [
            {"name": "Dr. Sana Tariq",    "specialty": "Senior Hematologist"},
            {"name": "Dr. Kamran Ahmed",  "specialty": "Endocrinologist"},
            {"name": "Dr. Aisha Khan",    "specialty": "Nutrition Specialist"},
            {"name": "Dr. Bilal Qureshi", "specialty": "Cardiologist"},
        ]

        # ─── PER-USER REPORT HISTORIES ───────────────────────────
        # 6 monthly reports per user, each with full analysis markers
        report_histories = {
            "ahmed@carelytics.pk": [
                # 6 months ago - Healthy
                {"months_ago": 6, "overall_status": "Healthy", "summary": "All vitals are within normal range. Hemoglobin, cholesterol and blood sugar levels are optimal. Continue current lifestyle.",
                 "analysis": [
                    {"marker": "Hemoglobin", "value": "14.2", "unit": "g/dL", "status": "Normal", "description": "Oxygen-carrying protein in red blood cells.", "potential_condition": "None"},
                    {"marker": "Fasting Blood Sugar", "value": "92", "unit": "mg/dL", "status": "Normal", "description": "Blood glucose after fasting.", "potential_condition": "None"},
                    {"marker": "Total Cholesterol", "value": "178", "unit": "mg/dL", "status": "Normal", "description": "Overall cholesterol level.", "potential_condition": "None"},
                 ]},
                # 5 months ago - Healthy
                {"months_ago": 5, "overall_status": "Healthy", "summary": "Excellent results. Slight improvement in hemoglobin levels compared to last month.",
                 "analysis": [
                    {"marker": "Hemoglobin", "value": "14.5", "unit": "g/dL", "status": "Normal", "description": "Oxygen-carrying protein in red blood cells.", "potential_condition": "None"},
                    {"marker": "Fasting Blood Sugar", "value": "95", "unit": "mg/dL", "status": "Normal", "description": "Blood glucose after fasting.", "potential_condition": "None"},
                    {"marker": "LDL Cholesterol", "value": "102", "unit": "mg/dL", "status": "Normal", "description": "Bad cholesterol level.", "potential_condition": "None"},
                 ]},
                # 4 months ago - Attention Required
                {"months_ago": 4, "overall_status": "Attention Required", "summary": "Fasting blood sugar slightly elevated (108 mg/dL). Diet modification and reduced sugar intake recommended.",
                 "analysis": [
                    {"marker": "Fasting Blood Sugar", "value": "108", "unit": "mg/dL", "status": "High", "description": "Blood glucose after overnight fasting.", "potential_condition": "Pre-Diabetes"},
                    {"marker": "HbA1c", "value": "5.9", "unit": "%", "status": "High", "description": "3-month average blood sugar.", "potential_condition": "Pre-Diabetes"},
                    {"marker": "Hemoglobin", "value": "14.0", "unit": "g/dL", "status": "Normal", "description": "Oxygen-carrying protein in red blood cells.", "potential_condition": "None"},
                 ]},
                # 3 months ago - Attention Required
                {"months_ago": 3, "overall_status": "Attention Required", "summary": "Blood sugar remains elevated. Metformin prescribed. Cholesterol borderline high.",
                 "analysis": [
                    {"marker": "Fasting Blood Sugar", "value": "115", "unit": "mg/dL", "status": "High", "description": "Blood glucose after overnight fasting.", "potential_condition": "Pre-Diabetes"},
                    {"marker": "LDL Cholesterol", "value": "138", "unit": "mg/dL", "status": "High", "description": "Bad cholesterol.", "potential_condition": "Dyslipidemia"},
                    {"marker": "Triglycerides", "value": "165", "unit": "mg/dL", "status": "High", "description": "Blood fats linked to heart risk.", "potential_condition": "Hypertriglyceridemia"},
                 ]},
                # 2 months ago - Healthy (responding to treatment)
                {"months_ago": 2, "overall_status": "Healthy", "summary": "Good response to Metformin. Blood sugar normalized. Cholesterol improving with dietary changes.",
                 "analysis": [
                    {"marker": "Fasting Blood Sugar", "value": "98", "unit": "mg/dL", "status": "Normal", "description": "Blood glucose after overnight fasting.", "potential_condition": "None"},
                    {"marker": "LDL Cholesterol", "value": "119", "unit": "mg/dL", "status": "Normal", "description": "Bad cholesterol.", "potential_condition": "None"},
                    {"marker": "HbA1c", "value": "5.5", "unit": "%", "status": "Normal", "description": "3-month average blood sugar.", "potential_condition": "None"},
                 ]},
                # Current - Healthy
                {"months_ago": 0, "overall_status": "Healthy", "summary": "Patient is in excellent health. All metabolic markers normalized. Continue current medication and lifestyle regimen.",
                 "analysis": [
                    {"marker": "Fasting Blood Sugar", "value": "94", "unit": "mg/dL", "status": "Normal", "description": "Blood glucose after overnight fasting.", "potential_condition": "None"},
                    {"marker": "Total Cholesterol", "value": "172", "unit": "mg/dL", "status": "Normal", "description": "Overall cholesterol level.", "potential_condition": "None"},
                    {"marker": "Hemoglobin", "value": "14.8", "unit": "g/dL", "status": "Normal", "description": "Oxygen-carrying protein.", "potential_condition": "None"},
                    {"marker": "Vitamin D", "value": "32", "unit": "ng/mL", "status": "Normal", "description": "Essential for bone health.", "potential_condition": "None"},
                 ]},
            ],
            "fatima@carelytics.pk": [
                {"months_ago": 6, "overall_status": "Healthy", "summary": "All blood counts in normal range. Iron stores adequate.", "analysis": [
                    {"marker": "Hemoglobin", "value": "12.8", "unit": "g/dL", "status": "Normal", "description": "Oxygen-carrying protein.", "potential_condition": "None"},
                    {"marker": "Iron (Serum)", "value": "85", "unit": "µg/dL", "status": "Normal", "description": "Iron level in blood.", "potential_condition": "None"},
                ]},
                {"months_ago": 5, "overall_status": "Attention Required", "summary": "Hemoglobin dropped to 11.2 g/dL. Mild iron deficiency suspected. Iron supplementation started.", "analysis": [
                    {"marker": "Hemoglobin", "value": "11.2", "unit": "g/dL", "status": "Low", "description": "Oxygen-carrying protein.", "potential_condition": "Mild Anemia"},
                    {"marker": "Ferritin", "value": "9", "unit": "ng/mL", "status": "Low", "description": "Iron storage protein.", "potential_condition": "Iron Deficiency"},
                ]},
                {"months_ago": 4, "overall_status": "Attention Required", "summary": "Anemia progressing. Vitamin B12 also deficient. Dual supplementation required.", "analysis": [
                    {"marker": "Hemoglobin", "value": "10.5", "unit": "g/dL", "status": "Low", "description": "Oxygen-carrying protein.", "potential_condition": "Anemia"},
                    {"marker": "Vitamin B12", "value": "180", "unit": "pg/mL", "status": "Low", "description": "Essential for nerve function.", "potential_condition": "B12 Deficiency"},
                    {"marker": "Ferritin", "value": "7", "unit": "ng/mL", "status": "Low", "description": "Iron storage protein.", "potential_condition": "Iron Deficiency"},
                ]},
                {"months_ago": 3, "overall_status": "Attention Required", "summary": "Slight improvement in hemoglobin. B12 still low. Continue supplements.", "analysis": [
                    {"marker": "Hemoglobin", "value": "11.0", "unit": "g/dL", "status": "Low", "description": "Oxygen-carrying protein.", "potential_condition": "Mild Anemia"},
                    {"marker": "Vitamin B12", "value": "220", "unit": "pg/mL", "status": "Low", "description": "Essential for nerve function.", "potential_condition": "B12 Deficiency"},
                ]},
                {"months_ago": 2, "overall_status": "Healthy", "summary": "Hemoglobin returned to normal range. B12 improving. Patient responding well.", "analysis": [
                    {"marker": "Hemoglobin", "value": "12.2", "unit": "g/dL", "status": "Normal", "description": "Oxygen-carrying protein.", "potential_condition": "None"},
                    {"marker": "Vitamin B12", "value": "310", "unit": "pg/mL", "status": "Normal", "description": "Essential for nerve function.", "potential_condition": "None"},
                    {"marker": "Ferritin", "value": "18", "unit": "ng/mL", "status": "Normal", "description": "Iron storage protein.", "potential_condition": "None"},
                ]},
                {"months_ago": 0, "overall_status": "Healthy", "summary": "Full recovery. All markers within normal limits. Continue monthly monitoring for next 3 months.", "analysis": [
                    {"marker": "Hemoglobin", "value": "12.9", "unit": "g/dL", "status": "Normal", "description": "Oxygen-carrying protein.", "potential_condition": "None"},
                    {"marker": "Ferritin", "value": "24", "unit": "ng/mL", "status": "Normal", "description": "Iron storage protein.", "potential_condition": "None"},
                    {"marker": "Vitamin B12", "value": "380", "unit": "pg/mL", "status": "Normal", "description": "Essential for nerve function.", "potential_condition": "None"},
                    {"marker": "Folic Acid", "value": "8.2", "unit": "ng/mL", "status": "Normal", "description": "Important for cell production.", "potential_condition": "None"},
                ]},
            ],
        }

        # Generic 6-month history for remaining users
        def generic_history(statuses):
            return [
                {"months_ago": i, "overall_status": s,
                 "summary": f"Routine checkup. Status: {s}. Markers reviewed by specialist.",
                 "analysis": [
                    {"marker": "Hemoglobin", "value": "13.5", "unit": "g/dL", "status": "Normal", "description": "Oxygen-carrying protein.", "potential_condition": "None"},
                    {"marker": "Total Cholesterol", "value": "185", "unit": "mg/dL", "status": "Normal", "description": "Overall cholesterol.", "potential_condition": "None"},
                ]}
                for i, s in enumerate(reversed(statuses))
            ]

        report_histories["zainab@carelytics.pk"] = generic_history(["Healthy","Healthy","Attention Required","Critical","Attention Required","Healthy"])
        report_histories["usman@carelytics.pk"]  = generic_history(["Healthy","Attention Required","Attention Required","Healthy","Healthy","Healthy"])
        report_histories["bilal@carelytics.pk"]  = generic_history(["Healthy","Healthy","Healthy","Attention Required","Healthy","Healthy"])

        # ─── SEED EACH USER ──────────────────────────────────────
        for i, u_dict in enumerate(users):
            u    = u_dict["obj"]
            age  = u_dict["age"]
            gender = u_dict["gender"]

            # Dependent
            dep = DependentProfile(primary_user_id=u.id, name=f"{u.name.split()[0]}'s Parent",
                                   relationship="Parent", age=age + 25)
            db.session.add(dep)

            # Reports (6 months of history)
            history = report_histories.get(u.email, generic_history(["Healthy"]*6))
            report_objs = []
            for rh in history:
                rdata = {"overall_status": rh["overall_status"], "summary": rh["summary"],
                         "analysis": rh["analysis"]}
                r = Report(user_id=u.id, analysis_data=json.dumps(rdata))
                r.created_at = now - timedelta(days=rh["months_ago"] * 30)
                db.session.add(r)
                report_objs.append(r)
            db.session.flush()

            oldest_report  = report_objs[0]
            current_report = report_objs[-1]

            # ── Appointments ─────────────────────────────────────
            dr1 = doctors[i % len(doctors)]
            dr2 = doctors[(i + 1) % len(doctors)]
            dr3 = doctors[(i + 2) % len(doctors)]

            # Completed (past)
            appt1 = Appointment(
                doctor_name=dr1["name"], specialty=dr1["specialty"],
                patient_name=u.name, patient_email=u.email, patient_phone="03001234567",
                patient_age=age, patient_gender=gender,
                date=(now - timedelta(days=15)).strftime("%Y-%m-%d"), time="10:00 AM",
                reason="Routine health checkup and report review.", status="Completed",
                report_id=oldest_report.id
            )
            db.session.add(appt1)
            db.session.flush()

            # Accepted / upcoming (video call ready)
            appt2 = Appointment(
                doctor_name=dr2["name"], specialty=dr2["specialty"],
                patient_name=u.name, patient_email=u.email, patient_phone="03001234567",
                patient_age=age, patient_gender=gender,
                date=(now + timedelta(days=3)).strftime("%Y-%m-%d"), time="02:30 PM",
                reason="Discussing latest AI report findings and medication review.", status="Accepted",
                report_id=current_report.id
            )
            db.session.add(appt2)

            # Pending (future)
            appt3 = Appointment(
                doctor_name=dr3["name"], specialty=dr3["specialty"],
                patient_name=u.name, patient_email=u.email, patient_phone="03001234567",
                patient_age=age, patient_gender=gender,
                date=(now + timedelta(days=10)).strftime("%Y-%m-%d"), time="11:00 AM",
                reason="Follow-up consultation for ongoing treatment plan.", status="Pending",
                report_id=current_report.id
            )
            db.session.add(appt3)

            # ── Prescription linked to completed appointment ──────
            med_sets = [
                ['Metformin 500mg - 1x daily (morning)', 'Vitamin D3 5000 IU - 1x weekly', 'Omega-3 1000mg - 1x daily'],
                ['Neurobion Forte - 1x daily after meal', 'Folic Acid 5mg - 1x daily', 'Iron Sulfate 200mg - 2x daily'],
                ['Folic Acid 5mg - 2x daily', 'Vitamin C 500mg - at night', 'Iron IV (in-hospital)'],
                ['Aspirin 75mg - 1x daily', 'Atorvastatin 20mg - 1x night', 'Ramipril 5mg - 1x morning'],
                ['Panadol 500mg - SOS', 'Vitamin C 1000mg - 1x daily', 'B-Complex - 1x daily'],
            ]
            diagnoses = [
                'Pre-Diabetes / Elevated Fasting Glucose',
                'Vitamin B12 Deficiency / Iron Deficiency Anemia',
                'Severe Iron Deficiency Anemia',
                'Mild Hypertension & Dyslipidemia',
                'General Wellness / Minor Symptoms',
            ]
            presc = Prescription(
                appointment_id=appt1.id, patient_email=u.email, doctor_name=dr1["name"],
                diagnosis=diagnoses[i % len(diagnoses)],
                medicines=json.dumps(med_sets[i % len(med_sets)]),
                notes="Follow prescribed dosage. Drink 8 glasses of water daily. Avoid processed foods. Return in 4 weeks."
            )
            db.session.add(presc)

        db.session.commit()
        print("  Database seeded! Each user now has:")
        print("    [OK] 6 months of report history")
        print("    [OK] 3 appointments (1 Completed, 1 Accepted, 1 Pending)")
        print("    [OK] 1 digital prescription with medicines")
        print("    [OK] 1 family dependent profile")

if __name__ == "__main__":
    seed()
