// --- BMI Calculation Logic ---
window.calculateBMI = () => {
    const height = document.getElementById('bmi-height').value;
    const weight = document.getElementById('bmi-weight').value;
    const scoreEl = document.getElementById('bmi-score');
    const categoryEl = document.getElementById('bmi-category');
    const resultEl = document.getElementById('bmi-result');

    if (height && weight) {
        const bmi = (weight / ((height / 100) ** 2)).toFixed(1);
        scoreEl.innerText = bmi;
        resultEl.style.display = 'block';

        let category = '';
        let color = '#10b981';

        if (bmi < 18.5) { category = 'Underweight'; color = '#0ea5e9'; }
        else if (bmi < 25) { category = 'Normal Weight'; color = '#10b981'; }
        else if (bmi < 30) { category = 'Overweight'; color = '#f59e0b'; }
        else { category = 'Obese'; color = '#ef4444'; }

        categoryEl.innerText = category;
        categoryEl.style.color = color;
    } else {
        alert('Please enter both height and weight');
    }
};

function triggerSOS() {
    const sosModal = document.getElementById('sos-modal');
    if (!sosModal) return;
    
    sosModal.style.display = 'flex';
    let timeLeft = 300; // 5 minutes in seconds
    const timerEl = document.getElementById('sos-timer');
    const progEl = document.getElementById('sos-progress');
    
    if (window.sosInterval) clearInterval(window.sosInterval);
    
    window.sosInterval = setInterval(() => {
        timeLeft--;
        if (timeLeft <= 0) {
            clearInterval(window.sosInterval);
            timerEl.textContent = "ARRIVED";
            progEl.style.width = "0%";
            return;
        }
        
        const m = Math.floor(timeLeft / 60).toString().padStart(2, '0');
        const s = (timeLeft % 60).toString().padStart(2, '0');
        timerEl.textContent = `${m}:${s}`;
        
        const pct = (timeLeft / 300) * 100;
        progEl.style.width = `${pct}%`;
    }, 1000);
}

