class JarvisAssistant {
    constructor() {
        this.isListening = false;
        this.isWakeWordDetected = false;
        this.conversation = [];
        this.settings = {
            voiceType: 'male',
            wakeWord: 'jarvis',
            soundEffects: true,
            autoStart: true
        };
        
        this.init();
    }

    init() {
        this.cacheElements();
        this.bindEvents();
        this.loadSettings();
        this.setupSpeechRecognition();
        this.setupSpeechSynthesis();
        this.checkPWAInstall();
        this.updateStatus('Ready to assist');
    }

    cacheElements() {
        this.voiceBtn = document.getElementById('voiceBtn');
        this.responseText = document.getElementById('responseText');
        this.responseDisplay = document.getElementById('responseDisplay');
        this.conversationHistory = document.getElementById('conversationHistory');
        this.statusDot = document.getElementById('statusDot');
        this.statusText = document.getElementById('statusText');
        this.wakeIndicator = document.getElementById('wakeIndicator');
        this.settingsModal = document.getElementById('settingsModal');
        this.helpModal = document.getElementById('helpModal');
        this.toast = document.getElementById('toast');
        
        // Audio elements
        this.wakeSound = document.getElementById('wakeSound');
        this.responseSound = document.getElementById('responseSound');
        
        // Settings elements
        this.voiceSelect = document.getElementById('voiceSelect');
        this.wakeWordInput = document.getElementById('wakeWord');
        this.soundEffectsCheckbox = document.getElementById('soundEffects');
        this.autoStartCheckbox = document.getElementById('autoStart');
    }

    bindEvents() {
        this.voiceBtn.addEventListener('click', () => this.toggleListening());
        
        // Modal controls
        document.getElementById('settingsBtn').addEventListener('click', () => this.showModal('settings'));
        document.getElementById('helpBtn').addEventListener('click', () => this.showModal('help'));
        document.getElementById('clearBtn').addEventListener('click', () => this.clearConversation());
        
        document.getElementById('closeSettings').addEventListener('click', () => this.hideModal('settings'));
        document.getElementById('closeHelp').addEventListener('click', () => this.hideModal('help'));
        
        // Settings changes
        this.voiceSelect.addEventListener('change', (e) => this.updateSetting('voiceType', e.target.value));
        this.wakeWordInput.addEventListener('change', (e) => this.updateSetting('wakeWord', e.target.value.toLowerCase()));
        this.soundEffectsCheckbox.addEventListener('change', (e) => this.updateSetting('soundEffects', e.target.checked));
        this.autoStartCheckbox.addEventListener('change', (e) => this.updateSetting('autoStart', e.target.checked));
        
        // Close modal when clicking outside
        window.addEventListener('click', (e) => {
            if (e.target === this.settingsModal) this.hideModal('settings');
            if (e.target === this.helpModal) this.hideModal('help');
        });
    }

    setupSpeechRecognition() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        
        if (!SpeechRecognition) {
            this.showToast('Speech recognition is not supported in this browser');
            this.voiceBtn.disabled = true;
            return;
        }
        
        this.recognition = new SpeechRecognition();
        this.recognition.continuous = true;
        this.recognition.interimResults = true;
        this.recognition.lang = 'en-US';
        
        this.recognition.onstart = () => {
            this.isListening = true;
            this.voiceBtn.classList.add('listening');
            this.voiceBtn.querySelector('.btn-text').textContent = 'Listening...';
            this.updateStatus('Listening...');
        };
        
        this.recognition.onend = () => {
            this.isListening = false;
            this.voiceBtn.classList.remove('listening');
            this.voiceBtn.querySelector('.btn-text').textContent = 'Tap to Speak';
            this.updateStatus('Ready');
            
            if (this.settings.autoStart && !this.isWakeWordDetected) {
                setTimeout(() => this.startListening(), 1000);
            }
        };
        
        this.recognition.onresult = (event) => {
            let finalTranscript = '';
            let interimTranscript = '';
            
            for (let i = event.resultIndex; i < event.results.length; i++) {
                const transcript = event.results[i][0].transcript;
                if (event.results[i].isFinal) {
                    finalTranscript += transcript;
                } else {
                    interimTranscript += transcript;
                }
            }
            
            if (finalTranscript) {
                this.processCommand(finalTranscript.trim());
            }
            
            if (interimTranscript) {
                this.updateResponseDisplay(interimTranscript, true);
            }
        };
        
