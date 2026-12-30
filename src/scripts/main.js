/**
 * Prof. Esp. Rafael de Sena Selvagio — Script Principal
 * Funcionalidades: tema Automático/Claro/Escuro (definido no <head>), filtros de projetos
 * acessíveis, formulário com validação e envio via Google Apps Script (Google Sheets + Gmail),
 * modal tipo sheet com foco gerenciado e entrada suave de conteúdo.
 */

// URL do Web App implantado no Google Apps Script (termina em /exec)
const CONTACT_WEBHOOK_URL = "https://script.google.com/macros/s/AKfycbylVSDrQKWvSyRUNafkA5ZOGFLUdq2O3mPoTLjwgqzscVcEpwegRkDPddsVjmnYC6js/exec";
const FALLBACK_CONTACT_EMAIL = "professor.rafael.selvagio@gmail.com";

const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// -------------------------------------------------------------
// 0. TEMA — o estado é aplicado no <head> (applyTheme / toggleTheme).
//    Aqui só sincronizamos rótulos e acompanhamos o sistema no modo Automático.
// -------------------------------------------------------------
(function initTheme() {
    if (typeof window.applyTheme !== 'function') return;
    const readPref = () => (typeof window.getThemePref === 'function' ? window.getThemePref() : 'auto');
    window.applyTheme(readPref(), false);

    if (window.matchMedia) {
        const mq = window.matchMedia('(prefers-color-scheme: dark)');
        const onChange = () => {
            if (readPref() === 'auto') window.applyTheme('auto', false);
        };
        if (mq.addEventListener) mq.addEventListener('change', onChange);
        else if (mq.addListener) mq.addListener(onChange);
    }
})();

// -------------------------------------------------------------
// 1. FILTRAGEM DE PROJETOS (tablist acessível com roving tabindex)
// -------------------------------------------------------------
const filterChips = Array.from(document.querySelectorAll('.filter-chip'));
const projectCards = Array.from(document.querySelectorAll('.project-card-item'));

function updateChipCounts() {
    const counts = { all: projectCards.length };
    projectCards.forEach(card => {
        const cat = card.getAttribute('data-category');
        if (cat) counts[cat] = (counts[cat] || 0) + 1;
    });
    filterChips.forEach(chip => {
        const filter = chip.getAttribute('data-filter');
        const countSpan = chip.querySelector('.chip-count');
        if (countSpan && counts[filter] !== undefined) {
            countSpan.textContent = counts[filter];
        }
    });
}

function filterProjects(category) {
    filterChips.forEach(chip => {
        const isActive = chip.getAttribute('data-filter') === category;
        chip.classList.toggle('active', isActive);
        chip.setAttribute('aria-selected', isActive ? 'true' : 'false');
        chip.setAttribute('tabindex', isActive ? '0' : '-1');
    });

    projectCards.forEach(card => {
        const matches = category === 'all' || card.getAttribute('data-category') === category;
        if (matches) {
            card.hidden = false;
            card.classList.add('is-visible');
            requestAnimationFrame(() => card.classList.remove('is-filtered'));
        } else {
            card.classList.add('is-filtered');
            setTimeout(() => {
                if (card.classList.contains('is-filtered')) card.hidden = true;
            }, prefersReducedMotion() ? 0 : 200);
        }
    });
}

filterChips.forEach((chip, index) => {
    chip.addEventListener('click', () => filterProjects(chip.getAttribute('data-filter')));

    chip.addEventListener('keydown', (e) => {
        let target = null;
        if (e.key === 'ArrowRight') target = filterChips[(index + 1) % filterChips.length];
        else if (e.key === 'ArrowLeft') target = filterChips[(index - 1 + filterChips.length) % filterChips.length];
        else if (e.key === 'Home') target = filterChips[0];
        else if (e.key === 'End') target = filterChips[filterChips.length - 1];
        if (!target) return;
        e.preventDefault();
        target.focus();
        target.scrollIntoView({ inline: 'center', block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        filterProjects(target.getAttribute('data-filter'));
    });
});

updateChipCounts();

// -------------------------------------------------------------
// 2. ENTRADA DE CONTEÚDO (fade + deslocamento sutil, uma única vez)
// -------------------------------------------------------------
(function initReveal() {
    const items = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window) || prefersReducedMotion()) {
        items.forEach(el => el.classList.add('is-visible'));
        return;
    }
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                observer.unobserve(entry.target);
            }
        });
    }, { rootMargin: '0px 0px 40px 0px', threshold: 0.01 });
    items.forEach(el => observer.observe(el));
})();

// -------------------------------------------------------------
// 3. MODAL (sheet) — foco gerenciado, Esc fecha, fundo inerte
// -------------------------------------------------------------
const successModal = document.getElementById('success-modal');
const modalDismissBtn = document.getElementById('modal-dismiss');
const backgroundRegions = Array.from(document.querySelectorAll('.topbar, main, .site-footer, .skip-link'));
let lastFocusedElement = null;