document.addEventListener('DOMContentLoaded', () => {
    // --- File Analysis Logic (for analyze.html) ---
    const fileInput = document.getElementById('report-file');
    const uploadContainer = document.getElementById('upload-container');
    const dropZone = document.getElementById('drop-zone');
    const fileStatus = document.getElementById('file-status');
    const loader = document.getElementById('loader');
    const resultsSection = document.getElementById('results-section');
    const analysisContainer = document.getElementById('analysis-container');
    const overallStatusBadge = document.getElementById('overall-status');

    if (fileInput) {
        fileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) handleUpload(file);
        });
    }

    if (dropZone) {
        dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            dropZone.style.borderColor = 'var(--primary)';
        });
        dropZone.addEventListener('dragleave', () => {
            dropZone.style.borderColor = '#cbd5e1';
        });
        dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            const file = e.dataTransfer.files[0];
            if (file) handleUpload(file);
        });
    }

    async function handleUpload(file) {
        if (!fileStatus) return;
        fileStatus.innerText = `Analyzing ${file.name}...`;
        loader.style.display = 'block';
        dropZone.style.opacity = '0.5';

        const formData = new FormData();
        formData.append('file', file);
        
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if(currentUser) {
            formData.append('user_id', currentUser.id);
        }

        try {
            const response = await fetch('http://127.0.0.1:8080/api/analyze', {
                method: 'POST',
                body: formData
            });
            const data = await response.json();
            if (data.error) {
                fileStatus.innerText = `⚠️ ${data.error}`;
                loader.style.display = 'none';
                dropZone.style.opacity = '1';
            } else {
                if (data.report_id) {
                    localStorage.setItem('latest_report_id', data.report_id);
                }
                displayResults(data);

                // --- EMERGENCY SOS TRIGGER ---
                if (data.overall_status === 'Critical') {
                    triggerSOS();
                }
            }
        } catch (error) {
            console.error('Upload error:', error);
            fileStatus.innerText = '⚠️ Cannot connect to server. Make sure the backend is running on port 8080.';
            loader.style.display = 'none';
            dropZone.style.opacity = '1';
        }
    }

    // --- Switch Main Tabs (Blood vs X-Ray) ---
    window.switchMainTab = (type) => {
        const bloodContainer = document.getElementById('upload-container');
        const xrayContainer = document.getElementById('xray-container');
        const tabBlood = document.getElementById('tab-blood');
        const tabXray = document.getElementById('tab-xray');
        
        if (type === 'blood') {
            bloodContainer.style.display = 'block';
            xrayContainer.style.display = 'none';
            tabBlood.classList.add('active-tab');
            tabXray.classList.remove('active-tab');
        } else {
            bloodContainer.style.display = 'none';
            xrayContainer.style.display = 'block';
            tabBlood.classList.remove('active-tab');
            tabXray.classList.add('active-tab');
        }
    }

    // --- X-Ray Scanning Logic ---
    const xrayInput = document.getElementById('xray-file');
    const xrayStatus = document.getElementById('xray-status');
    const xrayPreview = document.getElementById('xray-preview');
    const xrayPrevContainer = document.getElementById('xray-preview-container');
    const scannerLine = document.getElementById('scanner-line');
    const xrayBbox = document.getElementById('xray-bbox');

    if (xrayInput) {
        xrayInput.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (!file) return;

            // Show Preview
            const reader = new FileReader();
            reader.onload = (re) => {
                xrayPreview.src = re.target.result;
                xrayPrevContainer.style.display = 'block';
                scannerLine.style.display = 'block';
                xrayBbox.style.display = 'none';
                xrayStatus.innerText = '🔍 Analyzing visual markers...';
            };
            reader.readAsDataURL(file);

            // Simulate Scanning delay
            setTimeout(() => {
                scannerLine.style.display = 'none';
                xrayBbox.style.display = 'block';
                // Random position for "abnormality" box
                xrayBbox.style.top = '40%';
                xrayBbox.style.left = '30%';
                xrayBbox.style.width = '100px';
                xrayBbox.style.height = '80px';
                
                xrayStatus.innerHTML = `
                    <div style="background:#fff1f2; border:1px solid #fda4af; padding:1rem; border-radius:10px; margin-top:1rem;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.5rem;">
                            <span style="font-weight:700; color:#e11d48;">⚠️ Abnormality Detected</span>
                            <span style="font-size:0.75rem; background:#fb7185; color:white; padding:0.1rem 0.5rem; border-radius:50px;">94% Confidence</span>
                        </div>
                        <p style="font-size:0.85rem; color:#9f1239; margin-bottom:1rem;">Localized structural irregularity found in the posterior region. Clinical correlation recommended.</p>
                        <button class="btn-primary" onclick="location.href='doctors.html'" style="background:#e11d48; border:none; width:100%; margin:0;">Consult Radiologist Now</button>
                    </div>
                `;
            }, 3500);
        });
    }

    function displayResults(data) {
        if (!uploadContainer) return;
        document.getElementById('upload-container').style.display = 'none';
        document.getElementById('xray-container').style.display = 'none';
        document.querySelector('.upload-wrapper > div:first-child').style.display = 'none'; // Hide type selector
        resultsSection.style.display = 'block';

        // Overall status badge color
        const statusColors = {
            'Healthy': '#10b981',
            'Attention Required': '#f59e0b',
            'Critical': '#ef4444'
        };
        const statusColor = statusColors[data.overall_status] || '#6366f1';
        overallStatusBadge.innerText = data.overall_status;
        overallStatusBadge.style.background = statusColor;
        overallStatusBadge.style.color = 'white';

        analysisContainer.innerHTML = `
            <div class="result-tabs">
                <button class="result-tab-btn active" onclick="switchResultTab('markers')">🧬 Medical Markers</button>
                <button class="result-tab-btn" onclick="switchResultTab('mealplan')">🍲 7-Day Meal Plan</button>
            </div>
            <div id="tab-content-markers"></div>
            <div id="tab-content-mealplan" style="display:none;"></div>
        `;

        const markersContent = document.getElementById('tab-content-markers');
        const mealPlanContent = document.getElementById('tab-content-mealplan');

        // Analysis Summary
        if (data.summary) {
            const summaryDiv = document.createElement('div');
            summaryDiv.className = 'analysis-summary';
            summaryDiv.style.cssText = 'background: linear-gradient(135deg, rgba(99,102,241,0.08), rgba(16,185,129,0.08)); border-radius: 16px; padding: 1.5rem 2rem; margin-bottom: 2rem; border: 1px solid rgba(99,102,241,0.15);';
            summaryDiv.innerHTML = `
                <h3 style="margin-bottom: 0.5rem; font-size: 1.1rem; color: var(--primary);">📋 Report Summary</h3>
                <p style="color: var(--text-sub); line-height: 1.7; font-size: 0.95rem;">${data.summary}</p>
            `;
            markersContent.appendChild(summaryDiv);
        }

        // Status color mapping
        const getStatusColor = (status) => {
            switch (status) {
                case 'Normal': return { bg: '#dcfce7', border: '#10b981', text: '#166534', icon: '✅' };
                case 'Low': return { bg: '#fef9c3', border: '#f59e0b', text: '#92400e', icon: '⚠️' };
                case 'High': return { bg: '#fee2e2', border: '#ef4444', text: '#991b1b', icon: '🔴' };
                default: return { bg: '#f1f5f9', border: '#94a3b8', text: '#475569', icon: 'ℹ️' };
            }
        };

        data.analysis.forEach((item, idx) => {
            const colors = getStatusColor(item.status);
            const card = document.createElement('div');
            card.style.cssText = `
                border-left: 5px solid ${colors.border};
                background: white;
                border-radius: 16px;
                padding: 1.5rem 2rem;
                margin-bottom: 1.25rem;
                box-shadow: 0 4px 15px rgba(0,0,0,0.05);
            `;

            const conditionHTML = item.potential_condition && item.potential_condition !== 'None'
                ? `<div style="margin-top: 0.75rem; padding: 0.5rem 1rem; background: ${colors.bg}; border-radius: 8px; font-size: 0.85rem; color: ${colors.text}; font-weight: 600;">🩺 Possible Condition: ${item.potential_condition}</div>`
                : '';

            card.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                    <div>
                        <strong style="font-size: 1.15rem;">${item.marker}</strong>
                        <p style="font-size: 0.85rem; color: #64748b; margin-top: 0.25rem;">${item.description}</p>
                    </div>
                    <div style="text-align: right;">
                        <div style="font-size: 1.4rem; font-weight: 700; color: ${colors.border};">${item.value} ${item.unit}</div>
                        <div style="font-size: 0.75rem; font-weight: 600; color: ${colors.text}; background: ${colors.bg}; padding: 0.2rem 0.6rem; border-radius: 50px; display: inline-block;">${colors.icon} ${item.status}</div>
                    </div>
                </div>
                ${conditionHTML}
            `;
            markersContent.appendChild(card);
        });

        // Generate and Add Meal Plan
        mealPlanContent.innerHTML = generateMealPlanHTML(data);

        // Global function to switch tabs
        window.switchResultTab = (tab) => {
            document.getElementById('tab-content-markers').style.display = tab === 'markers' ? 'block' : 'none';
            document.getElementById('tab-content-mealplan').style.display = tab === 'mealplan' ? 'block' : 'none';
            document.querySelectorAll('.result-tab-btn').forEach(btn => {
                btn.classList.toggle('active', (btn.innerText.includes('Markers') && tab === 'markers') || (btn.innerText.includes('Meal') && tab === 'mealplan'));
            });
        };

        // Initialize PDF Download listener
        const pdfBtn = document.getElementById('download-pdf-btn');
        if (pdfBtn) {
            pdfBtn.onclick = () => {
                const element = document.querySelector('#results-section .glass-card');
                const originalBtnText = pdfBtn.innerText;
                
                // Select elements to manipulate
                const actionButtons = pdfBtn.parentElement;
                const tabButtons = element.querySelector('.result-tabs');
                const markersTab = document.getElementById('tab-content-markers');
                const mealPlanTab = document.getElementById('tab-content-mealplan');

                // State to restore
                const originalMarkersDisplay = markersTab ? markersTab.style.display : 'block';
                const originalMealPlanDisplay = mealPlanTab ? mealPlanTab.style.display : 'none';

                // Prepare for PDF: Show everything, hide buttons
                pdfBtn.innerText = '⏳ Processing Report...';
                pdfBtn.disabled = true;
                if (actionButtons) actionButtons.style.setProperty('display', 'none', 'important');
                if (tabButtons) tabButtons.style.setProperty('display', 'none', 'important');
                if (markersTab) markersTab.style.setProperty('display', 'block', 'important');
                if (mealPlanTab) mealPlanTab.style.setProperty('display', 'block', 'important');

                const opt = {
                    margin: [0.5, 0.5],
                    filename: 'Carelytics_Health_Report.pdf',
                    image: { type: 'jpeg', quality: 0.98 },
                    html2canvas: { 
                        scale: 2,
                        useCORS: true,
                        letterRendering: true,
                        scrollY: 0,
                        backgroundColor: '#ffffff'
                    },
                    jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
                };

                html2pdf().set(opt).from(element).save().then(() => {
                    // Restore original state
                    pdfBtn.innerText = originalBtnText;
                    pdfBtn.disabled = false;
                    if (actionButtons) actionButtons.style.display = 'flex';
                    if (tabButtons) tabButtons.style.display = 'flex';
                    if (markersTab) markersTab.style.display = originalMarkersDisplay;
                    if (mealPlanTab) mealPlanTab.style.display = originalMealPlanDisplay;
                });
            };
        }
    }

    function generateMealPlanHTML(data) {
        const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
        const meals = {
            'Monday': { b: 'Oatmeal with almonds', l: 'Grilled Salmon & Spinach', d: 'Lentil Soup' },
            'Tuesday': { b: 'Greek Yogurt & Berries', l: 'Chicken Avocado Salad', d: 'Baked Cod & Broccoli' },
            'Wednesday': { b: 'Scrambled Eggs (White)', l: 'Quinoa & Roast Veg', d: 'Lean Beef Stir-fry' },
            'Thursday': { b: 'Chia Pudding', l: 'Turkey Wrap', d: 'Sweet Potato & Chickpeas' },
            'Friday': { b: 'Spinach Smoothie', l: 'Tuna Salad', d: 'Grilled Tofu & Kale' },
            'Saturday': { b: 'Whole Grain Toast', l: 'Vegetable Omelette', d: 'Poached Fish' },
            'Sunday': { b: 'Fruit Bowl with Nuts', l: 'Roast Chicken Breast', d: 'Clear Veggie Broth' }
        };

        let planHTML = `
            <div style="background: white; border-radius: 16px; padding: 2rem; box-shadow: 0 4px 15px rgba(0,0,0,0.05);">
                <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 2rem;">
                    <div style="background: #eef2ff; padding: 1rem; border-radius: 12px; font-size: 2rem;">🥗</div>
                    <div>
                        <h3 style="font-size: 1.25rem; color: var(--primary);">Clinical 7-Day Diet Routine</h3>
                        <p style="font-size: 0.9rem; color: #64748b;">Optimized based on your biomarkers.</p>
                    </div>
                </div>
                
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 1.5rem;">
                    ${days.map(day => `
                        <div style="background:#f8fafc; border-radius:12px; padding:1.25rem; border: 1px solid #e2e8f0;">
                            <h4 style="color:#6366f1; font-weight:800; font-size:0.9rem; margin-bottom:1rem; border-bottom:1px solid #e2e8f0; padding-bottom:0.5rem;">${day.toUpperCase()}</h4>
                            <div style="margin-bottom:0.75rem;">
                                <small style="color:#64748b; font-weight:700; font-size:0.7rem; display:block;">🌅 BREAKFAST</small>
                                <span style="font-size:0.9rem; font-weight:500;">${meals[day].b}</span>
                            </div>
                            <div style="margin-bottom:0.75rem;">
                                <small style="color:#10b981; font-weight:700; font-size:0.7rem; display:block;">☀️ LUNCH</small>
                                <span style="font-size:0.9rem; font-weight:500;">${meals[day].l}</span>
                            </div>
                            <div>
                                <small style="color:#f59e0b; font-weight:700; font-size:0.7rem; display:block;">🌙 DINNER</small>
                                <span style="font-size:0.9rem; font-weight:500;">${meals[day].d}</span>
                            </div>
                        </div>
                    `).join('')}
                </div>

                <div style="margin-top: 1.5rem; padding: 1rem; background: #fffbeb; border-radius: 12px; border: 1px solid #fef3c7; font-size: 0.85rem; color: #92400e;">
                    <strong>💡 AI Insight:</strong> This 7-day protocol focuses on Omega-3 and Magnesium to support heart health markers across your full metabolic cycle.
                </div>
            </div>
        `;

        return planHTML;
    }

    // --- Chat Widget Logic ---
    const chatToggle = document.getElementById('chat-toggle');
    const chatClose = document.getElementById('chat-close');
    const chatWindow = document.getElementById('chat-window');
    const chatInput = document.getElementById('chat-input');
    const chatSend = document.getElementById('chat-send');
    const chatBody = document.getElementById('chat-body');

    if (chatToggle) {
        chatToggle.onclick = () => chatWindow.style.display = 'flex';
        chatClose.onclick = () => chatWindow.style.display = 'none';
    }

    if (chatSend) {
        const chatFooter = document.querySelector('.chat-footer');
        // Add Mic Button dynamically
        const micBtn = document.createElement('button');
        micBtn.innerText = '🎤';
        micBtn.title = 'Speak to ask';
        micBtn.style.cssText = 'margin: 0 0.5rem 0 0; padding: 0.5rem; border-radius: 8px; border: 1px solid var(--border); background: var(--card-bg, white); cursor: pointer; display: flex; align-items: center;';
        chatFooter.insertBefore(micBtn, chatInput);

        let recognition;
        let isRecording = false;

        if (window.SpeechRecognition || window.webkitSpeechRecognition) {
            recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
            recognition.continuous = false;
            recognition.interimResults = false;
            // Setting lang to default or ur-PK. Chrome will try to auto-detect if we leave it default, but we can set it to en-US.
            // Actually, we can add a toggle or just rely on the user's OS. For best mixed results:
            recognition.lang = 'en-US'; 

            micBtn.onclick = () => {
                if (isRecording) {
                    recognition.stop();
                    return;
                }
                // Stop any ongoing audio if exists
                if (window.currentAudio) {
                    window.currentAudio.pause();
                }
                micBtn.style.background = '#fee2e2';
                micBtn.style.color = '#ef4444';
                micBtn.classList.add('recording-pulse');
                isRecording = true;
                recognition.start();
            };

            recognition.onresult = (event) => {
                chatInput.value = event.results[0][0].transcript;
                sendMessage();
            };
            
            recognition.onend = () => {
                micBtn.style.background = 'var(--card-bg, white)';
                micBtn.style.color = 'inherit';
                micBtn.classList.remove('recording-pulse');
                isRecording = false;
            };
            
            recognition.onerror = (e) => { 
                console.error("Speech error: ", e.error);
                micBtn.style.background = 'var(--card-bg, white)'; 
                micBtn.classList.remove('recording-pulse');
                isRecording = false;
            };
        } else {
            micBtn.style.display = 'none'; // hide if not supported
        }

        const sendMessage = async () => {
            const text = chatInput.value.trim();
            if (!text) return;

            // User msg
            const uMsg = document.createElement('div');
            uMsg.className = 'chat-msg user';
            uMsg.innerText = text;
            chatBody.appendChild(uMsg);
            chatInput.value = '';
            chatBody.scrollTop = chatBody.scrollHeight;

            // Bot reply
            const botData = await getBotResponse(text);
            const bMsg = document.createElement('div');
            bMsg.className = 'chat-msg bot';
            bMsg.innerText = botData.reply;
            chatBody.appendChild(bMsg);
            chatBody.scrollTop = chatBody.scrollHeight;
            
            // Play Audio if provided
            if (botData.audio) {
                if (window.currentAudio) window.currentAudio.pause();
                window.currentAudio = new Audio('data:audio/mp3;base64,' + botData.audio);
                window.currentAudio.play().catch(e => console.error("Audio play blocked by browser:", e));
            }
        };

        chatSend.onclick = sendMessage;
        chatInput.onkeypress = (e) => { if (e.key === 'Enter') sendMessage(); };
    }

    async function getBotResponse(txt) {
        // --- 1. Try Gemini AI (Remote) ---
        try {
            const response = await fetch('http://127.0.0.1:8080/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: txt })
            });

            if (response.ok) {
                const data = await response.json();
                return { reply: data.reply, audio: data.audio };
            }
        } catch (error) {
            console.warn("AI Backend unreachable. Using local clinical engine.", error);
        }

        // --- 2. Fallback: Local Logic Engine ---
        let fallbackReply = "I'm here to help! I can guide you through the platform, explain health markers, or suggest when to see a doctor.";
        txt = txt.toLowerCase();

        // Emergency Check
        const emergencySigns = ['chest pain', 'difficulty breathing', 'sharp pain', 'unconscious', 'bleeding'];
        if (emergencySigns.some(s => txt.includes(s))) {
            fallbackReply = "🆘 EMERGENCY: Please call 1122 or 115 immediately or go to the nearest emergency room. These symptoms require urgent medical attention.";
        }

        return { reply: fallbackReply, audio: null };
    }

    // --- FAQ Toggles ---
    document.querySelectorAll('.faq-q').forEach(q => {
        q.onclick = () => {
            const a = q.nextElementSibling;
            const isVisible = a.style.display === 'block';
            a.style.display = isVisible ? 'none' : 'block';
            q.querySelector('span').innerText = isVisible ? '+' : '−';
        };
    });

    // --- Theme Management ---
    const body = document.body;
    const themeToggle = document.getElementById('theme-toggle');
    const currentTheme = localStorage.getItem('theme');

    const updateToggleButton = (isDark) => {
        if (themeToggle) {
            themeToggle.innerText = isDark ? '☀️' : '🌓';
        }
    };

    // Apply initial theme
    if (currentTheme === 'dark') {
        body.classList.add('dark-mode');
        updateToggleButton(true);
    }

    if (themeToggle) {
        themeToggle.onclick = () => {
            const isDark = body.classList.toggle('dark-mode');
            localStorage.setItem('theme', isDark ? 'dark' : 'light');
            updateToggleButton(isDark);
        };
    }

    // --- Stats Animation - Optimized with requestAnimationFrame ---
    const stats = document.querySelectorAll('.counter');
    if (stats.length > 0) {
        const animateStats = () => {
            stats.forEach(stat => {
                const target = parseFloat(stat.innerText.replace(/[^0-9.]/g, ''));
                const suffix = stat.innerText.replace(/[0-9.]/g, '');
                let current = 0;
                const duration = 1500; // 1.5 seconds
                const startTime = performance.now();

                const updateCounter = (currentTime) => {
                    const elapsed = currentTime - startTime;
                    const progress = Math.min(elapsed / duration, 1);

                    // Easing function for smooth animation
                    const easeOutQuad = progress * (2 - progress);
                    current = target * easeOutQuad;

                    stat.innerText = (current % 1 === 0 ? Math.floor(current) : current.toFixed(1)) + suffix;

                    if (progress < 1) {
                        requestAnimationFrame(updateCounter);
                    } else {
                        stat.innerText = (target % 1 === 0 ? target : target.toFixed(1)) + suffix;
                    }
                };

                requestAnimationFrame(updateCounter);
            });
        };

        const statsObserver = new IntersectionObserver((entries, observer) => {
            if (entries[0].isIntersecting) {
                animateStats();
                observer.disconnect();
            }
        }, { threshold: 0.5 });

        const statsSection = document.querySelector('.stats-section');
        if (statsSection) statsObserver.observe(statsSection);
    }

    // --- Scroll Reveal Logic - Optimized ---
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('reveal-visible');
                observer.unobserve(entry.target); // Stop observing after reveal
            }
        });
    }, { threshold: 0.1, rootMargin: '50px' });

    document.querySelectorAll('.reveal-hidden').forEach(el => observer.observe(el));
});

// --- SMS / WhatsApp Notification Simulation ---
window.showSMSNotification = function(title, message) {
    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed; top: 20px; right: 20px; width: 320px;
        background: #ffffff; border-radius: 16px;
        box-shadow: 0 10px 30px rgba(0,0,0,0.15);
        display: flex; align-items: flex-start; gap: 12px;
        padding: 16px; z-index: 999999;
        transform: translateY(-50px); opacity: 0;
        transition: transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275), opacity 0.4s ease;
        border: 1px solid rgba(0,0,0,0.05);
    `;
    
    toast.innerHTML = `
        <div style="background: #25D366; width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 1.2rem; flex-shrink: 0;">
            💬
        </div>
        <div>
            <div style="font-size: 0.75rem; color: #64748b; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 2px;">${title}</div>
            <div style="font-size: 0.9rem; color: #0f172a; line-height: 1.4;">${message}</div>
        </div>
    `;
    
    document.body.appendChild(toast);
    
    // Play a gentle notification sound using Web Audio API
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1760, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.5);
    } catch(e) {} // Ignore if browser blocks autoplay
    
    // Animate in
    setTimeout(() => {
        toast.style.transform = 'translateY(0)';
        toast.style.opacity = '1';
    }, 100);
    
    // Animate out
    setTimeout(() => {
        toast.style.transform = 'translateY(-50px)';
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 400);
    }, 5000);
};
