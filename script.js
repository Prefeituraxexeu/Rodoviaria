const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

class SoundEngine {
    constructor() {
        this.ctx = null;
        this.active = false;
    }

    init() {
        if (this.ctx) return;
        try {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            this.active = true;
        } catch (e) {
            console.warn("Audio Context não suportado");
        }
    }

    playTimeTravel() {
        if (!this.active || !this.ctx) return;
        
        const now = this.ctx.currentTime;
        
        const osc1 = this.ctx.createOscillator();
        const gain1 = this.ctx.createGain();
        osc1.type = 'sawtooth';
        osc1.frequency.setValueAtTime(40, now);
        osc1.frequency.exponentialRampToValueAtTime(180, now + 1.2);
        
        gain1.gain.setValueAtTime(0.01, now);
        gain1.gain.linearRampToValueAtTime(0.2, now + 0.4);
        gain1.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
        
        const osc2 = this.ctx.createOscillator();
        const gain2 = this.ctx.createGain();
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(800, now);
        osc2.frequency.exponentialRampToValueAtTime(100, now + 1.5);
        
        gain2.gain.setValueAtTime(0.01, now);
        gain2.gain.linearRampToValueAtTime(0.15, now + 0.5);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 1.6);
        
        osc1.connect(gain1);
        gain1.connect(this.ctx.destination);
        
        osc2.connect(gain2);
        gain2.connect(this.ctx.destination);
        
        osc1.start(now);
        osc2.start(now);
        
        osc1.stop(now + 1.6);
        osc2.stop(now + 1.6);
    }
}

const sound = new SoundEngine();

// Particle System
const canvas = document.getElementById('ambientParticles');
const ctx = canvas ? canvas.getContext('2d') : null;
let particles = [];

function resizeCanvas() {
    if (canvas) {
        canvas.width = canvas.parentElement.clientWidth;
        canvas.height = canvas.parentElement.clientHeight;
        initParticles();
    }
}

