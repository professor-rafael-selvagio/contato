/**
 * Prof. Esp. Rafael de Sena Selvagio — Script Principal
 * Funcionalidades: Alternância de Tema Claro/Escuro, Filtragem de projetos,
 * Envio Serverless com Google Apps Script (Google Sheets + Gmail), Validação em tempo real e Feedback Modal.
 */

// URL do Web App implantado no Google Apps Script (cole aqui sua URL terminada em /exec)
const CONTACT_WEBHOOK_URL = "https://script.google.com/macros/s/AKfycbylVSDrQKWvSyRUNafkA5ZOGFLUdq2O3mPoTLjwgqzscVcEpwegRkDPddsVjmnYC6js/exec";
const FALLBACK_CONTACT_EMAIL = "professor.rafael.selvagio@gmail.com";

// -------------------------------------------------------------
// 0. GERENCIAMENTO DE TEMA (CLARO / ESCURO)
// -------------------------------------------------------------
// Assegura compatibilidade caso o script inline do head não tenha executado
if (!window.applyTheme) {
    let isToggling = false;
    window.applyTheme = function(theme, save = true) {
        if (theme !== 'dark' && theme !== 'light') theme = 'dark';
        document.documentElement.setAttribute('data-theme', theme);
        document.documentElement.style.colorScheme = theme;

        const themeMeta = document.querySelector('meta[name="theme-color"]');
        if (themeMeta) {
            themeMeta.setAttribute('content', theme === 'dark' ? '#06090e' : '#f8fafc');
        }
        const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
        if (colorSchemeMeta) {
            colorSchemeMeta.setAttribute('content', theme);
        }
        const themeToggleBtn = document.getElementById('theme-toggle');
        if (themeToggleBtn) {
            const label = theme === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro';
            themeToggleBtn.setAttribute('aria-label', label);
            themeToggleBtn.setAttribute('title', label);
        }
        if (save) {
            try {
                localStorage.setItem('portfolio-theme', theme);
            } catch (e) {}
        }
    };

    window.toggleTheme = function() {
        if (isToggling) return;
        isToggling = true;
        setTimeout(() => { isToggling = false; }, 300);

        document.documentElement.classList.add('theme-transitioning');
        const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
        const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
        window.applyTheme(nextTheme, true);
        setTimeout(() => {
            document.documentElement.classList.remove('theme-transitioning');
        }, 300);
    };
}

function initTheme() {
    // Sincroniza labels e acessibilidade com o tema ativo
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
    window.applyTheme(currentTheme, false);

    // Escuta mudança de preferência do sistema operacional caso usuário não tenha salvo
    if (window.matchMedia) {
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
            try {
                if (!localStorage.getItem('portfolio-theme')) {
                    window.applyTheme(e.matches ? 'dark' : 'light', false);
                }
            } catch (err) {}
        });
    }
}

// Inicializa o gerenciador de tema
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTheme);
} else {
    initTheme();
}

// -------------------------------------------------------------
// 1. FILTRAGEM DINÂMICA DE PROJETOS POR CATEGORIA
// -------------------------------------------------------------
function filterProjects(category) {
    const cards = document.querySelectorAll('.project-card-item');
    const buttons = document.querySelectorAll('.filter-chip');

    // Atualiza botões ativos e atributos de acessibilidade
    buttons.forEach(btn => {
        const isActive = btn.getAttribute('data-filter') === category;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });

    // Anima e filtra os cartões de forma fluida
    cards.forEach(card => {
        const cardCategory = card.getAttribute('data-category');
        const matches = (category === 'all' || cardCategory === category);

        if (matches) {
            card.style.display = 'flex';
            requestAnimationFrame(() => {
                card.style.opacity = '1';
                card.style.transform = 'translateY(0) scale(1)';
            });
        } else {
            card.style.opacity = '0';
            card.style.transform = 'scale(0.96)';
            setTimeout(() => {
                if (card.style.opacity === '0') {
                    card.style.display = 'none';
                }
            }, 240);
        }
    });
}

function updateChipCounts() {
    const cards = document.querySelectorAll('.project-card-item');
    const counts = { all: cards.length };
    cards.forEach(card => {
        const cat = card.getAttribute('data-category');
        if (cat) counts[cat] = (counts[cat] || 0) + 1;
    });
    document.querySelectorAll('.filter-chip').forEach(chip => {
        const filter = chip.getAttribute('data-filter');
        const countSpan = chip.querySelector('.chip-count');
        if (countSpan && counts[filter] !== undefined) {
            countSpan.textContent = counts[filter];
        }
    });
}

// -------------------------------------------------------------
// 2. INICIALIZAÇÃO DE CONTADORES E PARÂMETROS AO CARREGAR
// -------------------------------------------------------------
window.addEventListener('DOMContentLoaded', () => {
    updateChipCounts();
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('success') === 'true') {
        openModal();
    }
});

// -------------------------------------------------------------
// 4. FUNÇÕES DO MODAL DE FEEDBACK
// -------------------------------------------------------------
function openModal() {
    const modal = document.getElementById('success-modal');
    if (modal) {
        modal.classList.add('active');
    }
}

function closeModal() {
    const modal = document.getElementById('success-modal');
    if (modal) {
        modal.classList.remove('active');
    }
    // Remove ?success=true da barra de endereço de forma limpa
    const cleanUrl = window.location.href.split('?')[0];
    window.history.replaceState({}, document.title, cleanUrl);
}

