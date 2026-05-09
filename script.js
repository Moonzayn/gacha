        // ═══════════════════════════════════════════
        //  🔥 PHP API - Database using JSON file
        //  Data disimpan di gacha_data.json via api.php
        // ═══════════════════════════════════════════

        const WA = 'https://chat.whatsapp.com/YOUR_LINK';
        const AD_URL = 'https://quge5.com/88/tag.min.js';
        const AD_EVERY = 1;
        const KEYS = ['tryagain', 'celestial', 'divine', 'infinity'];
        const COLORS = { tryagain: '#94A3B8', celestial: '#38BDF8', divine: '#A855F7', infinity: '#FACC15' };
        const RDATA = {
            tryagain: { name: 'TRY AGAIN', icon: '🔄', title: '🔄 KEEP EXPLORING!', desc: 'No secret yet — persistence pays off!', tip: '💡 Best players never give up!', cls: 'tryagain', isRew: false },
            celestial: { name: 'CELESTIAL', icon: '✨', title: '✨ CELESTIAL UNLOCKED!', desc: 'Hide behind tall structures to avoid the wave!', tip: '💡 Buildings near spawn = best shelter!', cls: 'celestial', isRew: true },
            divine: { name: 'DIVINE', icon: '🔥', title: '🔥 DIVINE UNLOCKED!', desc: 'Sprint-jump zigzag + wall-climb for max height!', tip: '🏆 Top 15% know this!', cls: 'divine', isRew: true },
            infinity: { name: 'INFINITY', icon: '🌟', title: '🌟 LEGENDARY INFINITY!!', desc: 'Wave momentum boost glitch — launch to HIGHEST point!', tip: '👑 Only 0.1% discover this!', cls: 'infinity', isRew: true }
        };
        const RORD = { tryagain: 0, celestial: 1, divine: 2, infinity: 3 };

        // STATE
        let PIN = '0000', chances = { tryagain: 60, celestial: 25, divine: 14.9, infinity: 0.1 };
        let mySpins = 0, myBest = null, myColl = { tryagain: 0, celestial: 0, divine: 0, infinity: 0 };
        let spinning = false, adminUnlocked = false, sndOn = true, adCount = 0, lastRefId = '', lastRarity = '';
        let gLimit = 10, gClaims = [];

        // ═══ PHP API INIT ═══
        let useAPI = false;
        let syncInterval = null;
        let syncing = false; // Prevent sync during write operations

        function initAPI() {
            console.log('Connecting to API...');
            // Force clear cache with timestamp
            fetch('api.php?_=' + Date.now()).then(res => {
                console.log('API Response status:', res.status);
                return res.json();
            }).then(data => {
                console.log('API Data received:', data);
                // Even if UI has error, still use API data
                if (data && (data.limit || data.chances || data.pin)) {
                    try {
                        useAPI = true;
                        // Force use server data - overwrite local
                        gLimit = data.limit || 10;
                        if (data.chances) chances = data.chances;
                        if (data.pin) PIN = data.pin;
                        gClaims = data.claims || [];
                        gClaims.sort((a, b) => b.ts - a.ts);
                        // Save to localStorage as backup
                        saveLocal();
                        setConnStatus('online');
                        updateGlobalUI();
                        console.log('API Connected! Limit:', gLimit);
                        // Force immediate sync after 500ms
                        setTimeout(syncAPI, 500);
                        // Auto sync every 3 seconds
                        syncInterval = setInterval(syncAPI, 3000);
                    } catch (uiErr) {
                        console.warn('UI init error:', uiErr);
                        // Still use API data even if UI fails
                        useAPI = true;
                        gLimit = data.limit || 10;
                        if (data.chances) chances = data.chances;
                        if (data.pin) PIN = data.pin;
                        gClaims = data.claims || [];
                        saveLocal();
                        // Try again to set status
                        setTimeout(() => setConnStatus('online'), 100);
                    }
                } else {
                    console.warn('API returned invalid data, using LOCAL');
                    setConnStatus('local');
                    loadLocal();
                }
            }).catch(e => {
                console.error('API Error:', e.message, '— using LOCAL mode');
                setConnStatus('local');
                loadLocal();
            });
        }

        async function fetchAPI(action, data = {}) {
            try {
                if (action === 'GET') {
                    const res = await fetch('api.php');
                    return await res.json();
                }
                const body = JSON.stringify({ action, ...data });
                const res = await fetch('api.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body
                });
                return await res.json();
            } catch (e) {
                console.error('API Error:', e);
                throw e;
            }
        }

        async function syncAPI() {
            if (!useAPI || syncing) return;
            try {
                const res = await fetch('api.php');
                const data = await res.json();
                if (data && !data.error) {
                    gLimit = data.limit || 10;
                    if (data.chances) chances = data.chances;
                    if (data.pin) PIN = data.pin;
                    gClaims = data.claims || [];
                    gClaims.sort((a, b) => b.ts - a.ts);
                    updateGlobalUI();
                }
            } catch (e) { }
        }

        function setConnStatus(mode) {
            try {
                const el = document.getElementById('connSt');
                const tx = document.getElementById('connTxt');
                const gm = document.getElementById('glimMode');
                if (!el || !tx || !gm) return; // Elements not ready yet
                if (mode === 'online') {
                    el.className = 'conn-status conn-on'; tx.textContent = '🟢 Connected (PHP API)';
                    gm.className = 'glim-mode mode-online'; gm.textContent = 'LIVE';
                } else if (mode === 'local') {
                    el.className = 'conn-status conn-local'; tx.textContent = '🟡 Local Mode';
                    gm.className = 'glim-mode mode-offline'; gm.textContent = 'LOCAL';
                } else {
                    el.className = 'conn-status conn-off'; tx.textContent = '🔴 Disconnected';
                    gm.className = 'glim-mode mode-offline'; gm.textContent = 'OFFLINE';
                }
            } catch (e) {
                console.warn('setConnStatus error:', e);
            }
        }

        // ═══ LOCAL STORAGE FALLBACK ═══
        const LSK = 'tg_global';
        function saveLocal() {
            localStorage.setItem(LSK, JSON.stringify({ limit: gLimit, claims: gClaims, chances, pin: PIN }));
        }
        function loadLocal() {
            try {
                const d = JSON.parse(localStorage.getItem(LSK) || '{}');
                gLimit = d.limit || 10;
                gClaims = d.claims || [];
                if (d.chances) chances = d.chances;
                if (d.pin) PIN = d.pin;
            } catch (e) { }
            updateGlobalUI();
        }
        function loadMyStats() {
            try { const d = JSON.parse(localStorage.getItem('tg_my') || '{}'); mySpins = d.s || 0; myBest = d.b || null; myColl = d.c || { tryagain: 0, celestial: 0, divine: 0, infinity: 0 } } catch (e) { }
        }
        function saveMyStats() {
            localStorage.setItem('tg_my', JSON.stringify({ s: mySpins, b: myBest, c: myColl }));
        }

        // ═══ DATABASE WRITE ═══
        async function dbAddClaim(rarity, refId, username) {
            const claim = { refId, rarity, ts: Date.now(), username: username || 'Anonymous' };
            if (useAPI) {
                syncing = true;
                try {
                    const result = await fetchAPI('addClaim', claim);
                    if (result.success) {
                        gClaims = result.data.claims || [];
                        gClaims.sort((a, b) => b.ts - a.ts);
                        updateGlobalUI();
                    }
                } catch (e) {
                    gClaims.unshift(claim);
                    updateGlobalUI();
                }
                syncing = false;
            } else {
                gClaims.unshift(claim);
                saveLocal();
                updateGlobalUI();
            }
        }

        async function dbResetLimit(newLimit) {
            if (useAPI) {
                syncing = true; // Prevent sync from overwriting
                try {
                    const result = await fetchAPI('reset', { limit: newLimit });
                    if (result.success) {
                        gLimit = result.data.limit;
                        gClaims = [];
                        updateGlobalUI();
                    }
                } catch (e) {
                    gLimit = newLimit;
                    gClaims = [];
                    saveLocal();
                    updateGlobalUI();
                }
                syncing = false; // Re-enable sync
            } else {
                gLimit = newLimit;
                gClaims = [];
                saveLocal();
                updateGlobalUI();
            }
        }

        async function dbSaveChances() {
            if (useAPI) {
                syncing = true;
                try {
                    await fetchAPI('updateChances', { chances });
                } catch (e) { saveLocal() }
                syncing = false;
            } else { saveLocal() }
        }

        async function dbSavePin() {
            console.log('Saving PIN:', PIN, 'useAPI:', useAPI);
            if (useAPI) {
                syncing = true;
                try {
                    const result = await fetchAPI('updatePin', { pin: PIN });
                    console.log('PIN save result:', result);
                } catch (e) {
                    console.error('PIN save error:', e);
                    saveLocal();
                }
                syncing = false;
            } else { saveLocal() }
        }

        // ═══ REF ID ═══
        function genRefId() {
            const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
            let id = 'TSU-';
            for (let i = 0; i < 4; i++)id += c[~~(Math.random() * c.length)];
            id += '-';
            for (let i = 0; i < 4; i++)id += c[~~(Math.random() * c.length)];
            return id;
        }
        function copyRef() {
            if (!lastRefId) return;
            navigator.clipboard.writeText(lastRefId).then(() => {
                document.querySelector('.r-ref-copy').textContent = '✅ Copied!';
                setTimeout(() => document.querySelector('.r-ref-copy').textContent = 'tap to copy', 2000);
            }).catch(() => { });
        }

        // ═══ AUDIO ═══
        const AC = window.AudioContext || window.webkitAudioContext; let ax;
        function iA() { if (!ax) ax = new AC() }
        function tn(f, d, ty = 'sine', v = .1, dl = 0) { if (!sndOn || !ax) return; const t = ax.currentTime + dl, o = ax.createOscillator(), g = ax.createGain(); o.type = ty; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(ax.destination); o.start(t); o.stop(t + d) }
        function sndBuild(p) { if (!sndOn) return; for (let i = 0; i < 3; i++)tn(80 + p * 120 + i * 30, .2, 'sine', .04 + p * .02, i * .07); for (let i = 0; i < 3 + p * 2; i++)tn(200 + p * 100 + i * 50, .06, 'square', .03, i * (.15 - .03 * p)) }
        function sndReveal(r) { if (!sndOn || !ax) return; tn(60, .4, 'sine', .15); tn(80, .3, 'triangle', .1, .02); setTimeout(() => { switch (r) { case 'tryagain': tn(330, .3, 'sine', .08); tn(294, .4, 'sine', .06, .12); break; case 'celestial': [523, 659, 784, 1047].forEach((f, i) => tn(f, .3, 'sine', .1, i * .08)); break; case 'divine': [440, 554, 659, 880].forEach((f, i) => tn(f, .35, 'sine', .12, i * .08));[220, 277, 330].forEach((f, i) => tn(f, .5, 'triangle', .06, i * .08)); break; case 'infinity': [523, 659, 784, 1047].forEach((f, i) => tn(f, .5, 'sine', .15, i * .1));[262, 330, 392, 523].forEach((f, i) => tn(f, .6, 'triangle', .08, i * .1)); setTimeout(() => [262, 330, 392, 523, 659].forEach(f => tn(f, 1.5, 'sine', .06)), 500); break } }, 100) }

        // ═══ SPIN SOUND EFFECTS ═══
        let lastSpinSound = 0;
        function sndSpin(progress, result) {
            if (!sndOn || !ax) return;
            const now = performance.now();
            // Play whoosh at start
            if (progress < 0.05 && now - lastSpinSound > 100) {
                tn(80, .3, 'sine', .1);
                tn(120, .25, 'sine', .08, .05);
                tn(60, .4, 'triangle', .06, .1);
                lastSpinSound = now;
            }
            // Energy hum pulses during spin
            if (progress > 0.1 && progress < 0.8 && now - lastSpinSound > 300) {
                const freq = 100 + progress * 300;
                tn(freq, .15, 'sine', .04);
                tn(freq * 1.5, .1, 'triangle', .02, .02);
                lastSpinSound = now;
            }
            // Rising energy when beams appear
            if (progress > 0.5 && progress < 0.7 && now - lastSpinSound > 200) {
                const freq = 200 + (progress - 0.5) * 600;
                tn(freq, .2, 'sine', .06);
                tn(freq * 1.25, .15, 'sine', .04, .03);
                lastSpinSound = now;
            }
            // Final build up
            if (progress > 0.8 && progress < 0.95 && now - lastSpinSound > 150) {
                const freq = 300 + (progress - 0.8) * 800;
                tn(freq, .15, 'sine', .08);
                tn(freq * 1.5, .12, 'triangle', .05, .02);
                lastSpinSound = now;
            }
        }

        // ═══ AD ═══
        function triggerAd() {
            // quge5 script already handles popunder on any click
            // No need for window.open() - it handles itself
            if (mySpins === 0) return;
            adCount++;
            if (adCount % AD_EVERY !== 0) return;
            // Script quge5.com will trigger popunder automatically on user click
        }

        // ═══ PIN ═══
        let pCB; const pinOv = document.getElementById('pinOv'), pinInp = document.getElementById('pinInp'), pinEr = document.getElementById('pinEr');
        function sPin(cb) { pCB = cb; pinInp.value = ''; pinEr.textContent = ''; pinInp.classList.remove('err'); pinOv.classList.add('show'); setTimeout(() => pinInp.focus(), 100) }
        function hPin() { pinOv.classList.remove('show'); pCB = null }
        document.getElementById('pinOk').onclick = () => { if (pinInp.value === PIN) { adminUnlocked = true; document.getElementById('setBtn').classList.add('on'); hPin(); if (pCB) pCB() } else { pinEr.textContent = '❌ Wrong'; pinInp.classList.add('err'); setTimeout(() => pinInp.classList.remove('err'), 400); pinInp.value = ''; pinInp.focus() } };
        document.getElementById('pinNo').onclick = hPin;
        pinInp.onkeydown = e => { if (e.key === 'Enter') document.getElementById('pinOk').click(); if (e.key === 'Escape') hPin() };

        // ═══ ADMIN ═══
        const admPan = document.getElementById('admPan'), admOv = document.getElementById('admOv');
        function oAdm() { admPan.classList.add('show'); admOv.classList.add('show'); document.getElementById('aLim').value = gLimit }
        function cAdm() { admPan.classList.remove('show'); admOv.classList.remove('show') }
        document.getElementById('setBtn').onclick = () => { if (admPan.classList.contains('show')) cAdm(); else if (adminUnlocked) oAdm(); else sPin(oAdm) };
        admOv.onclick = cAdm; document.getElementById('admCl').onclick = cAdm;
        document.getElementById('btnReset').onclick = () => {
            const n = parseInt(document.getElementById('aLim').value) || 10;
            if (confirm('Reset to ' + n + ' and CLEAR all claims?')) { dbResetLimit(n) }
        };
        document.getElementById('sndBtn').onclick = () => { sndOn = !sndOn; document.getElementById('sndBtn').textContent = sndOn ? '🔊' : '🔇' };

        // ═══ CHANCES ═══
        const cM = { tryagain: { s: 's0', i: 'i0', d: 'd0', l: 'lc0' }, celestial: { s: 's1', i: 'i1', d: 'd1', l: 'lc1' }, divine: { s: 's2', i: 'i2', d: 'd2', l: 'lc2' }, infinity: { s: 's3', i: 'i3', d: 'd3', l: 'lc3' } };
        const cC = { tryagain: '148,163,184', celestial: '56,189,248', divine: '168,85,247', infinity: '250,204,21' };
        KEYS.forEach(k => { const m = cM[k], sl = document.getElementById(m.s), inp = document.getElementById(m.i); sl.oninput = () => { chances[k] = parseFloat(sl.value); inp.value = chances[k]; uCh(); dbSaveChances() }; inp.oninput = () => { let v = parseFloat(inp.value); if (isNaN(v)) v = 0; chances[k] = Math.max(0, Math.min(100, v)); sl.value = chances[k]; uCh(); dbSaveChances() }; inp.onblur = () => { inp.value = chances[k] } });
        function uCh() { const t = KEYS.reduce((a, k) => a + chances[k], 0); KEYS.forEach(k => { const m = cM[k], v = chances[k]; document.getElementById(m.d).textContent = v + '%'; document.getElementById(m.l).textContent = v + '%'; document.getElementById(m.s).value = v; document.getElementById(m.i).value = v; const c = cC[k]; document.getElementById(m.s).style.background = `linear-gradient(90deg,rgba(${c},.7) ${v}%,rgba(${c},.12) ${v}%)` }); const ind = document.getElementById('tInd'); document.getElementById('tVal').textContent = t.toFixed(1) + '%'; if (Math.abs(t - 100) < .05) { ind.className = 'ti ok'; document.getElementById('tHint').textContent = '✅ OK' } else { ind.className = 'ti bad'; document.getElementById('tHint').textContent = (t > 100 ? '⚠️ Over ' : '⚠️ Under ') + Math.abs(t - 100).toFixed(1) + '%' } }
        function aBal() { const t = KEYS.reduce((a, k) => a + chances[k], 0); if (!t) { aPre(60, 25, 14.9, .1); return } if (Math.abs(t - 100) < .05) return; const f = 100 / t; KEYS.forEach(k => chances[k] = Math.round(chances[k] * f * 100) / 100); const nt = KEYS.reduce((a, k) => a + chances[k], 0); chances.tryagain = Math.round((chances.tryagain + (100 - nt)) * 100) / 100; uCh(); dbSaveChances() }
        function aPre(a, b, c, d) { chances.tryagain = a; chances.celestial = b; chances.divine = c; chances.infinity = d; uCh(); dbSaveChances() }
        async function cPin() {
            const v = document.getElementById('nPin').value.trim();
            if (!v) return alert('Empty!');
            PIN = v;
            document.getElementById('nPin').value = '';
            await dbSavePin();
            alert('✅ Changed!');
        }

        // ═══ LIMIT ═══
        function isLim() { return gClaims.length >= gLimit }
        function roll() { const t = KEYS.reduce((a, k) => a + chances[k], 0); if (t <= 0) return 'tryagain'; const r = Math.random() * t; if (r < chances.infinity) return 'infinity'; if (r < chances.infinity + chances.divine) return 'divine'; if (r < chances.infinity + chances.divine + chances.celestial) return 'celestial'; return 'tryagain' }

        // ═══ PARTICLES & CONFETTI ═══
        function mkPt() { const c = document.getElementById('ptcls'), cl = ['var(--cyan)', 'var(--purple)', 'var(--gold)']; for (let i = 0; i < 20; i++) { const p = document.createElement('div'); p.className = 'pt'; p.style.left = Math.random() * 100 + '%'; p.style.animationDuration = (6 + Math.random() * 8) + 's'; p.style.animationDelay = Math.random() * 10 + 's'; const s = (2 + Math.random() * 4) + 'px'; p.style.width = s; p.style.height = s; p.style.background = cl[~~(Math.random() * 3)]; c.appendChild(p) } }
        function confetti(cols, count = 150) { const cv = document.getElementById('confettiCanvas'), ctx = cv.getContext('2d'); cv.width = innerWidth; cv.height = innerHeight; const p = []; for (let i = 0; i < count; i++)p.push({ x: cv.width / 2 + (Math.random() - .5) * 300, y: cv.height / 2, w: 4 + Math.random() * 12, h: 3 + Math.random() * 8, c: cols[~~(Math.random() * cols.length)], vx: (Math.random() - .5) * 16, vy: -Math.random() * 18 - 6, r: Math.random() * 360, rs: (Math.random() - .5) * 15, o: 1, g: .12 + Math.random() * .06 }); let f = 0; function a() { ctx.clearRect(0, 0, cv.width, cv.height); f++; p.forEach(q => { q.x += q.vx; q.y += q.vy; q.vy += q.g; q.r += q.rs; q.vx *= .99; if (f > 160) q.o = Math.max(0, q.o - .02); ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.r * Math.PI / 180); ctx.globalAlpha = q.o; ctx.fillStyle = q.c; ctx.fillRect(-q.w / 2, -q.h / 2, q.w, q.h); ctx.restore() }); if (f < 220) requestAnimationFrame(a); else ctx.clearRect(0, 0, cv.width, cv.height) } a() }

        // ═══ GACHA ANIMATION - COSMIC PORTAL STYLE ═══
        const slp = ms => new Promise(r => setTimeout(r, ms));

        // Energy colors for each rarity
        const ENERGY_COLORS = {
            tryagain: ['#64748b', '#94a3b8'],
            celestial: ['#0ea5e9', '#38bdf8', '#7dd3fc'],
            divine: ['#9333ea', '#a855f7', '#c084fc'],
            infinity: ['#eab308', '#facc15', '#fde047', '#fff']
        };

        async function runGacha(result) {
            const ov = document.getElementById('gachaOv');
            const bg = document.getElementById('gachaBg');
            const canvas = document.getElementById('gachaCanvas');
            const ctx = canvas.getContext('2d');
            const txt = document.getElementById('gachaTxt');

            canvas.width = innerWidth;
            canvas.height = innerHeight;
            const cx = canvas.width / 2;
            const cy = canvas.height / 2;

            ov.classList.add('active');
            await slp(50);
            bg.classList.add('show');

            const resultColor = COLORS[result];
            const colors = ENERGY_COLORS[result];
            const resultRD = RDATA[result];

            // Animation state
            const startTime = performance.now();
            const spinDuration = 3500;
            const ringCount = 8;
            const particles = [];

            // Create portal particles
            for (let i = 0; i < 100; i++) {
                const angle = Math.random() * Math.PI * 2;
                const radius = 50 + Math.random() * 200;
                particles.push({
                    angle: angle,
                    radius: radius,
                    speed: 0.5 + Math.random() * 1.5,
                    size: 2 + Math.random() * 4,
                    color: colors[Math.floor(Math.random() * colors.length)],
                    z: Math.random(),
                    orbitSpeed: (Math.random() - 0.5) * 0.02
                });
            }

            // Spiral arm particles
            const spiralArms = [];
            for (let arm = 0; arm < 4; arm++) {
                for (let i = 0; i < 25; i++) {
                    spiralArms.push({
                        arm: arm,
                        index: i,
                        angle: (arm * Math.PI / 2) + (i * 0.15),
                        radius: 30 + i * 7,
                        size: 4 + Math.random() * 4,
                        speed: 0.03
                    });
                }
            }

            function drawCosmicPortal(progress, time) {
                ctx.clearRect(0, 0, canvas.width, canvas.height);

                // Background cosmic gradient
                const bgGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(canvas.width, canvas.height));
                bgGrad.addColorStop(0, resultColor + '20');
                bgGrad.addColorStop(0.5, resultColor + '08');
                bgGrad.addColorStop(1, 'transparent');
                ctx.fillStyle = bgGrad;
                ctx.fillRect(0, 0, canvas.width, canvas.height);

                // Draw spiral galaxy arms
                const rotationSpeed = progress * Math.PI * 6;
                spiralArms.forEach(p => {
                    const angle = p.angle + rotationSpeed + time * p.speed;
                    const radiusScale = 1 + progress * 0.5;
                    const x = cx + Math.cos(angle) * p.radius * radiusScale;
                    const y = cy + Math.sin(angle) * p.radius * radiusScale;
                    const alpha = Math.min(1, (1 - p.index / 25) * 0.8) * progress;

                    ctx.beginPath();
                    ctx.arc(x, y, p.size * progress, 0, Math.PI * 2);
                    ctx.fillStyle = colors[p.arm % colors.length] + Math.floor(alpha * 255).toString(16).padStart(2, '0');
                    ctx.fill();
                });

                // Draw energy rings
                for (let i = 0; i < ringCount; i++) {
                    const ringProgress = Math.max(0, Math.min(1, (progress * 3 - i / ringCount)));
                    const ringRadius = 40 + i * 25 + Math.sin(time * 2 + i) * 10;
                    const ringAlpha = ringProgress * (0.6 - i * 0.05);
                    const rotation = time * (i % 2 === 0 ? 1 : -1) * (0.5 + i * 0.1);

                    ctx.save();
                    ctx.translate(cx, cy);
                    ctx.rotate(rotation);

                    // Draw ring segments
                    const segments = 6 + i * 2;
                    for (let s = 0; s < segments; s++) {
                        const startAngle = (s / segments) * Math.PI * 2;
                        const endAngle = ((s + 0.7) / segments) * Math.PI * 2;

                        ctx.beginPath();
                        ctx.arc(0, 0, ringRadius, startAngle, endAngle);
                        ctx.strokeStyle = colors[s % colors.length] + Math.floor(ringAlpha * 255).toString(16).padStart(2, '0');
                        ctx.lineWidth = 3 + i * 0.5;
                        ctx.lineCap = 'round';
                        ctx.stroke();
                    }

                    ctx.restore();
                }

                // Draw portal center with pulsing glow
                const pulseSize = 30 + Math.sin(time * 8) * 10 * progress;
                const centerGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, pulseSize + 50);
                centerGlow.addColorStop(0, colors[colors.length - 1] + 'cc');
                centerGlow.addColorStop(0.3, colors[0] + '66');
                centerGlow.addColorStop(1, 'transparent');
                ctx.fillStyle = centerGlow;
                ctx.beginPath();
                ctx.arc(cx, cy, pulseSize + 50, 0, Math.PI * 2);
                ctx.fill();

                // Core
                const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, pulseSize);
                coreGrad.addColorStop(0, '#ffffff');
                coreGrad.addColorStop(0.3, colors[colors.length - 1]);
                coreGrad.addColorStop(1, colors[0] + '00');
                ctx.fillStyle = coreGrad;
                ctx.beginPath();
                ctx.arc(cx, cy, pulseSize, 0, Math.PI * 2);
                ctx.fill();

                // Orbiting particles
                particles.forEach((p, idx) => {
                    const orbitProgress = (p.z + progress) % 1;
                    const currentRadius = p.radius * (1 + progress * 2);
                    const angle = p.angle + time * p.speed * (p.z > 0.5 ? 1 : -1) + orbitProgress * Math.PI * 4;

                    const x = cx + Math.cos(angle) * currentRadius;
                    const y = cy + Math.sin(angle) * currentRadius;

                    const alpha = Math.sin(orbitProgress * Math.PI) * progress * 0.8;
                    const size = p.size * (0.5 + Math.sin(orbitProgress * Math.PI) * 0.5);

                    ctx.beginPath();
                    ctx.arc(x, y, size, 0, Math.PI * 2);
                    ctx.fillStyle = p.color + Math.floor(alpha * 255).toString(16).padStart(2, '0');
                    ctx.fill();
                });

                // Energy beams shooting outward
                if (progress > 0.5) {
                    const beamProgress = (progress - 0.5) * 2;
                    const beamCount = 8;
                    for (let i = 0; i < beamCount; i++) {
                        const angle = (i / beamCount) * Math.PI * 2 + time * 0.5;
                        const beamLength = 100 + beamProgress * 200;

                        ctx.beginPath();
                        ctx.moveTo(cx, cy);
                        ctx.lineTo(
                            cx + Math.cos(angle) * beamLength,
                            cy + Math.sin(angle) * beamLength
                        );

                        const gradient = ctx.createLinearGradient(cx, cy, cx + Math.cos(angle) * beamLength, cy + Math.sin(angle) * beamLength);
                        gradient.addColorStop(0, colors[i % colors.length] + 'aa');
                        gradient.addColorStop(1, 'transparent');

                        ctx.strokeStyle = gradient;
                        ctx.lineWidth = 2 + beamProgress * 2;
                        ctx.lineCap = 'round';
                        ctx.stroke();
                    }
                }

                // Show result icon in center at end
                if (progress > 0.8) {
                    const iconProgress = (progress - 0.8) * 5;
                    const iconScale = Math.min(1, iconProgress);
                    const iconAlpha = Math.min(1, iconProgress * 2);

                    ctx.save();
                    ctx.globalAlpha = iconAlpha;
                    ctx.font = `${48 * iconScale}px Arial`;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';

                    // Icon glow
                    ctx.shadowColor = resultColor;
                    ctx.shadowBlur = 30 * iconScale;
                    ctx.fillStyle = '#ffffff';
                    ctx.fillText(resultRD.icon, cx, cy);
                    ctx.restore();
                }
            }

            function animate(now) {
                const elapsed = now - startTime;
                const progress = Math.min(elapsed / spinDuration, 1);
                const time = elapsed / 1000;

                // Play spin sounds
                sndSpin(progress, result);

                // Easing - slow start, fast middle, slow end
                let easedProgress;
                if (progress < 0.3) {
                    easedProgress = (progress / 0.3) * 0.2;
                } else if (progress < 0.7) {
                    easedProgress = 0.2 + ((progress - 0.3) / 0.4) * 0.6;
                } else {
                    easedProgress = 0.8 + ((progress - 0.7) / 0.3) * 0.2;
                }

                drawCosmicPortal(easedProgress, time);

                if (progress < 1) {
                    requestAnimationFrame(animate);
                } else {
                    // Final flash
                    const flashGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 300);
                    flashGrad.addColorStop(0, resultColor + 'ff');
                    flashGrad.addColorStop(0.5, resultColor + '66');
                    flashGrad.addColorStop(1, resultColor + '00');
                    ctx.fillStyle = flashGrad;
                    ctx.fillRect(0, 0, canvas.width, canvas.height);

                    txt.style.color = resultColor;
                    txt.textContent = resultRD.title;
                    txt.classList.add('show');

                    setTimeout(() => {
                        bg.classList.remove('show');
                        ov.classList.remove('active');
                        showResult(result);
                    }, 600);
                }
            }

            requestAnimationFrame(animate);
        }

        // ═══ RESULT ═══
        function showResult(result) {
            const rd = RDATA[result], wrap = document.getElementById('resultWrap'), card = document.getElementById('rCard');
            card.className = 'r-card ' + rd.cls;
            document.getElementById('rBadge').textContent = rd.name;
            document.getElementById('rIcon').textContent = rd.icon;
            document.getElementById('rTitle').textContent = rd.title;
            document.getElementById('rDesc').textContent = rd.desc;
            document.getElementById('rTip').textContent = rd.tip;
            const refEl = document.getElementById('rRef');
            const userEl = document.getElementById('rUser');
            const btnAgain = document.getElementById('btnAgain');
            claimSaved = false;
            if (rd.isRew) {
                lastRefId = genRefId();
                lastRarity = result;
                // Simpan ke localStorage untuk prevent lost saat refresh
                localStorage.setItem('pendingReward', JSON.stringify({
                    refId: lastRefId,
                    rarity: lastRarity,
                    result: result
                }));
                document.getElementById('rRefId').textContent = lastRefId;
                refEl.classList.add('show');
                userEl.classList.add('show');
                // Disable spin again until username entered
                btnAgain.disabled = true;
                // Clear previous username
                const userInp = document.getElementById('rUserInp');
                userInp.value = '';
                userInp.disabled = false;
                userInp.placeholder = 'Enter your Roblox username';
                // Save claim after username is entered
                setTimeout(() => userInp.focus(), 800);
            } else {
                refEl.classList.remove('show');
                userEl.classList.remove('show');
                lastRefId = '';
                lastRarity = '';
                // Enable spin again for tryagain
                btnAgain.disabled = false;
            }
            wrap.classList.add('active');
            const fl = document.getElementById('sFlash'); fl.className = 'screen-flash sf' + KEYS.indexOf(result); void fl.offsetWidth; fl.classList.add('go');
            sndReveal(result);
            const cc = { tryagain: ['#94A3B8', '#CBD5E1'], celestial: ['#38BDF8', '#7DD3FC', '#FFF'], divine: ['#A855F7', '#C084FC', '#E879F9', '#FFF'], infinity: ['#FACC15', '#FDE047', '#F59E0B', '#FFF'] };
            confetti(cc[result], result === 'infinity' ? 250 : result === 'divine' ? 180 : 120);
            if (result === 'infinity') { setTimeout(() => confetti(['#FACC15', '#FFF'], 150), 600) }
            mySpins++; myColl[result]++; if (!myBest || RORD[result] > RORD[myBest]) myBest = result;
            saveMyStats(); updateLocalUI();
        }

        // ═══ SPIN ═══
        document.getElementById('spinBtn').onclick = function () {
            if (spinning) return;
            if (isLim()) { document.getElementById('depMsg').classList.add('show'); document.getElementById('spinBtn').classList.add('off'); return }
            triggerAd(); startSpin();
        };
        document.getElementById('btnAgain').onclick = function () {
            if (spinning) return;
            triggerAd(); document.getElementById('resultWrap').classList.remove('active');
            setTimeout(() => startSpin(), 300);
        };
        async function startSpin() {
            if (spinning) return;
            if (isLim()) { document.getElementById('depMsg').classList.add('show'); document.getElementById('spinBtn').classList.add('off'); return }
            const t = KEYS.reduce((a, k) => a + chances[k], 0);
            if (Math.abs(t - 100) > 1) { alert('Chances not balanced!'); return }
            spinning = true; iA(); document.getElementById('spinBtn').classList.add('off');
            document.getElementById('resultWrap').classList.remove('active');
            let result = roll();
            if (RDATA[result].isRew && isLim()) result = 'tryagain';
            await runGacha(result);
            spinning = false;
            if (!isLim()) document.getElementById('spinBtn').classList.remove('off');
            else document.getElementById('depMsg').classList.add('show');
        }

        // ═══ UI ═══
        function updateGlobalUI() {
            const claimed = gClaims.length, rem = Math.max(0, gLimit - claimed);
            document.getElementById('glimN').textContent = rem;
            document.getElementById('glimF').style.width = (gLimit > 0 ? (rem / gLimit) * 100 : 0) + '%';
            const gl = document.getElementById('glimD');
            if (rem <= 0) { gl.classList.add('dep'); document.getElementById('spinBtn').classList.add('off'); document.getElementById('depMsg').classList.add('show') }
            else { gl.classList.remove('dep'); if (!spinning) document.getElementById('spinBtn').classList.remove('off'); document.getElementById('depMsg').classList.remove('show') }
            // Only update input if admin panel is NOT open (to prevent overwriting user input)
            if (!document.getElementById('admPan').classList.contains('show')) {
                document.getElementById('aLim').value = gLimit;
            }
            document.getElementById('aGiv').textContent = claimed; document.getElementById('aLeft').textContent = rem; document.getElementById('claimCount').textContent = claimed;
            // Claims table
            const tbody = document.getElementById('claimsBody'); tbody.innerHTML = '';
            const rc = { celestial: 'var(--cyan)', divine: 'var(--purple)', infinity: 'var(--gold)' };
            const rb = { celestial: 'rgba(56,189,248,.1)', divine: 'rgba(168,85,247,.1)', infinity: 'rgba(250,204,21,.1)' };
            gClaims.forEach((c, i) => {
                const tr = document.createElement('tr');
                const t = new Date(c.ts);
                const username = c.username || 'Anonymous';
                tr.innerHTML = `<td style="color:var(--gray)">${i + 1}</td><td><span class="ct-ref" style="color:${rc[c.rarity] || 'var(--gray)'}">${c.refId}</span></td><td style="color:var(--white);font-size:11px">${username}</td><td><span class="ct-rar" style="color:${rc[c.rarity]};background:${rb[c.rarity]}">${(c.rarity || '').toUpperCase()}</span></td><td style="color:var(--gray);font-size:10px">${t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ${t.toLocaleDateString([], { day: '2-digit', month: 'short' })}</td>`;
                tbody.appendChild(tr);
            });
            // Recent (public)
            const rl = document.getElementById('recentList');
            if (!gClaims.length) { rl.innerHTML = '<div class="recent-empty">No discoveries yet!</div>' }
            else {
                rl.innerHTML = ''; gClaims.slice(0, 10).forEach(c => {
                    const cm = { celestial: 'ri-cel', divine: 'ri-div', infinity: 'ri-inf' };
                    const im = { celestial: '✨', divine: '🔥', infinity: '🌟' };
                    const div = document.createElement('div'); div.className = 'recent-item ' + (cm[c.rarity] || '');
                    const s = Math.floor((Date.now() - c.ts) / 1000);
                    const ago = s < 60 ? s + 's ago' : s < 3600 ? Math.floor(s / 60) + 'm ago' : s < 86400 ? Math.floor(s / 3600) + 'h ago' : Math.floor(s / 86400) + 'd ago';
                    // Mask Ref ID: TSU-XXXX-XXXX -> TSU-A3K2-****
                    const maskedRef = c.refId ? c.refId.replace(/-([A-Z0-9]{4})-([A-Z0-9]{4})$/, '-$1-****') : '????-????-????';
                    // Show full username
                    const displayUser = c.username || 'Anonymous';
                    div.innerHTML = `<span class="ri-icon">${im[c.rarity] || '🎁'}</span><div class="ri-info"><span class="ri-ref">${maskedRef}</span><span class="ri-user">${displayUser}</span><span class="ri-time">${ago}</span></div><span class="ri-rarity">${(c.rarity || '').toUpperCase()}</span>`;
                    rl.appendChild(div);
                })
            }
            uCh();
        }
        function updateLocalUI() {
            document.getElementById('stS').textContent = mySpins;
            document.getElementById('stB').textContent = myBest ? RDATA[myBest].name : '—';
            const mx = Math.max(1, ...Object.values(myColl));
            KEYS.forEach((k, i) => { document.getElementById('n' + i).textContent = myColl[k]; document.getElementById('b' + i).style.width = (myColl[k] / mx * 100) + '%' });
        }

        // ═══ INIT ═══
        loadMyStats(); mkPt(); updateLocalUI();

        // Username input handler
        let claimSaved = false;
        function saveUsername() {
            const inp = document.getElementById('rUserInp');
            const btn = document.getElementById('rUserBtn');
            if (inp.value.trim() && !claimSaved) {
                const username = inp.value.trim().substring(0, 20);
                dbAddClaim(lastRarity, lastRefId, username);
                claimSaved = true;
                inp.disabled = true;
                inp.placeholder = '✓ Saved!';
                btn.disabled = true;
                btn.textContent = '✓';
                // Hapus pending setelah username disubmit
                localStorage.removeItem('pendingReward');
                document.getElementById('btnAgain').disabled = false;
            }
        }
        document.getElementById('rUserInp').addEventListener('keypress', function (e) {
            if (e.key === 'Enter') saveUsername();
        });
        document.getElementById('rUserBtn').addEventListener('click', saveUsername);
        // Back button handler
        document.getElementById('btnBack').onclick = function () {
            document.getElementById('resultWrap').classList.remove('active');
        };

        // ═══ CHECK PENDING REWARD ═══
        function checkPendingReward() {
            try {
                const pending = JSON.parse(localStorage.getItem('pendingReward'));
                if (pending && pending.refId && pending.rarity && pending.result) {
                    // Restore pending reward
                    lastRefId = pending.refId;
                    lastRarity = pending.rarity;
                    // Show result again
                    showResult(pending.result);
                    console.log('Pending reward restored:', pending.rarity);
                }
            } catch (e) {
                console.warn('Check pending error:', e);
                localStorage.removeItem('pendingReward');
            }
        }

        initAPI();
        // Check for pending reward after a short delay to ensure DOM is ready
        setTimeout(checkPendingReward, 500);
        setInterval(() => { document.getElementById('stO').textContent = ((2400 + ~~(Math.random() * 200) - 100) / 1000).toFixed(1) + 'k' }, 5000);
        window.onresize = () => { document.getElementById('confettiCanvas').width = innerWidth; document.getElementById('confettiCanvas').height = innerHeight };
    
   