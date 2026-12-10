// Dashboard Logic with Mock Data
document.addEventListener('DOMContentLoaded', () => {
    const currentUser = getCurrentUser();

    if (!currentUser) {
        window.location.href = 'login.html';
        return;
    }

    // Initialize Dashboard
    initializeDashboard(currentUser);
    loadUserData(currentUser);
    loadMedications();
    
    // --- Family Health Hub Logic ---
    loadDependents(currentUser.id);
    
    const familyForm = document.getElementById('add-family-form');
    if (familyForm) {
        familyForm.onsubmit = async (e) => {
            e.preventDefault();
            const name = document.getElementById('family-name').value;
            const relationship = document.getElementById('family-rel').value;
            const age = document.getElementById('family-age').value;
            
            try {
                const res = await fetch(`http://127.0.0.1:8080/api/dependents?user_id=${currentUser.id}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, relationship, age })
                });
                if (res.ok) {
                    alert('Family member added to your hub!');
                    document.getElementById('family-modal').style.display = 'none';
                    loadDependents(currentUser.id);
                }
            } catch (err) {
                console.error("Family Add Error:", err);
            }
        };
    }

    const profileSwitcher = document.getElementById('profile-switcher');
    if (profileSwitcher) {
        profileSwitcher.onchange = (e) => {
            const val = e.target.value;
            const overlay = document.getElementById('profile-switch-overlay');
            overlay.style.display = 'flex';
            
            setTimeout(() => {
                if (val === 'primary') {
                    initializeDashboard(currentUser);
                    loadUserData(currentUser);
                } else {
                    const depName = profileSwitcher.options[profileSwitcher.selectedIndex].text;
                    document.getElementById('sidebar-name').textContent = depName;
                    document.getElementById('welcome-name').textContent = depName.split(' ')[0];
                    document.getElementById('health-score').textContent = '--';
                    displayReportHistory([]);
                    document.getElementById('total-reports').textContent = '0';
                }
                overlay.style.display = 'none';
            }, 1500);
        };
    }
});

async function loadDependents(userId) {
    try {
        const res = await fetch(`http://127.0.0.1:8080/api/dependents?user_id=${userId}`);
        if (res.ok) {
            const deps = await res.json();
            const switcher = document.getElementById('profile-switcher');
            // Reset to default
            switcher.innerHTML = '<option value="primary">Me (Primary Account)</option>';
            deps.forEach(d => {
                const opt = document.createElement('option');
                opt.value = d.id;
                opt.textContent = `${d.name} (${d.relationship})`;
                switcher.appendChild(opt);
            });
        }
    } catch (err) {
        console.error("Load dependents error:", err);
    }
}

function initializeDashboard(user) {
    // Set user name in multiple places
    document.getElementById('sidebar-name').textContent = user.name;
    document.getElementById('welcome-name').textContent = user.name.split(' ')[0];
    const userNameEl = document.getElementById('user-name');
    if (userNameEl) userNameEl.textContent = user.name;

    // Set health score
    document.getElementById('health-score').textContent = user.healthScore || 85;
    document.getElementById('avg-score').textContent = user.healthScore || 85;

    // Set last update
    const lastUpdate = new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
    document.getElementById('last-update').textContent = lastUpdate;
}

async function loadUserData(user) {
    if (!user.medications) {
        updateUserData({ medications: [] });
        user.medications = [];
    }

    // --- Per-user mock data keyed by email ---
    const MOCK_DATA = {
        'ahmed@carelytics.pk': {
            reports: [
                { id: 1, overall_status: 'Healthy', summary: 'Sabhi vitals normal hain. Cholesterol, BP, aur sugar sab theek hai. Patient excellent health mein hai.', created_at: new Date(Date.now() - 180*24*60*60*1000).toISOString() },
                { id: 2, overall_status: 'Attention Required', summary: 'Fasting Blood Sugar thoda elevated hai (110 mg/dL). Normal range 70-100 mg/dL hai. Sugar control ke liye mashwara diya gaya.', created_at: new Date().toISOString() }
            ],
            appointments: [
                { id: 1, doctor_name: 'Dr. Kamran Ahmed', specialty: 'Endocrinologist', patient_name: user.name, patient_email: user.email, date: new Date(Date.now() - 2*24*60*60*1000).toISOString().split('T')[0], time: '10:00 AM', reason: 'Blood sugar levels discuss karna tha.', status: 'Completed' },
                { id: 2, doctor_name: 'Dr. Bilal Qureshi', specialty: 'Cardiologist', patient_name: user.name, patient_email: user.email, date: new Date(Date.now() + 2*24*60*60*1000).toISOString().split('T')[0], time: '03:00 PM', reason: 'Routine BP check.', status: 'Pending' },
                { id: 3, doctor_name: 'Dr. Sana Tariq', specialty: 'Senior Hematologist', patient_name: user.name, patient_email: user.email, date: new Date(Date.now() + 5*24*60*60*1000).toISOString().split('T')[0], time: '11:00 AM', reason: 'CBC test ki report discuss karni hai.', status: 'Accepted' }
            ],
            prescriptions: [
                { id: 1, appointment_id: 1, doctor_name: 'Dr. Kamran Ahmed', diagnosis: 'Pre-Diabetes / Elevated Fasting Glucose', medicines: ['Metformin 500mg - 1x daily (subah)', 'Vitamin D3 5000 IU - 1x weekly'], notes: 'Low-carb diet follow karain aur rozana 30 minute walk karain.', created_at: new Date(Date.now() - 2*24*60*60*1000).toISOString() }
            ],
            medications: [
                { name: 'Metformin 500mg', dosage: '500mg', frequency: 'Roz subah', time: '08:00 AM' },
                { name: 'Vitamin D3', dosage: '5000 IU', frequency: 'Hafta mein ek dafa', time: '09:00 AM' }
            ]
        },
        'fatima@carelytics.pk': {
            reports: [
                { id: 3, overall_status: 'Healthy', summary: 'Purane tests mein koi masla nahi tha. Tamam markers normal range mein thay.', created_at: new Date(Date.now() - 180*24*60*60*1000).toISOString() },
                { id: 4, overall_status: 'Attention Required', summary: 'Hemoglobin thoda kam hai (10.5 g/dL). Iron ki kami ki wajah se anemia ke asaar. Nutritionist se consultation recommended.', created_at: new Date().toISOString() }
            ],
            appointments: [
                { id: 4, doctor_name: 'Dr. Aisha Khan', specialty: 'Nutritionist', patient_name: user.name, patient_email: user.email, date: new Date(Date.now() - 10*24*60*60*1000).toISOString().split('T')[0], time: '04:00 PM', reason: 'Weight management aur diet plan.', status: 'Completed' },
                { id: 5, doctor_name: 'Dr. Sana Tariq', specialty: 'Senior Hematologist', patient_name: user.name, patient_email: user.email, date: new Date(Date.now() + 3*24*60*60*1000).toISOString().split('T')[0], time: '02:00 PM', reason: 'Anemia ki routine checkup.', status: 'Accepted' }
            ],
            prescriptions: [
                { id: 2, appointment_id: 4, doctor_name: 'Dr. Aisha Khan', diagnosis: 'Vitamin B12 Deficiency / Iron Deficiency Anemia', medicines: ['Neurobion Forte - 1x daily after meal', 'Folic Acid 5mg - 1x daily', 'Iron Sulfate 200mg - 2x daily'], notes: 'Leafy greens aur dairy products zyada khain. Hafta mein 3 baar exercise karain.', created_at: new Date(Date.now() - 10*24*60*60*1000).toISOString() }
            ],
            medications: [
                { name: 'Neurobion Forte', dosage: '1 tablet', frequency: 'Roz khane ke baad', time: '01:00 PM' },
                { name: 'Folic Acid 5mg', dosage: '5mg', frequency: 'Roz', time: '09:00 AM' }
            ]
        },
        'zainab@carelytics.pk': {
            reports: [
                { id: 5, overall_status: 'Healthy', summary: 'Purane tests sab normal thay.', created_at: new Date(Date.now() - 180*24*60*60*1000).toISOString() },
                { id: 6, overall_status: 'Critical', summary: 'Hemoglobin 8.5 g/dL hai (Severe Anemia). Fehrist mein iron, ferritin, aur B12 sab low hain. Fori mashwara zaroori hai.', created_at: new Date().toISOString() }
            ],
            appointments: [
                { id: 6, doctor_name: 'Dr. Sana Tariq', specialty: 'Senior Hematologist', patient_name: user.name, patient_email: user.email, date: new Date(Date.now() + 1*24*60*60*1000).toISOString().split('T')[0], time: '11:30 AM', reason: 'Severe weakness, low hemoglobin detected.', status: 'Pending' },
                { id: 7, doctor_name: 'Dr. Kamran Ahmed', specialty: 'Endocrinologist', patient_name: user.name, patient_email: user.email, date: new Date(Date.now() + 5*24*60*60*1000).toISOString().split('T')[0], time: '02:30 PM', reason: 'Routine follow-up.', status: 'Accepted' }
            ],
            prescriptions: [
                { id: 3, appointment_id: 6, doctor_name: 'Dr. Sana Tariq', diagnosis: 'Severe Iron Deficiency Anemia', medicines: ['Iron IV Infusion (hospital)', 'Folic Acid 5mg - 2x daily', 'Vitamin C 500mg - raat ko'], notes: 'Complete bed rest. Red meat aur spinach khain. 1 hafte mein follow-up karain.', created_at: new Date().toISOString() }
            ],
            medications: [
                { name: 'Folic Acid 5mg', dosage: '5mg', frequency: '2x roz', time: '09:00 AM' },
                { name: 'Vitamin C 500mg', dosage: '500mg', frequency: 'Roz raat', time: '09:00 PM' }
            ]
        }
    };

    // Generic fallback for any other user
    const DEFAULT_MOCK = {
        reports: [
            { id: 99, overall_status: 'Healthy', summary: 'Purani report mein sab kuch normal tha. Koi bhi alarming marker nahi mila.', created_at: new Date(Date.now() - 180*24*60*60*1000).toISOString() },
            { id: 100, overall_status: 'Attention Required', summary: 'Thoda elevated cholesterol (LDL: 145 mg/dL). Exercise aur diet improve karne ki salah di gayi.', created_at: new Date().toISOString() }
        ],
        appointments: [
            { id: 98, doctor_name: 'Dr. Aisha Khan', specialty: 'Nutritionist', patient_name: user.name, patient_email: user.email, date: new Date(Date.now() - 10*24*60*60*1000).toISOString().split('T')[0], time: '10:00 AM', reason: 'Routine follow-up.', status: 'Completed' },
            { id: 99, doctor_name: 'Dr. Bilal Qureshi', specialty: 'Cardiologist', patient_name: user.name, patient_email: user.email, date: new Date(Date.now() + 5*24*60*60*1000).toISOString().split('T')[0], time: '02:30 PM', reason: 'Cholesterol discussion aur lifestyle advice.', status: 'Accepted' }
        ],
        prescriptions: [
            { id: 99, appointment_id: 98, doctor_name: 'Dr. Aisha Khan', diagnosis: 'Mild Hypercholesterolemia', medicines: ['Atorvastatin 10mg - 1x raat ko', 'Omega-3 Fish Oil 1000mg - 1x daily'], notes: 'Fried food se parhez karain. Rozana 30 minute walk karain.', created_at: new Date(Date.now() - 10*24*60*60*1000).toISOString() }
        ],
        medications: [
            { name: 'Atorvastatin 10mg', dosage: '10mg', frequency: 'Roz raat', time: '09:00 PM' },
            { name: 'Omega-3 Fish Oil', dosage: '1000mg', frequency: 'Roz subah', time: '08:00 AM' }
        ]
    };

    const mockForUser = MOCK_DATA[user.email] || DEFAULT_MOCK;

    // Load Reports
    try {
        const response = await fetch(`http://127.0.0.1:8080/api/reports/${user.id}`);
        if(response.ok) {
            const rawReports = await response.json();
            // Normalize API response shape: {id, created_at, analysis:{overall_status,summary,...}}
            const reports = rawReports.length > 0 ? rawReports.map(r => ({
                id: r.id,
                created_at: r.created_at,
                overall_status: r.analysis?.overall_status || 'Healthy',
                summary: r.analysis?.summary || 'Report analyzed successfully.'
            })) : mockForUser.reports;
            document.getElementById('total-reports').textContent = reports.length;
            displayReportHistory(reports);
            createHealthChart(reports);
        } else {
            throw new Error('API failed');
        }
    } catch(err) {
        document.getElementById('total-reports').textContent = mockForUser.reports.length;
        displayReportHistory(mockForUser.reports);
        createHealthChart(mockForUser.reports);
    }
    
    // Load Prescriptions
    try {
        const pRes = await fetch(`http://127.0.0.1:8080/api/prescriptions?email=${encodeURIComponent(user.email)}`);
        if (pRes.ok) {
            const prescs = await pRes.json();
            const finalPrescs = (prescs && prescs.length > 0) ? prescs : mockForUser.prescriptions;
            displayPrescriptionHistory(finalPrescs);
        } else { throw new Error(); }
    } catch(err) {
        displayPrescriptionHistory(mockForUser.prescriptions);
    }

    // Load Appointments
    try {
        const aRes = await fetch(`http://127.0.0.1:8080/api/appointments?patient_email=${encodeURIComponent(user.email)}`);
        if (aRes.ok) {
            const appts = await aRes.json();
            const finalAppts = (appts && appts.length > 0) ? appts : mockForUser.appointments;
            displayPatientAppointments(finalAppts);
        } else { throw new Error(); }
    } catch(err) {
        displayPatientAppointments(mockForUser.appointments);
    }

    // Load Medications (from localStorage or mock)
    const storedMeds = user.medications || [];
    const finalMeds = storedMeds.length > 0 ? storedMeds : mockForUser.medications;
    if (storedMeds.length === 0) {
        updateUserData({ medications: finalMeds });
    }
    document.getElementById('med-count').textContent = finalMeds.length;
    displayMedications(finalMeds);
}

function displayReportHistory(reports) {
    const container = document.getElementById('report-history');

    if (!reports || reports.length === 0) {
        container.innerHTML = '<p style="color: var(--text-sub); text-align: center; padding: 2rem;">No reports yet. <a href="analyze.html" style="color: var(--primary);">Upload your first report</a></p>';
        return;
    }

    container.innerHTML = reports.map(report => `
        <div class="marker-card" style="border-left: 4px solid ${report.overall_status === 'Healthy' ? '#10b981' : (report.overall_status === 'Critical' ? '#ef4444' : '#f59e0b')}; margin-bottom: 1rem;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                <strong>Analysis Report #${report.id}</strong>
                <span style="font-size: 0.85rem; color: var(--text-sub);">${new Date(report.created_at).toLocaleDateString()}</span>
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center;">
                <span style="color: ${report.overall_status === 'Healthy' ? '#10b981' : (report.overall_status === 'Critical' ? '#ef4444' : '#f59e0b')}; font-weight: 600; font-size: 0.9rem;">● ${report.overall_status}</span>
                <span style="font-size: 0.85rem; color: var(--text-sub); flex: 1; margin-left: 1rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${report.summary.substring(0, 100)}...</span>
            </div>
        </div>
    `).join('');
}

function displayPrescriptionHistory(prescs) {
    const container = document.getElementById('prescription-history');
    if (!prescs || prescs.length === 0) return;

    container.innerHTML = '';
    
    // Create elements dynamically so we can attach onclick download events
    prescs.forEach(p => {
        const div = document.createElement('div');
        div.className = 'marker-card';
        div.style.borderLeft = '4px solid var(--primary)';
        div.style.marginBottom = '1rem';
        div.style.background = 'white';
        
        let medsStr = p.medicines.map(m => `💊 ${m}`).join('<br>');
        
        div.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.5rem;">
                <div>
                    <strong style="color: var(--primary); font-size: 1.1rem;">${p.doctor_name}</strong>
                    <div style="font-size: 0.85rem; color: var(--text-sub); margin-top: 0.2rem;">${new Date(p.created_at).toLocaleString()}</div>
                </div>
                <button class="btn-primary" style="padding: 0.3rem 0.8rem; font-size: 0.8rem; margin:0;" onclick="downloadPrescription(${p.id})">📄 Download PDF</button>
            </div>
            <hr style="border:none; border-top:1px dashed #e2e8f0; margin:0.8rem 0;">
            <div style="margin-bottom:0.5rem;">
                <span style="font-weight:600; font-size:0.9rem;">Diagnosis:</span> <span style="font-size:0.9rem;">${p.diagnosis}</span>
            </div>
            <div style="margin-bottom:0.5rem; font-size:0.9rem;">
                <strong>Medicines Rx:</strong><br>
                ${medsStr}
            </div>
            ${p.notes ? `<div style="font-size:0.85rem; padding:0.5rem; background:#f8fafc; border-radius:4px; margin-top:0.5rem;"><i>Note: ${p.notes}</i></div>` : ''}
        `;
        
        // Save prescription object onto window so we can build PDF easily without refetching
        window[`presc_${p.id}`] = p;
        
        container.appendChild(div);
    });
}

function displayPatientAppointments(appts) {
    const container = document.getElementById('patient-appts-list');
    if (!appts || appts.length === 0) {
        container.innerHTML = '<p style="color: var(--text-sub); text-align: center; padding: 2rem;">No appointments found. <a href="doctors.html" style="color: var(--primary);">Book an Appointment</a></p>';
        return;
    }

    container.innerHTML = appts.map(a => {
        let statusColor = '#f59e0b'; // Pending
        if(a.status === 'Accepted') statusColor = '#10b981';
        if(a.status === 'Completed') statusColor = '#3b82f6';
        if(a.status === 'Declined') statusColor = '#ef4444';

        let actionHtml = '';
        if(a.status === 'Accepted') {
            actionHtml = `<a href="video-call.html?room=Carelytics_Appt_${a.id}" target="_blank" class="btn-primary" style="padding:0.4rem 1rem; font-size:0.85rem; margin:0; background:#10b981; border:none; text-decoration:none;">Enter Waiting Room 📹</a>`;
        }

        const aptDate = new Date(a.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

        return `
            <div class="marker-card" style="border-left: 4px solid ${statusColor}; margin-bottom: 1rem; background: white;">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.5rem;">
                    <div>
                        <strong style="color: var(--text-main); font-size: 1.1rem;">${a.doctor_name}</strong>
                        <span style="font-size:0.8rem; background:#f1f5f9; padding:0.2rem 0.6rem; border-radius:12px; margin-left:0.5rem; color:#64748b;">${a.specialty}</span>
                        <div style="font-size: 0.9rem; color: var(--text-sub); margin-top: 0.4rem;">📅 ${aptDate} at ${a.time}</div>
                    </div>
                    <div style="text-align:right;">
                        <span style="display:inline-block; margin-bottom:0.5rem; padding:0.2rem 0.6rem; font-size:0.8rem; font-weight:600; border-radius:12px; border:1px solid ${statusColor}; color:${statusColor};">${a.status}</span><br>
                        <div style="display:flex; gap:0.5rem; justify-content:flex-end; align-items:center;">
                            ${actionHtml}
                            <button onclick="addToCalendar('${a.doctor_name}', '${a.date}', '${a.time}')" style="background:#eef2ff; color:var(--primary); border:1px solid var(--primary); padding:0.4rem 0.8rem; border-radius:8px; font-size:0.8rem; cursor:pointer; font-weight:600;">📅 Calendar</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

window.downloadPrescription = function(pid) {
    const p = window[`presc_${pid}`];
    if(!p) return;
    
    const wrapper = document.createElement('div');
    wrapper.style.padding = '2rem';
    wrapper.style.fontFamily = 'monospace';
    wrapper.style.background = 'white';
    wrapper.style.color = 'black';
    wrapper.innerHTML = `
        <div style="text-align: center; border-bottom: 2px solid #ccc; padding-bottom: 1rem; margin-bottom: 1rem;">
            <h1 style="margin:0; font-size:2rem;">Carelytics e-Prescription</h1>
            <p style="margin:0; color:#555;">Official Digital Health Record</p>
        </div>
        <div style="display:flex; justify-content:space-between; margin-bottom: 2rem;">
            <div>
                <b>Doctor:</b> ${p.doctor_name}<br>
                <b>Diagnosis:</b> ${p.diagnosis}
            </div>
            <div style="text-align: right;">
                <b>Date:</b> ${new Date(p.created_at).toLocaleDateString()}<br>
                <b>Appt Ref:</b> #${p.appointment_id}
            </div>
        </div>
        <h3>Rx (Medication)</h3>
        <ul style="line-height:2;">
            ${p.medicines.map(m => `<li>${m}</li>`).join('')}
        </ul>
        <br><br>
        <div style="border-top:1px dashed #ccc; padding-top:1rem;">
            <b>Notes:</b> ${p.notes || 'None'}
        </div>
        <br><br><br>
        <div style="text-align:right;">
            <i>Digitally Signed: <u>${p.doctor_name}</u></i>
        </div>
    `;
    
    html2pdf().from(wrapper).set({
        margin: 10,
        filename: 'prescription_'+pid+'.pdf',
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    }).save();
}

function createHealthChart(reports) {
    const ctx = document.getElementById('healthChart');
    if (!ctx) return;

    // Destroy existing chart if it exists
    const existingChart = Chart.getChart(ctx);
    if (existingChart) {
        existingChart.destroy();
    }

    const currentUser = getCurrentUser();

    // Map health score based on overall_status
    // Healthy = 95, Attention Required = 70, Critical = 40
    let trendScores = [];
    let trendDates = [];

    reports.slice().reverse().forEach(r => {
        let sc = 85;
        if(r.overall_status === 'Healthy') sc = 95;
        if(r.overall_status === 'Attention Required') sc = 70;
        if(r.overall_status === 'Critical') sc = 40;
        trendScores.push(sc);
        
        const mo = new Date(r.created_at).toLocaleString('default', { month: 'short' });
        trendDates.push(mo);
    });

    // If less than 6 reports, pad with 0s at the start for visual appeal
    while (trendScores.length < 6) {
        if(trendScores.length === 0) {
            trendScores.push(currentUser.healthScore || 85);
            trendDates.push("Current");
        } else {
            trendScores.unshift(0);
            trendDates.unshift("");
        }
    }
    
    // Take exactly last 6
    trendScores = trendScores.slice(-6);
    trendDates = trendDates.slice(-6);

    new Chart(ctx, {
        type: 'line',
        data: {
            labels: trendDates,
            datasets: [{
                label: 'Health Trend',
                data: trendScores,
                borderColor: '#4338ca',
                backgroundColor: 'rgba(67, 56, 202, 0.1)',
                tension: 0.4,
                fill: true,
                pointRadius: 5,
                pointBackgroundColor: '#4338ca',
                pointBorderColor: '#fff',
                pointBorderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: '#1e293b',
                    padding: 12,
                    titleColor: '#fff',
                    bodyColor: '#fff',
                    borderColor: '#4338ca',
                    borderWidth: 1
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    min: 0,
                    max: 100,
                    ticks: {
                        callback: function (value) {
                            return value;
                        }
                    },
                    grid: {
                        color: 'rgba(0, 0, 0, 0.05)'
                    }
                },
                x: {
                    grid: {
                        display: false
                    }
                }
            }
        }
    });
}

// Medication Management
function loadMedications() {
    const currentUser = getCurrentUser();
    const medications = currentUser.medications || [];

    document.getElementById('med-count').textContent = medications.length;
    displayMedications(medications);
}

function displayMedications(medications) {
    const container = document.getElementById('medication-list');

    if (!medications || medications.length === 0) {
        container.innerHTML = '<p style="color: var(--text-sub); text-align: center; padding: 2rem;">No medications added yet.</p>';
        return;
    }

    container.innerHTML = medications.map((med, index) => `
        <div class="glass-card" style="padding: 1.5rem; margin-bottom: 1rem; display: flex; justify-content: space-between; align-items: center; border-left: ${med.whatsapp ? '4px solid #25D366' : 'none'};">
            <div>
                <h4 style="margin-bottom: 0.5rem;">${med.name}</h4>
                <p style="font-size: 0.9rem; color: var(--text-sub); margin-bottom: 0.25rem;">${med.dosage} - ${med.frequency}</p>
                <div style="display:flex; align-items:center; gap:0.8rem;">
                    <span style="font-size: 0.85rem; color: var(--primary);">⏰ ${med.time}</span>
                    ${med.whatsapp ? '<span style="font-size:0.7rem; background:#dcfce7; color:#166534; padding:0.2rem 0.5rem; border-radius:10px; font-weight:600;">📱 WhatsApp AI Active</span>' : ''}
                </div>
            </div>
            <button onclick="deleteMedication(${index})" style="background: #fee2e2; color: #dc2626; border: none; padding: 0.5rem 1rem; border-radius: 8px; cursor: pointer; font-weight: 600;">Delete</button>
        </div>
    `).join('');
}

function addMedication() {
    document.getElementById('med-modal').style.display = 'flex';
}

function closeMedModal() {
    document.getElementById('med-modal').style.display = 'none';
    document.getElementById('med-form').reset();
}

// Handle medication form submission
document.getElementById('med-form')?.addEventListener('submit', (e) => {
    e.preventDefault();

    const currentUser = getCurrentUser();
    const medications = currentUser.medications || [];

    const newMed = {
        name: document.getElementById('med-name').value,
        dosage: document.getElementById('med-dosage').value,
        frequency: document.getElementById('med-frequency').value,
        time: document.getElementById('med-time').value,
        whatsapp: document.getElementById('med-whatsapp').checked,
        addedAt: new Date().toISOString()
    };
    
    if(newMed.whatsapp) {
        showToast("📱 AI WhatsApp Reminder Scheduled!");
    }

    medications.push(newMed);
    updateUserData({ medications });

    closeMedModal();
    loadMedications();
});

function deleteMedication(index) {
    if (!confirm('Are you sure you want to delete this medication?')) return;

    const currentUser = getCurrentUser();
    const medications = currentUser.medications || [];
    medications.splice(index, 1);

    updateUserData({ medications });
    loadMedications();
}

// Section Navigation
function showSection(sectionName) {
    // Hide all main sections
    const sections = ['quick-stats-section', 'health-trends-section', 'report-history-section', 'patient-appts-section', 'prescriptions-section', 'medications-section', 'book-appt-section'];
    sections.forEach(s => {
        const el = document.getElementById(s);
        if(el) el.style.display = 'none';
    });

    // Update active button styling
    const buttons = document.querySelectorAll('.db-sidebar button');
    buttons.forEach(btn => {
        if (btn.textContent.toLowerCase().includes(sectionName.toLowerCase())) {
            btn.style.background = 'var(--primary)';
            btn.style.color = 'white';
            btn.style.border = 'none';
        } else {
            btn.style.background = 'transparent';
            btn.style.color = 'var(--text-main)';
            btn.style.border = '1px solid #e2e8f0';
        }
    });

    if(sectionName === 'book-appt' || sectionName === 'appointments') {
        document.getElementById('book-appt-section').style.display = 'block';
        loadDoctorsIntoDashboard();
        return;
    }

    // Default: Show all overview sections
    if(sectionName === 'overview') {
        sections.forEach(s => {
            const el = document.getElementById(s);
            if(el && s !== 'book-appt-section') el.style.display = 'block';
        });
    } else {
        const targetSection = sectionName === 'reports' ? 'report-history-section' :
                            sectionName === 'medications' ? 'medications-section' :
                            sectionName === 'prescriptions' ? 'prescriptions-section' :
                            sectionName === 'trends' ? 'health-trends-section' :
                            sectionName === 'appointments' ? 'book-appt-section' : null;
        if(targetSection) document.getElementById(targetSection).style.display = 'block';
    }

    // Scroll to top of main content
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function loadDoctorsIntoDashboard() {
    const grid = document.getElementById('db-dr-grid');
    const doctors = [
        { name: 'Dr. Sana Tariq', spec: 'Senior Hematologist', icon: '👨‍⚕️', color: '#e0f2fe' },
        { name: 'Dr. Kamran Ahmed', spec: 'Endocrinologist', icon: '👩‍⚕️', color: '#fef2f2' },
        { name: 'Dr. Aisha Khan', spec: 'Nutrition Specialist', icon: '👨‍⚕️', color: '#f0fdf4' },
        { name: 'Dr. Bilal Qureshi', spec: 'Cardiologist', icon: '👨‍⚕️', color: '#fffbeb' }
    ];

    grid.innerHTML = doctors.map(dr => `
        <div class="dr-card" style="background:white; padding:1.5rem; border-radius:16px; border:1px solid #e2e8f0; text-align:center;">
            <div style="font-size:3rem; background:${dr.color}; width:80px; height:80px; display:flex; align-items:center; justify-content:center; border-radius:50%; margin:0 auto 1rem;">${dr.icon}</div>
            <h4 style="margin-bottom:0.25rem;">${dr.name}</h4>
            <p style="font-size:0.85rem; color:var(--primary); margin-bottom:1rem;">${dr.spec}</p>
            <button onclick="openBookingModal('${dr.name}', '${dr.spec}')" class="btn-primary" style="width:100%; margin:0; padding:10px;">Book Now</button>
        </div>
    `).join('');
}

window.openBookingModal = function(name, spec) {
    const currentUser = getCurrentUser();
    document.getElementById('booking-dr-name').innerText = name;
    document.getElementById('booking-dr-spec').innerText = spec;
    
    // Auto-fill user details
    if(currentUser) {
        document.getElementById('book-name').value = currentUser.name || '';
        document.getElementById('book-phone').value = currentUser.phone || '';
    }
    
    document.getElementById('booking-modal').style.display = 'flex';
}

// Handle booking form
document.body.addEventListener('submit', async (e) => {
    if(e.target.id !== 'booking-form') return;
    e.preventDefault();
    
    const currentUser = getCurrentUser();
    const drName = document.getElementById('booking-dr-name').innerText;
    const date = document.getElementById('book-date').value;
    const time = document.getElementById('book-time').value;

    const apptData = {
        doctor_name: drName,
        specialty: document.getElementById('booking-dr-spec').innerText,
        patient_name: document.getElementById('book-name').value,
        patient_phone: document.getElementById('book-phone').value,
        patient_email: currentUser.email,
        patient_age: 30, // Default or fetch if available
        patient_gender: 'Other',
        date: date,
        time: time,
        reason: 'Consultation for AI Health Report',
        status: 'Accepted'
    };

    try {
        const res = await fetch('http://127.0.0.1:8080/api/appointments', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(apptData)
        });
        if(res.ok) {
            showToast("✅ Appointment Booked Successfully!");
            if(window.showSMSNotification) {
                window.showSMSNotification('Carelytics AI', `Hi ${apptData.patient_name.split(' ')[0]}, your appointment with ${drName} is booked for ${date} at ${time}. Payment of PKR 2,000 received. ✅`);
            }
            document.getElementById('booking-modal').style.display = 'none';
            // Refresh appointments list
            const updatedApptsArr = await fetch(`http://127.0.0.1:8080/api/appointments?name=${encodeURIComponent(currentUser.name)}`).then(r => r.json());
            displayPatientAppointments(updatedApptsArr);
            showSection('overview');
        } else {
            alert("Booking failed. Please try again.");
        }
    } catch(err) {
        console.error("Booking Error:", err);
        alert("Server error. Make sure the backend is running.");
    }
});

// Phase 3 Helper Functions
window.addToCalendar = function(drName, date, time) {
    const start = new Date(date + ' ' + time).toISOString().replace(/-|:|\.\d\d\d/g, "");
    const end = new Date(new Date(date + ' ' + time).getTime() + 30*60000).toISOString().replace(/-|:|\.\d\d\d/g, "");
    const url = `https://www.google.com/calendar/render?action=TEMPLATE&text=Consultation+with+${encodeURIComponent(drName)}&dates=${start}/${end}&details=Video+Consultation+via+Carelytics+AI&sf=true&output=xml`;
    window.open(url, '_blank');
}

function showToast(msg) {
    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed; bottom: 30px; right: 30px; background: #1e293b; color: white;
        padding: 1rem 2rem; border-radius: 12px; font-weight: 600; box-shadow: 0 10px 25px rgba(0,0,0,0.2);
        z-index: 100000; animation: fadeSlideUp 0.3s ease;
    `;
    toast.innerText = msg;
    document.body.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transition = '0.3s';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}