class Particle {
    constructor() {
        this.reset();
    }
    reset() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 2 + 0.5;
        this.speedX = Math.random() * 0.4 - 0.2;
        this.speedY = Math.random() * -0.6 - 0.1;
        this.opacity = Math.random() * 0.5 + 0.2;
        this.color = Math.random() > 0.7 ? '255, 215, 0' : '0, 174, 239';
    }
    update() {
        this.x += this.speedX;
        this.y += this.speedY;
        
        if (this.y < 0 || this.x < 0 || this.x > canvas.width) {
            this.reset();
            this.y = canvas.height;
        }
    }
    draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${this.color}, ${this.opacity})`;
        ctx.fill();
    }
}

function initParticles() {
    particles = [];
    const count = Math.min(Math.floor(canvas.width / 15), 100);
    for (let i = 0; i < count; i++) {
        particles.push(new Particle());
    }
}

function animateParticles() {
    if (ctx && canvas && !prefersReducedMotion) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        particles.forEach(p => {
            p.update();
            p.draw();
        });
    }
    requestAnimationFrame(animateParticles);
}

window.addEventListener('resize', resizeCanvas);

// Narration Controller
class NarrationController {
    constructor() {
        this.activeAudio = null;
        this.activeSection = null;
        this.synth = window.speechSynthesis;
        this.synthUtterance = null;
        this.isPlayingSynth = false;
    }

    stopAll() {
        if (this.activeAudio) {
            this.activeAudio.pause();
            this.activeAudio = null;
        }
        try {
            if (this.synth && this.synth.speaking) {
                this.synth.cancel();
            }
        } catch (err) {
            console.warn("Aviso: Falha ao cancelar a síntese de voz do navegador.");
        }
        this.isPlayingSynth = false;
        this.resetAllButtons();
    }

    resetAllButtons() {
        const sections = ['antiga', 'nova', 'homenagem'];
        sections.forEach(sec => {
            const btn = document.getElementById(`btn-narration-${sec}`);
            const indicator = document.getElementById(`${sec}StatusIndicator`);
            if (btn) {
                btn.innerHTML = `<i data-lucide="play" class="w-4 h-4"></i> Ouvir Agora`;
                btn.classList.remove('bg-red-500/20', 'text-red-400');
            }
            if (indicator) {
                indicator.innerHTML = `<span class="relative inline-flex rounded-full h-2 w-2 ${sec === 'antiga' || sec === 'homenagem' ? 'bg-brand-yellow' : 'bg-brand-lightblue'}"></span>`;
            }
        });
        lucide.createIcons();
    }

    setButtonPlaying(sectionId) {
        const btn = document.getElementById(`btn-narration-${sectionId}`);
        const indicator = document.getElementById(`${sectionId}StatusIndicator`);
        const activeColor = sectionId === 'nova' ? 'bg-brand-lightblue' : 'bg-brand-yellow';
        
        if (btn) {
            btn.innerHTML = `<i data-lucide="pause" class="w-4 h-4"></i> Pausar`;
            btn.classList.add('bg-red-500/20', 'text-red-400');
        }
        if (indicator) {
            indicator.innerHTML = `
                <span class="relative flex h-2 w-2">
                    <span class="animate-ping absolute inline-flex h-full w-full rounded-full ${activeColor} opacity-75"></span>
                    <span class="relative inline-flex rounded-full h-2 w-2 ${activeColor}"></span>
                </span>
            `;
        }
        lucide.createIcons();
    }

    play(sectionId, audioPath) {
        if (this.activeSection === sectionId) {
            this.stopAll();
            this.activeSection = null;
            return;
        }

        this.stopAll();
        this.activeSection = sectionId;
        this.setButtonPlaying(sectionId);

        const speechContainer = document.getElementById(`text-${sectionId}`);
        const textToSpeak = speechContainer ? speechContainer.innerText : '';

        let audio = new Audio(audioPath);
        this.activeAudio = audio;

        audio.addEventListener('canplaythrough', () => {
            if (this.activeSection === sectionId) {
                audio.play()
                    .catch(err => {
                        console.warn("Reprodução automática bloqueada pelo navegador. Ativando leitor do sistema.");
                        this.playFallbackSpeech(sectionId, textToSpeak);
                    });
            }
        });

        audio.addEventListener('error', () => {
            console.warn(`Arquivo '${audioPath}' não pôde ser carregado. Ativando voz alternativa do sistema.`);
            this.playFallbackSpeech(sectionId, textToSpeak);
        });

        audio.addEventListener('ended', () => {
            this.stopAll();
            this.activeSection = null;
        });
    }

    playFallbackSpeech(sectionId, text) {
        if (!this.synth) {
            this.showToast("Audioguia Indisponível", "Seu navegador não suporta leitura nativa de tela.");
            this.stopAll();
            return;
        }

        try {
            this.synth.cancel();
            this.synthUtterance = new SpeechSynthesisUtterance(text);
            this.synthUtterance.lang = 'pt-BR';
            
            const voices = this.synth.getVoices();
            const ptBRVoice = voices.find(v => v.lang.startsWith('pt'));
            if (ptBRVoice) {
                this.synthUtterance.voice = ptBRVoice;
            }

            this.synthUtterance.onstart = () => {
                this.isPlayingSynth = true;
                this.setButtonPlaying(sectionId);
                this.showToast("Modo Narrador Ativo", "Lendo o memorial em áudio digital.");
            };

            this.synthUtterance.onend = () => {
                this.stopAll();
                this.activeSection = null;
            };

            this.synthUtterance.onerror = () => {
                console.warn("Aviso: Síntese de voz suspensa ou bloqueada pelas políticas de sandbox do navegador.");
                this.stopAll();
                this.activeSection = null;
            };

            this.synth.speak(this.synthUtterance);
        } catch (err) {
            console.warn("Aviso: Exceção silenciosa no sistema de síntese de voz.");
            this.stopAll();
            this.activeSection = null;
        }
    }

    showToast(title, desc) {
        const toast = document.getElementById('audioToast');
        const tTitle = document.getElementById('toastTitle');
        const tDesc = document.getElementById('toastDesc');
        
        if (toast && tTitle && tDesc) {
            tTitle.innerText = title;
            tDesc.innerText = desc;
            toast.classList.remove('translate-y-24', 'opacity-0');
        }
    }
}

const narration = new NarrationController();

function playNarration(sectionId, audioPath) {
    narration.play(sectionId, audioPath);
}

// Initialization
window.addEventListener('DOMContentLoaded', () => {
    lucide.createIcons();
    resizeCanvas();
    animateParticles();

    if (window.speechSynthesis) {
        window.speechSynthesis.getVoices();
    }

    // Loader
    const loader = document.getElementById('loader');
    const progress = document.getElementById('loaderProgress');
    const statusText = document.getElementById('loaderStatus');
    
    let loadedPercentage = 0;
    const stages = [
        "Localizando registros históricos...",
        "Buscando fotografias do acervo...",
        "Sincronizando coordenadas espaciais...",
        "Preparando módulos de áudio...",
        "Abertura de canal temporal liberada!"
    ];

    const interval = setInterval(() => {
        loadedPercentage += Math.floor(Math.random() * 15) + 5;
        if (loadedPercentage >= 100) {
            loadedPercentage = 100;
            clearInterval(interval);
            
            if (progress) progress.style.width = '100%';
            if (statusText) statusText.innerText = stages[stages.length - 1];

            setTimeout(() => {
                if (loader) {
                    loader.style.opacity = '0';
                    setTimeout(() => {
                        loader.classList.add('hidden');
                        showAudioToast();
                    }, 1000);
                }
            }, 400);
        } else {
            if (progress) progress.style.width = loadedPercentage + '%';
            const stageIndex = Math.floor((loadedPercentage / 100) * stages.length);
            if (statusText) statusText.innerText = stages[stageIndex] || stages[0];
        }
    }, 50);
});

function showAudioToast() {
    const toast = document.getElementById('audioToast');
    if (toast) {
        toast.classList.remove('translate-y-24', 'opacity-0');
    }
}

function dismissAudioToast() {
    const toast = document.getElementById('audioToast');
    if (toast) {
        toast.classList.add('translate-y-24', 'opacity-0');
    }
}

// Reactor Switch (Time Machine)
const rSwitch = document.getElementById('reactorSwitch');
const presentView = document.getElementById('presentView');
const pastView = document.getElementById('pastView');
const rLabel = document.getElementById('reactorLabel');
const rCore = document.getElementById('reactorCore');
const rCorePulse = document.getElementById('reactorCorePulse');
const rGlowField = document.getElementById('reactorGlowField');
const rBadge = document.getElementById('timeMachineBadge');
const rBadgeLight = document.getElementById('badgeLight');
const rBadgeYear = document.getElementById('badgeYearText');

let isPastActive = false;

if (rSwitch) {
    rSwitch.addEventListener('click', () => {
        sound.init();
        sound.playTimeTravel();
        
        isPastActive = !isPastActive;
        rSwitch.setAttribute('aria-checked', isPastActive);

        const flashOverlay = document.createElement('div');
        flashOverlay.className = 'fixed inset-0 z-[9999] bg-white transition-opacity duration-500 pointer-events-none opacity-80';
        document.body.appendChild(flashOverlay);
        setTimeout(() => {
            flashOverlay.style.opacity = '0';
            setTimeout(() => flashOverlay.remove(), 500);
        }, 50);

        if (isPastActive) {
            rSwitch.classList.add('active');
            rLabel.innerText = "RETORNAR AO PRESENTE";
            
            if (rCore) {
                rCore.style.backgroundColor = '#FFD700';
                rCore.style.boxShadow = '0 0 15px #ffd700';
            }
            if (rCorePulse) rCorePulse.classList.replace('bg-brand-lightblue/20', 'bg-brand-yellow/20');
            if (rGlowField) rGlowField.style.backgroundColor = 'rgba(255, 215, 0, 0.1)';

            if (presentView) {
                presentView.style.opacity = '0';
                presentView.classList.add('pointer-events-none');
            }
            if (pastView) {
                pastView.style.opacity = '1';
                pastView.classList.remove('pointer-events-none');
            }

            if (rBadge) rBadge.style.borderColor = 'rgba(255, 215, 0, 0.5)';
            if (rBadgeLight) rBadgeLight.classList.replace('bg-brand-lightblue', 'bg-brand-yellow');
            if (rBadgeYear) {
                rBadgeYear.innerHTML = '<span class="text-[#ffd700]">PASSADO - 2012</span>';
                rBadgeYear.previousElementSibling.innerText = "VISÃO HISTÓRICA";
            }

        } else {
            rSwitch.classList.remove('active');
            rLabel.innerText = "ATIVAR MODO PASSADO";

            if (rCore) {
                rCore.style.backgroundColor = '#00aeef';
                rCore.style.boxShadow = '0 0 10px #00aeef';
            }
            if (rCorePulse) rCorePulse.classList.replace('bg-brand-yellow/20', 'bg-brand-lightblue/20');
            if (rGlowField) rGlowField.style.backgroundColor = 'rgba(0, 174, 239, 0)';

            if (presentView) {
                presentView.style.opacity = '1';
                presentView.classList.remove('pointer-events-none');
            }
            if (pastView) {
                pastView.style.opacity = '0';
                pastView.classList.add('pointer-events-none');
            }

            if (rBadge) rBadge.style.borderColor = 'rgba(0, 174, 239, 0.3)';
            if (rBadgeLight) rBadgeLight.classList.replace('bg-brand-yellow', 'bg-brand-lightblue');
            if (rBadgeYear) {
                rBadgeYear.innerText = "PRESENTE - 2025";
                rBadgeYear.previousElementSibling.innerText = "VISÃO ATUAL";
            }
        }
    });
}

// Mobile Menu
const mobileMenuToggle = document.getElementById('mobileMenuToggle');
const mobileMenuClose = document.getElementById('mobileMenuClose');
const mobileDrawerOverlay = document.getElementById('mobileDrawerOverlay');
const mobileDrawer = document.getElementById('mobileDrawer');
const mobileLinks = document.querySelectorAll('.mobile-nav-link');

function toggleDrawer(open) {
    if (mobileDrawerOverlay && mobileDrawer) {
        if (open) {
            mobileDrawerOverlay.classList.remove('pointer-events-none');
            mobileDrawerOverlay.classList.replace('opacity-0', 'opacity-100');
            mobileDrawer.classList.remove('translate-x-full');
            mobileDrawer.setAttribute('aria-hidden', 'false');
        } else {
            mobileDrawerOverlay.classList.add('pointer-events-none');
            mobileDrawerOverlay.classList.replace('opacity-100', 'opacity-0');
            mobileDrawer.classList.add('translate-x-full');
            mobileDrawer.setAttribute('aria-hidden', 'true');
        }
    }
}

if (mobileMenuToggle) mobileMenuToggle.addEventListener('click', () => toggleDrawer(true));
if (mobileMenuClose) mobileMenuClose.addEventListener('click', () => toggleDrawer(false));
if (mobileDrawerOverlay) {
    mobileDrawerOverlay.addEventListener('click', (e) => {
        if (e.target === mobileDrawerOverlay) toggleDrawer(false);
    });
}
mobileLinks.forEach(link => link.addEventListener('click', () => toggleDrawer(false)));

// Scroll Animations
const scrollOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
};

const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.remove('opacity-0', 'translate-y-12');
            entry.target.classList.add('opacity-100', 'translate-y-0');
            observer.unobserve(entry.target);
        }
    });
}, scrollOptions);

const targets = document.querySelectorAll('.tilt-card, #antiga .glass-panel, #nova .glass-panel, #viagem .glass-panel, #homenagem > div');
targets.forEach(el => {
    el.classList.add('opacity-0', 'translate-y-12', 'transition-all', 'duration-[1200ms]', 'ease-out');
    revealObserver.observe(el);
});

// Tilt Effect
const tilts = document.querySelectorAll('[data-tilt]');
tilts.forEach(card => {
    if (!prefersReducedMotion) {
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            const midX = rect.width / 2;
            const midY = rect.height / 2;
            
            const rotX = (y - midY) / 15;
            const rotY = (midX - x) / 15;
            
            card.style.transform = `perspective(1000px) rotateX(${rotX}deg) rotateY(${rotY}deg) scale3d(1.01, 1.01, 1.01)`;
        });
        
        card.addEventListener('mouseleave', () => {
            card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
        });
    }
});

// Header Scroll Effect
const globalHeader = document.getElementById('globalHeader');
window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
        globalHeader?.classList.add('bg-slate-950/80', 'backdrop-blur-xl', 'shadow-2xl');
    } else {
        globalHeader?.classList.remove('bg-slate-950/80', 'backdrop-blur-xl', 'shadow-2xl');
    }
});