function openModal() {
    if (!successModal) return;
    lastFocusedElement = document.activeElement;
    successModal.classList.add('active');
    backgroundRegions.forEach(el => el.setAttribute('inert', ''));
    if (modalDismissBtn) modalDismissBtn.focus();
}

function closeModal() {
    if (!successModal || !successModal.classList.contains('active')) return;
    successModal.classList.remove('active');
    backgroundRegions.forEach(el => el.removeAttribute('inert'));
    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
        lastFocusedElement.focus();
    }
}

if (successModal) {
    successModal.addEventListener('click', (e) => {
        if (e.target === successModal) closeModal();
    });
}
if (modalDismissBtn) modalDismissBtn.addEventListener('click', closeModal);

document.addEventListener('keydown', (e) => {
    if (!successModal || !successModal.classList.contains('active')) return;
    if (e.key === 'Escape') {
        closeModal();
    } else if (e.key === 'Tab') {
        // Único elemento focável: mantém o foco dentro do diálogo
        e.preventDefault();
        if (modalDismissBtn) modalDismissBtn.focus();
    }
});

// -------------------------------------------------------------
// 4. FORMULÁRIO — validação após sair do campo, estados acessíveis
//    e envio ao Google Apps Script (Google Sheets + Gmail)
// -------------------------------------------------------------
const contactForm = document.getElementById('contact-form');
const submitBtn = document.getElementById('submit-btn');
const statusRegion = document.getElementById('form-status');

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

const fields = contactForm ? [
    { input: document.getElementById('name'), group: document.getElementById('group-name'), test: v => v.trim().length > 1 },
    { input: document.getElementById('email'), group: document.getElementById('group-email'), test: v => isValidEmail(v.trim()) },
    { input: document.getElementById('message'), group: document.getElementById('group-message'), test: v => v.trim().length > 3 }
] : [];

function validateField(field) {
    const ok = field.test(field.input.value);
    field.group.classList.toggle('has-error', !ok);
    field.group.classList.toggle('is-valid', ok);
    field.input.setAttribute('aria-invalid', ok ? 'false' : 'true');
    return ok;
}

function announce(message) {
    if (statusRegion) statusRegion.textContent = message;
}

function setLoading(isLoading) {
    if (!submitBtn) return;
    const label = submitBtn.querySelector('.btn-text-content');
    submitBtn.classList.toggle('is-loading', isLoading);
    submitBtn.disabled = isLoading;
    submitBtn.setAttribute('aria-busy', isLoading ? 'true' : 'false');
    if (label) label.textContent = isLoading ? 'Enviando…' : 'Enviar';
}

function resetFormState() {
    contactForm.reset();
    fields.forEach(f => {
        f.group.classList.remove('has-error', 'is-valid');
        f.input.removeAttribute('aria-invalid');
    });
}

function openMailFallback(payload) {
    const subject = encodeURIComponent(`Contato pelo Portfólio — ${payload.name}`);
    const body = encodeURIComponent(`Nome: ${payload.name}\nE-mail: ${payload.email}\n\nMensagem:\n${payload.message}`);
    window.location.href = `mailto:${FALLBACK_CONTACT_EMAIL}?subject=${subject}&body=${body}`;
}

if (contactForm && submitBtn) {
    fields.forEach(field => {
        field.input.addEventListener('blur', () => {
            if (field.input.value.trim() !== '' || field.group.classList.contains('has-error')) {
                validateField(field);
            }
        });
        field.input.addEventListener('input', () => {
            if (field.group.classList.contains('has-error')) validateField(field);
        });
    });

    contactForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const results = fields.map(validateField);
        if (results.includes(false)) {
            const firstInvalid = fields.find((f, i) => !results[i]);
            if (firstInvalid) firstInvalid.input.focus();
            announce('Revise os campos destacados.');
            return;
        }

        setLoading(true);

        const payload = {
            name: fields[0].input.value.trim(),
            email: fields[1].input.value.trim(),
            message: fields[2].input.value.trim(),
            website: (document.getElementById('website-honeypot') || {}).value || '',
            origin: window.location.href
        };

        // Contingência: cliente de e-mail se a URL do Apps Script não estiver configurada
        if (!CONTACT_WEBHOOK_URL) {
            openMailFallback(payload);
            setLoading(false);
            return;
        }

        const onSuccess = () => {
            resetFormState();
            announce('Mensagem enviada. Obrigado!');
            openModal();
        };

        try {
            const response = await fetch(CONTACT_WEBHOOK_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: JSON.stringify(payload)
            });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const result = await response.json();
            if (result.status && result.status !== 'success') {
                throw new Error(result.message || 'Falha ao registrar mensagem.');
            }
            onSuccess();
        } catch (err) {
            // Contingência no-cors (políticas estritas de redirecionamento do Google)
            try {
                await fetch(CONTACT_WEBHOOK_URL, {
                    method: 'POST',
                    mode: 'no-cors',
                    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                    body: JSON.stringify(payload)
                });
                onSuccess();
            } catch (fallbackErr) {
                announce('Não foi possível enviar. Abrindo seu aplicativo de e-mail.');
                openMailFallback(payload);
            }
        } finally {
            setLoading(false);
        }
    });
}