// Fechar modal ao clicar fora da caixa de diálogo ou com tecla ESC
const successModal = document.getElementById('success-modal');
if (successModal) {
    successModal.addEventListener('click', (e) => {
        if (e.target.id === 'success-modal') {
            closeModal();
        }
    });
}

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeModal();
    }
});

// -------------------------------------------------------------
// 5. TRATAMENTO DE VALIDAÇÃO VISUAL E ENVIO DO FORMULÁRIO
// Suporta AJAX com Fetch (experiência instantânea) e fallback padrão
// -------------------------------------------------------------
const contactForm = document.getElementById('contact-form');
const submitBtn = document.getElementById('submit-btn');

const nameInput = document.getElementById('name');
const emailInput = document.getElementById('email');
const messageInput = document.getElementById('message');

const groupName = document.getElementById('group-name');
const groupEmail = document.getElementById('group-email');
const groupMessage = document.getElementById('group-message');

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validateField(input, group, condition) {
    if (!condition) {
        group.classList.add('has-error');
        group.classList.remove('is-valid');
        return false;
    } else {
        group.classList.remove('has-error');
        group.classList.add('is-valid');
        return true;
    }
}

// Validação ao digitar/sair do campo
if (nameInput && groupName) {
    nameInput.addEventListener('input', () => {
        if (groupName.classList.contains('has-error')) {
            validateField(nameInput, groupName, nameInput.value.trim().length > 1);
        }
    });
}

if (emailInput && groupEmail) {
    emailInput.addEventListener('input', () => {
        if (groupEmail.classList.contains('has-error')) {
            validateField(emailInput, groupEmail, isValidEmail(emailInput.value.trim()));
        }
    });
}

if (messageInput && groupMessage) {
    messageInput.addEventListener('input', () => {
        if (groupMessage.classList.contains('has-error')) {
            validateField(messageInput, groupMessage, messageInput.value.trim().length > 3);
        }
    });
}

// Evento de envio com AJAX para UX ultra-rápida e estados visuais completos
if (contactForm && submitBtn) {
    contactForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const isNameValid = validateField(nameInput, groupName, nameInput.value.trim().length > 1);
        const isEmailValid = validateField(emailInput, groupEmail, isValidEmail(emailInput.value.trim()));
        const isMessageValid = validateField(messageInput, groupMessage, messageInput.value.trim().length > 3);

        if (!isNameValid || !isEmailValid || !isMessageValid) {
            // Rola suavemente até o primeiro campo com erro
            const firstError = document.querySelector('.form-field-group.has-error input, .form-field-group.has-error textarea');
            if (firstError) firstError.focus();
            return;
        }

        // Estado visual de Loading
        submitBtn.classList.add('is-loading');
        submitBtn.disabled = true;

        const payload = {
            name: nameInput.value.trim(),
            email: emailInput.value.trim(),
            message: messageInput.value.trim(),
            website: (document.getElementById('website-honeypot') || {}).value || '',
            origin: window.location.href
        };

        // Fallback seguro via cliente de e-mail caso a URL do Google Apps Script ainda não esteja preenchida
        if (!CONTACT_WEBHOOK_URL) {
            const subject = encodeURIComponent(`Contato pelo Portfólio — ${payload.name}`);
            const body = encodeURIComponent(`Nome: ${payload.name}\nE-mail: ${payload.email}\n\nMensagem:\n${payload.message}`);
            window.location.href = `mailto:${FALLBACK_CONTACT_EMAIL}?subject=${subject}&body=${body}`;
            submitBtn.classList.remove('is-loading');
            submitBtn.disabled = false;
            return;
        }

        try {
            const response = await fetch(CONTACT_WEBHOOK_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'text/plain;charset=utf-8'
                },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const result = await response.json();
            if (result.status && result.status !== 'success') {
                throw new Error(result.message || 'Falha ao registrar mensagem.');
            }

            // Limpa formulário e classes de validação
            contactForm.reset();
            groupName.classList.remove('is-valid');
            groupEmail.classList.remove('is-valid');
            groupMessage.classList.remove('is-valid');
            openModal();
        } catch (err) {
            // Tentativa de contingência no-cors (para navegadores com política estrita de redirecionamento Google)
            try {
                await fetch(CONTACT_WEBHOOK_URL, {
                    method: 'POST',
                    mode: 'no-cors',
                    headers: {
                        'Content-Type': 'text/plain;charset=utf-8'
                    },
                    body: JSON.stringify(payload)
                });
                contactForm.reset();
                groupName.classList.remove('is-valid');
                groupEmail.classList.remove('is-valid');
                groupMessage.classList.remove('is-valid');
                openModal();
            } catch (fallbackErr) {
                const subject = encodeURIComponent(`Contato pelo Portfólio — ${payload.name}`);
                const body = encodeURIComponent(`Nome: ${payload.name}\nE-mail: ${payload.email}\n\nMensagem:\n${payload.message}`);
                window.location.href = `mailto:${FALLBACK_CONTACT_EMAIL}?subject=${subject}&body=${body}`;
            }
        } finally {
            submitBtn.classList.remove('is-loading');
            submitBtn.disabled = false;
        }
    });
}