        this.recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            this.showToast('Error: ' + event.error);
            this.stopListening();
        };
    }

    setupSpeechSynthesis() {
        if (!window.speechSynthesis) {
            this.showToast('Speech synthesis is not supported in this browser');
            return;
        }
        
        this.synth = window.speechSynthesis;
        this.updateVoicesList();
        
        speechSynthesis.onvoiceschanged = () => {
            this.updateVoicesList();
        };
    }

    updateVoicesList() {
        this.voices = this.synth.getVoices();
    }

    toggleListening() {
        if (this.isListening) {
            this.stopListening();
        } else {
            this.startListening();
        }
    }

    startListening() {
        try {
            this.recognition.start();
            this.isWakeWordDetected = false;
            this.showWakeWordIndicator();
        } catch (error) {
            console.error('Error starting speech recognition:', error);
            setTimeout(() => this.startListening(), 1000);
        }
    }

    stopListening() {
        try {
            this.recognition.stop();
            this.hideWakeWordIndicator();
        } catch (error) {
            console.error('Error stopping speech recognition:', error);
        }
    }

    processCommand(command) {
        command = command.toLowerCase();
        this.addMessage(command, 'user');
        
        // Check for wake word
        if (!this.isWakeWordDetected) {
            if (command.includes(this.settings.wakeWord)) {
                this.isWakeWordDetected = true;
                this.playSound('wake');
                this.hideWakeWordIndicator();
                this.speakResponse("Yes, I'm listening");
                this.updateResponseDisplay("Yes, I'm listening");
                return;
            } else {
                this.showToast(`Say "${this.settings.wakeWord}" to activate`);
                return;
            }
        }
        
        // Process commands
        let response = '';
        
        if (command.includes('hello') || command.includes('hi')) {
            response = "Hello! How can I assist you today?";
        } else if (command.includes('time')) {
            const time = new Date().toLocaleTimeString();
            response = `The current time is ${time}`;
        } else if (command.includes('date')) {
            const date = new Date().toLocaleDateString();
            response = `Today's date is ${date}`;
        } else if (command.includes('your name')) {
            response = "I am J.A.R.V.I.S., Just A Rather Very Intelligent System";
        } else if (command.includes('thank')) {
            response = "You're welcome! Is there anything else I can help you with?";
        } else if (command.includes('joke')) {
            response = this.getRandomJoke();
        } else if (command.includes('search') || command.includes('google')) {
            const query = command.replace(/search|google|for|/gi, '').trim();
            response = `Searching for "${query}"`;
            this.openWebsite(`https://www.google.com/search?q=${encodeURIComponent(query)}`);
        } else if (command.includes('open') && command.includes('.')) {
            const url = command.match(/(?:open|go to)\s+(.+)/i)?.[1];
            if (url) {
                response = `Opening ${url}`;
                this.openWebsite(url.includes('://') ? url : `https://${url}`);
            }
        } else if (command.includes('weather')) {
            const location = command.replace(/weather|in|/gi, '').trim();
            response = `I would show you the weather in ${location}, but I need an API key for that. You can say "search weather in ${location}" instead.`;
        } else if (command.includes('note')) {
            const note = command.replace(/create|note|take|/gi, '').trim();
            this.saveNote(note);
            response = `Note saved: "${note}"`;
        } else if (command.includes('bye') || command.includes('goodbye')) {
            response = "Goodbye! Have a great day!";
            this.isWakeWordDetected = false;
            this.showWakeWordIndicator();
        } else {
            response = "I'm not sure how to help with that. Try asking about the time, date, or say 'search for' something.";
        }
        
        this.speakResponse(response);
        this.updateResponseDisplay(response);
        this.addMessage(response, 'jarvis');
    }

    speakResponse(text) {
        if (!this.synth) return;
        
        if (this.synth.speaking) {
            this.synth.cancel();
        }
        
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        utterance.volume = 1.0;
        
        // Select voice based on settings
        if (this.voices.length > 0) {
            const voice = this.voices.find(v => 
                this.settings.voiceType === 'male' 
                ? v.name.includes('Male') || v.lang.includes('en')
                : v.name.includes('Female') || v.lang.includes('en')
            );
            if (voice) utterance.voice = voice;
        }
        
        utterance.onstart = () => {
            this.updateStatus('Speaking');
            this.playSound('response');
        };
        
        utterance.onend = () => {
            this.updateStatus('Ready');
            if (this.settings.autoStart) {
                setTimeout(() => this.startListening(), 500);
            }
        };
        
        this.synth.speak(utterance);
    }

    updateResponseDisplay(text, isInterim = false) {
        this.responseText.textContent = text;
        
        if (isInterim) {
            this.responseText.style.color = '#ff9900';
        } else {
            this.responseText.style.color = '#00d4ff';
            this.responseDisplay.style.animation = 'none';
            setTimeout(() => {
                this.responseDisplay.style.animation = 'fadeIn 0.3s ease';
            }, 10);
        }
    }

    addMessage(text, sender) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}-message`;
        
        const time = new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
        
        messageDiv.innerHTML = `
            <div class="message-content">${text}</div>
            <div class="message-time">${time}</div>
        `;
        
        this.conversationHistory.appendChild(messageDiv);
        this.conversationHistory.scrollTop = this.conversationHistory.scrollHeight;
        
        // Store in conversation history
        this.conversation.push({
            text,
            sender,
            time: new Date().toISOString()
        });
    }

    clearConversation() {
        this.conversationHistory.innerHTML = '';
        this.conversation = [];
        this.updateResponseDisplay("Hello, I am J.A.R.V.I.S. How can I assist you today?");
        this.showToast('Conversation cleared');
    }

    updateStatus(status) {
        this.statusText.textContent = status;
        
        switch(status.toLowerCase()) {
            case 'listening...':
                this.statusDot.style.backgroundColor = '#ff9900';
                break;
            case 'speaking':
                this.statusDot.style.backgroundColor = '#ff00ff';
                break;
            case 'ready':
                this.statusDot.style.backgroundColor = '#4CAF50';
                break;
            default:
                this.statusDot.style.backgroundColor = '#4CAF50';
        }
    }

    showWakeWordIndicator() {
        this.wakeIndicator.style.display = 'flex';
        const wakeWord = this.settings.wakeWord.charAt(0).toUpperCase() + this.settings.wakeWord.slice(1);
        this.wakeIndicator.querySelector('span').textContent = `Listening for "${wakeWord}"`;
    }

    hideWakeWordIndicator() {
        this.wakeIndicator.style.display = 'none';
    }

    showModal(modalType) {
        const modal = modalType === 'settings' ? this.settingsModal : this.helpModal;
        modal.classList.add('active');
    }

    hideModal(modalType) {
        const modal = modalType === 'settings' ? this.settingsModal : this.helpModal;
        modal.classList.remove('active');
    }

    showToast(message, duration = 3000) {
        this.toast.textContent = message;
        this.toast.classList.add('show');
        
        setTimeout(() => {
            this.toast.classList.remove('show');
        }, duration);
    }

    playSound(type) {
        if (!this.settings.soundEffects) return;
        
        const sound = type === 'wake' ? this.wakeSound : this.responseSound;
        
        sound.currentTime = 0;
        sound.play().catch(error => {
            console.error('Error playing sound:', error);
        });
    }

    getRandomJoke() {
        const jokes = [
            "Why don't scientists trust atoms? Because they make up everything!",
            "Why did the scarecrow win an award? He was outstanding in his field!",
            "What do you call a bear with no teeth? A gummy bear!",
            "Why don't eggs tell jokes? They'd crack each other up!",
            "What do you call a fish wearing a bowtie? Sofishticated!",
            "Why did the math book look so sad? Because it had too many problems!",
            "What do you call a sleeping bull? A bulldozer!",
            "Why did the bicycle fall over? Because it was two-tired!"
        ];
        
        return jokes[Math.floor(Math.random() * jokes.length)];
    }

    openWebsite(url) {
        window.open(url, '_blank');
    }

    saveNote(note) {
        const notes = JSON.parse(localStorage.getItem('jarvis-notes') || '[]');
        notes.push({
            text: note,
            time: new Date().toISOString()
        });
        localStorage.setItem('jarvis-notes', JSON.stringify(notes));
        this.showToast('Note saved successfully');
    }

    loadSettings() {
        const savedSettings = localStorage.getItem('jarvis-settings');
        if (savedSettings) {
            this.settings = { ...this.settings, ...JSON.parse(savedSettings) };
        }
        
        // Update UI with saved settings
        this.voiceSelect.value = this.settings.voiceType;
        this.wakeWordInput.value = this.settings.wakeWord;
        this.soundEffectsCheckbox.checked = this.settings.soundEffects;
        this.autoStartCheckbox.checked = this.settings.autoStart;
    }

    updateSetting(key, value) {
        this.settings[key] = value;
        localStorage.setItem('jarvis-settings', JSON.stringify(this.settings));
        
        if (key === 'autoStart' && value && !this.isListening) {
            this.startListening();
        }
    }

    checkPWAInstall() {
        // Check if app is already installed
        if (window.matchMedia('(display-mode: standalone)').matches) {
            return;
        }
        
        // Show install prompt
        let deferredPrompt;
        
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            deferredPrompt = e;
            
            // Show custom install prompt
            setTimeout(() => {
                this.showInstallPrompt(deferredPrompt);
            }, 5000);
        });
        
        window.addEventListener('appinstalled', () => {
            this.showToast('J.A.R.V.I.S. installed successfully!');
        });
    }

    showInstallPrompt(deferredPrompt) {
        const installPrompt = document.createElement('div');
        installPrompt.className = 'install-prompt';
        installPrompt.innerHTML = `
            <div>
                <strong>Install J.A.R.V.I.S.</strong>
                <p>Install for better experience</p>
            </div>
            <div>
                <button id="installCancel">Not Now</button>
                <button id="installConfirm">Install</button>
            </div>
        `;
        
        document.body.appendChild(installPrompt);
        installPrompt.classList.add('show');
        
        document.getElementById('installConfirm').addEventListener('click', async () => {
            deferredPrompt.prompt();
            const { outcome } = await deferredPrompt.userChoice;
            installPrompt.classList.remove('show');
            setTimeout(() => installPrompt.remove(), 300);
        });
        
        document.getElementById('installCancel').addEventListener('click', () => {
            installPrompt.classList.remove('show');
            setTimeout(() => installPrompt.remove(), 300);
        });
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const jarvis = new JarvisAssistant();
    
    // Service Worker Registration for PWA
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('service-worker.js')
            .then(registration => {
                console.log('Service Worker registered:', registration);
            })
            .catch(error => {
                console.error('Service Worker registration failed:', error);
            });
    }
});