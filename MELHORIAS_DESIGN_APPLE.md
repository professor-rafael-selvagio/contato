# Melhorias de Design — Padrão Apple (HIG)

**Projeto:** Portfólio & Contato — Prof. Esp. Rafael de Sena Selvagio
**Arquivos analisados:** [index.html](index.html), [src/styles/tokens.css](src/styles/tokens.css), [src/styles/main.css](src/styles/main.css), [src/scripts/main.js](src/scripts/main.js)
**Referência:** Apple Human Interface Guidelines (Foundations: Color, Typography, Layout, Materials, Motion, Accessibility, Writing, Icons / SF Symbols, Dark Mode)

> Este documento é um plano de melhorias. **Nenhum arquivo do site foi alterado.** Cada item traz o diagnóstico do estado atual, o princípio HIG aplicado e a proposta concreta (com trechos de CSS prontos para uso).

---

## 1. Resumo Executivo

O site já tem uma base sólida: tokens em CSS, tema claro/escuro, `prefers-reduced-motion`, `:focus-visible` e layout responsivo. O estilo atual, porém, segue uma estética **"cyber/terminal"** (grid tecnológico, brilhos verdes, rótulos em caixa-alta monoespaçada, bordas luminosas). O padrão Apple pede o oposto: **conteúdo em primeiro plano, menos "chrome", hierarquia tipográfica clara, materiais translúcidos discretos e movimento com propósito.**

### Prioridades

| # | Melhoria | Impacto | Esforço |
|---|---|---|---|
| P0 | Escala tipográfica com `clamp()` e fonte de sistema (SF Pro) | Alto | Baixo |
| P0 | Alvos de toque ≥ 44 × 44 pt | Alto | Baixo |
| P0 | Contraste mínimo WCAG AA em textos pequenos e *faint* | Alto | Baixo |
| P0 | Cores semânticas (system colors) no lugar de verde neon como cor primária | Alto | Médio |
| P1 | Reduzir o "ruído" decorativo (grid, glows, bordas luminosas) | Alto | Médio |
| P1 | Materiais: *vibrancy* real na topbar e nos cards | Médio | Baixo |
| P1 | Movimento: curvas e durações padrão Apple; remover *lift* exagerado | Médio | Baixo |
| P1 | Formulário no estilo *inset grouped* | Médio | Médio |
| P2 | Navegação: *segmented control* para filtros | Médio | Médio |
| P2 | Cards de projeto: banner → ícone de app (squircle) | Alto | Médio |
| P2 | Copywriting e rótulos (tom Apple: curto, direto, sem caixa-alta) | Médio | Baixo |
| P3 | Hero, microinterações e polimento final | Médio | Médio |

---

## 2. Princípios Apple Aplicados

1. **Clareza** — texto legível em qualquer tamanho, ícones precisos, ornamentos sutis.
2. **Deferência** — a interface ajuda a entender o conteúdo sem competir com ele.
3. **Profundidade** — camadas e movimento transmitem hierarquia e continuidade.

Em termos práticos para esta página: o **conteúdo** (nome, projetos, formulário) é o protagonista; brilho, grid e bordas coloridas são secundários.

---

## 3. Cor (HIG › Color / Dark Mode)

### Diagnóstico
- O verde `#10b981` / `#00f5a0` é usado como cor **primária, de destaque, de foco, de borda e de glow** ao mesmo tempo. Na HIG, a *accent color* deve ser **uma só** e reservada a ações interativas.
- `--c-text-faint: #64748b` sobre `#06090e` resulta em contraste ≈ 4,0:1 — **abaixo de AA (4,5:1)** para texto pequeno. Há muito texto `0.68rem–0.76rem` usando essa cor.
- `#00f5a0` (neon) sobre fundo escuro vibra visualmente e cansa; a Apple usa tons de sistema calibrados para cada modo.
- Cores de status e categoria (amarelo, azul, rosa, roxo) são usadas em banners de forma decorativa.

### Proposta

**3.1 Cor de destaque única (accent) + cores de sistema.** Adote uma paleta semântica inspirada nas *system colors* da Apple, mantendo o verde como identidade da marca, porém **só** em ações (botões primários, links, foco).

```css
:root {
  /* Accent (marca) — usado apenas em ações */
  --accent:        #30d158;   /* systemGreen dark */
  --accent-strong: #248a3d;   /* systemGreen light */

  /* Fundos em camadas (Dark Mode: elevated surfaces) */
  --bg-primary:   #000000;
  --bg-secondary: #1c1c1e;    /* grouped */
  --bg-tertiary:  #2c2c2e;    /* elevated */

  /* Texto semântico */
  --label:           rgba(255,255,255,0.92);
  --label-secondary: rgba(235,235,245,0.60);   /* ≥ 4,5:1 */
  --label-tertiary:  rgba(235,235,245,0.30);   /* apenas decorativo */

  /* Separadores finos (hairline) */
  --separator: rgba(84,84,88,0.65);
}

[data-theme="light"] {
  --accent: #248a3d;
  --bg-primary:   #f2f2f7;
  --bg-secondary: #ffffff;
  --bg-tertiary:  #ffffff;
  --label:           #000000;
  --label-secondary: rgba(60,60,67,0.60);
  --separator:       rgba(60,60,67,0.29);
}
```

**3.2 Dark Mode com superfícies elevadas.** Em vez de `#06090e` (azul-petróleo quase preto), use preto real (`#000`) como base e **degraus de cinza** para elevação (`#1c1c1e` → `#2c2c2e`). Isso é o comportamento nativo do iOS/macOS e reduz o aspecto "dashboard".

**3.3 Contraste.** Eleve `--c-text-faint` e `--c-text-muted` para atingir **≥ 4,5:1** em textos até 17 px e **≥ 3:1** em textos grandes e ícones. Valide com Accessibility Inspector / Lighthouse.

**3.4 Não depender só de cor.** Estados de erro/sucesso do formulário já têm texto, mas devem ganhar também **ícone + `aria-live`** (ver seção 12).

**3.5 Respeitar "Aumentar contraste".** Adicione:

```css
@media (prefers-contrast: more) {
  :root { --separator: rgba(255,255,255,0.5); --label-secondary: rgba(255,255,255,0.85); }
}
```

---

## 4. Tipografia (HIG › Typography)

### Diagnóstico
- Fonte principal **Manrope** + **JetBrains Mono** para rótulos. A Apple usa **SF Pro** (Text/Display) e reserva monoespaçada para código.
- Muitos rótulos em **caixa-alta com `letter-spacing` de 0.14–0.16em** (`.form-eyebrow`, `.section-eyebrow`, `.project-category-badge`). A HIG evita caixa-alta em excesso e *tracking* largo; prefere *Title Case* / *sentence case* e *tracking* levemente negativo em títulos grandes.
- Tamanhos em `rem` fixos, sem `clamp()`; vários textos em **0.68–0.76 rem (≈ 11–12 px)**, abaixo do mínimo recomendado de 11 pt e longe do corpo padrão de 17 pt.
- Pesos 800 em títulos (muito pesado frente ao padrão Apple: 600–700).

### Proposta

**4.1 Pilha de fontes SF Pro (com fallback).**

```css
:root {
  --font-text:    -apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", system-ui, sans-serif;
  --font-display: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", system-ui, sans-serif;
  --font-mono:    ui-monospace, "SF Mono", "JetBrains Mono", monospace;
}
```
- Mantenha **Inter** (ou Manrope) apenas como fallback para Windows/Android; em Apple, o sistema entrega SF Pro automaticamente, **sem baixar fonte** (menos peso, menos *FOUT*).
- Use JetBrains Mono **somente** para contadores/código, nunca para rótulos de interface.

**4.2 Escala baseada nos *Text Styles* da Apple.**

| Estilo | Tamanho | Peso | Uso no site |
|---|---|---|---|
| Large Title | `clamp(2rem, 4vw+1rem, 2.125rem)` (34 px) | 700 | Nome no hero (`.profile-name`) |
| Title 1 | 28 px | 700 | Títulos de seção |
| Title 2 | 22 px | 600 | Título do formulário / dos cards |
| Headline | 17 px | 600 | Título de projeto |
| Body | 17 px | 400 | Descrições |
| Callout | 16 px | 400 | Subtítulos |
| Subheadline | 15 px | 400 | Tags, metadados |
| Footnote | 13 px | 400 | Textos de apoio |
| Caption | 12 px | 400 | **Mínimo absoluto** |

```css
.profile-name   { font: 700 clamp(1.75rem, 1.2rem + 2vw, 2.125rem)/1.12 var(--font-display); letter-spacing: -0.022em; }
.section-title  { font: 700 1.75rem/1.14 var(--font-display); letter-spacing: -0.02em; }
.project-main-title { font: 600 1.0625rem/1.3 var(--font-text); letter-spacing: -0.01em; }
.project-description-text { font: 400 1.0625rem/1.47 var(--font-text); }
```

**4.3 Eliminar o "eyebrow em caixa-alta + mono".** Substitua por rótulo em *sentence case*, 13 px, peso 600, cor `--label-secondary`, sem *tracking* largo.

**4.4 Dynamic Type na web.** Garanta que todo tamanho use `rem` (já é o caso) e **teste com zoom do navegador a 200 %** e fonte aumentada nas configurações do sistema. Evite `px` em `line-height` e `height` de componentes de texto.

**4.5 Medida de leitura.** Limite parágrafos a **≈ 60–75 caracteres** (`max-width: 38rem`).

---

## 5. Layout, Espaçamento e Grade (HIG › Layout)

### Diagnóstico
- Espaçamentos variados (`10, 12, 14, 16, 20, 24, 26 px`), sem escala consistente.
- Grid de projetos `repeat(auto-fill, minmax(340px, 1fr))` — em telas de 375 px o card pode ultrapassar a largura útil com padding.
- Duas colunas "perfil | formulário" funcionam, mas o formulário (ação principal de conversão) compete visualmente com o perfil.
- `env(safe-area-inset-*)` não é tratado; em iPhone com *notch* / barra home a topbar e o rodapé podem colidir com áreas do sistema.

### Proposta

**5.1 Escala de espaçamento em múltiplos de 4/8.**

```css
:root { --s-1: 4px; --s-2: 8px; --s-3: 12px; --s-4: 16px; --s-5: 20px; --s-6: 24px; --s-8: 32px; --s-10: 40px; --s-12: 48px; --s-16: 64px; }
```

**5.2 Margens e *safe areas*.**

```css
.topbar-container,
.page-shell { padding-inline: max(20px, env(safe-area-inset-left), env(safe-area-inset-right)); }
.site-footer { padding-bottom: calc(24px + env(safe-area-inset-bottom)); }
```
No `<meta viewport>` já existe `viewport-fit=cover` — falta de fato **usar** os `env()`.

**5.3 Largura de conteúdo.** Container central com `max-width: 1120px` e *readable width* de ~680 px para blocos de texto.

**5.4 Grid de projetos adaptável.**

```css
.projects-grid-layout {
  display: grid;
  gap: var(--s-5);
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
}
```
O `min(100%, 300px)` evita *overflow* em telas pequenas.

**5.5 Hierarquia da página (de cima para baixo).**
1. Topbar (navegação mínima)
2. Hero (nome, função, 1 CTA principal)
3. Projetos (conteúdo principal)
4. Contato (formulário + canais)
5. Rodapé

Hoje "Contato" vem antes de "Projetos". Para um **portfólio**, o conteúdo de maior valor (projetos) deve ser o primeiro após o hero; o contato vira o fechamento natural da página (padrão Apple: informação → ação).

**5.6 Dupla coluna → coluna única em ≤ 834 px** (ponto de quebra do iPad portrait), não apenas em 600 px.

---

## 6. Materiais, Profundidade e Bordas (HIG › Materials)

### Diagnóstico
- Cards usam borda luminosa verde + `box-shadow` com *glow* + `backdrop-filter` de 18 px. O resultado é "neon", não "vidro".
- A topbar usa `blur(14px)`, mas com cor quase sólida: a translucidez **não é perceptível**.
- Sombras longas e escuras (`0 20px 45px -10px rgba(0,0,0,.65)`) pesam visualmente em dark mode.

### Proposta

**6.1 Materiais com saturação (estilo *regular/thick material*).**

```css
.topbar {
  background: color-mix(in srgb, var(--bg-primary) 72%, transparent);
  -webkit-backdrop-filter: saturate(180%) blur(20px);
          backdrop-filter: saturate(180%) blur(20px);
  border-bottom: 0.5px solid var(--separator);
}
```
- `saturate(180%) blur(20px)` é o "recipe" visual das barras do macOS/iOS.
- Use **hairline de 0,5 px** (`0.5px`) para separadores em telas Retina.

**6.2 Cards: elevação sutil em vez de glow.**

```css
.project-card-item {
  background: var(--bg-secondary);
  border: 0.5px solid var(--separator);
  border-radius: 20px;              /* continuous corner */
  box-shadow: 0 1px 2px rgba(0,0,0,.12), 0 8px 24px rgba(0,0,0,.10);
}
```
Remova `--shadow-card-hover` com `0 0 25px var(--c-green-glow)`.

**6.3 Raios consistentes (*continuous corners*).** Padronize **8 / 12 / 20 / 28 px**. Para ícones de app use `border-radius: 22.37%` (aproximação do *squircle*) ou `corner-shape: squircle` quando suportado.

**6.4 Reduzir o fundo decorativo.** O grid tecnológico (`.tech-grid`) e os 3 *ambient glows* devem ser **removidos ou reduzidos a um único gradiente radial muito sutil** (≤ 6 % de opacidade). Eles competem com o texto e custam GPU (`filter: blur` em elementos de 400 px).

---

## 7. Movimento (HIG › Motion)

### Diagnóstico
- Curva `cubic-bezier(0.16, 1, 0.3, 1)` (*easeOutExpo*) é boa, mas é aplicada a tudo, inclusive `transition: all`.
- Hover dos cards: `translateY(-5px)` + glow — mais "web 2020" que Apple. Em iOS/macOS o *feedback* de press é **escala sutil** (≈ 0.97) e mudança de fundo.
- Transição de tema: `0.25s ease` com `*` — pode causar *jank* em páginas grandes.

### Proposta

**7.1 Tokens de movimento.**

```css
:root {
  --ease-standard: cubic-bezier(0.25, 0.1, 0.25, 1);      /* UIKit default-like */
  --ease-spring:   cubic-bezier(0.32, 0.72, 0, 1);        /* sheet / push */
  --dur-fast: 120ms;  --dur-base: 220ms;  --dur-slow: 340ms;
}
```

**7.2 Feedback de toque (press) em vez de *lift*.**

```css
.btn-card-action:active,
.filter-chip:active,
.form-submit-btn:active { transform: scale(0.97); transition-duration: var(--dur-fast); }

@media (hover: hover) {
  .project-card-item:hover { transform: translateY(-2px); }   /* máx. 2 px */
}
```
- Hover só em dispositivos com ponteiro (`@media (hover: hover)`); em touch, use apenas `:active`.

**7.3 Trocar `transition: all` por propriedades explícitas** (`background-color, color, border-color, transform, opacity`).

**7.4 Entrada de conteúdo.** Revelar blocos com *fade + translateY(8px)* ao entrar na viewport (`IntersectionObserver`), 220–340 ms, **uma vez**, e **desativado** em `prefers-reduced-motion`.

**7.5 Modal como *sheet*.** O modal de confirmação deve entrar de baixo (`translateY(24px) → 0` + `opacity`) com `--ease-spring`, e fechar com *swipe-down* em mobile.

**7.6 Reduce Motion (manter e ampliar).** O CSS atual zera durações; complemente trocando transformações por *crossfade*:

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
  .project-card-item:hover { transform: none; }
}
```

---

## 8. Componentes

### 8.1 Barra superior (Navigation Bar)
**Hoje:** logo + nome longo ("Prof. Esp. Rafael de Sena Selvagio") + beacon + links + botão de tema + CTA. Em mobile o nome ocupa 2 linhas e pressiona os demais itens.
**Proposta:**
- Altura de **52 px** (desktop) / **44 px + safe area** (mobile), título em *Headline* (17/600).
- No mobile, mostrar **apenas** avatar + nome curto ("Rafael Selvagio") + botão de tema; o nome completo e os títulos acadêmicos ficam no hero.
- Beacon "Disponível" vira um **ponto de 8 px** ao lado do avatar com `aria-label="Disponível para contato"`.
- Ícone do tema em **SF Symbols-like** (`sun.max` / `moon`), traço 1.5–1.75 px, 22 px, área de toque **44 × 44**.

### 8.2 Filtros de categoria → *Segmented Control* / *Chips*
**Hoje:** 8 chips grandes (42 px) em múltiplas linhas, com contadores em mono.
**Proposta:**
- Dispor em **linha única com rolagem horizontal** (`overflow-x: auto; scroll-snap-type: x proximity; scrollbar-width: none`) — padrão de iOS para muitas categorias.
- Chip: altura **36 px** visual com área de toque **44 px** (padding invisível via `::before`), fundo `--bg-tertiary`, texto 15 px/500, selecionado = fundo `--accent` + texto branco.
- Remover o contador dos chips ou deixá-lo em `--label-secondary` (menos ruído).
- Adicionar `role="tablist"`/`aria-selected` (já existe) + navegação por **setas ← →** (roving tabindex).

### 8.3 Cards de projeto (como *App Store cards*)
**Hoje:** banner de 120 px com gradiente intenso + badge em caixa-alta + título + descrição + 4–7 tags + 2 botões.
**Proposta:**
- Substituir o banner gradiente por **ícone quadrado arredondado (64 × 64, squircle)** com o gradiente atual **dentro** do ícone, à esquerda do título — exatamente o layout de listagem da App Store.
- Hierarquia do card: **Ícone → Título (Headline) → Subtítulo/categoria (Subheadline, `label-secondary`) → Descrição (máx. 3 linhas, `-webkit-line-clamp: 3`) → Ações**.
- **Tags:** limitar a **3 visíveis** + "+N"; texto 13 px, fundo `--bg-tertiary`, sem borda.
- **Ações:** 1 botão primário preenchido ("Abrir") e 1 botão secundário em texto/ícone ("GitHub"). Hoje há dois botões de peso semelhante, o que dilui a decisão.
- Todo o cartão pode ser **clicável** (`<a>` envolvendo) com foco visível claro.
- Alturas iguais por linha (`grid-auto-rows: 1fr`) e ações alinhadas ao rodapé (`margin-top: auto`).

### 8.4 Botões
| Tipo | Especificação Apple-like |
|---|---|
| Primário (*filled*) | altura 50 px (grande) / 44 px (padrão), raio 12–14 px, fundo `--accent`, texto 17/600 |
| Secundário (*tinted*) | fundo `accent @ 14 %`, texto `--accent` |
| Terciário (*plain*) | só texto `--accent`, sem borda |
| Destrutivo | `systemRed` |

- Remover `letter-spacing: 0.04–0.05em` e caixa-alta do botão "Enviar Mensagem".
- Estado `:disabled` com `opacity: .4` e sem *pointer-events*.
- *Loading* mantém a largura (spinner substitui o ícone, texto vira "Enviando…").

### 8.5 Formulário (Inset Grouped List)
**Hoje:** campos individuais com ícone à esquerda, rótulo + "*obrigatório" em amarelo, borda colorida em foco.
**Proposta:**
- Agrupar os 3 campos em **um único bloco arredondado** (raio 12 px) com **separadores hairline** entre eles — padrão *inset grouped* do iOS.
- **Rótulos flutuantes ou placeholder claro**, sem ícone redundante; remover "*obrigatório" em cada campo e indicar **opcionalidade** apenas quando houver (padrão Apple: marque o que é opcional).
- Altura mínima de campo **44 px**; `textarea` com `min-height: 132px` e redimensionamento vertical.
- Tipos corretos para teclado móvel: `type="email" inputmode="email" autocapitalize="none" autocorrect="off" enterkeyhint="send"`; no nome, `autocomplete="name"` + `autocapitalize="words"`.
- **Foco:** anel de 3–4 px com `outline: 4px solid color-mix(in srgb, var(--accent) 35%, transparent)` — substitui o glow verde.
- **Validação:** só após o `blur` (nunca enquanto o usuário digita pela primeira vez); mensagem curta abaixo do campo com ícone e `aria-describedby`.
- Anunciar sucesso/erro com região `aria-live="polite"`.

### 8.6 Modal de confirmação
- Trocar para **sheet centralizada** com raio 20–28 px, fundo em material espesso e botão primário de **largura total**.
- Foco inicial no botão "Concluir" e **retorno do foco** ao botão de envio ao fechar; `aria-modal="true"` (já existe) + *focus trap*.
- Texto: "Mensagem enviada" / "Obrigado! Responderei em breve." (ver seção 10).

### 8.7 Rodapé
- Simplificar para uma linha em *Footnote* (13 px, `label-secondary`), com © e links essenciais. Remover repetição de cargo e slogan.

---

## 9. Ícones (HIG › Icons / SF Symbols)

### Diagnóstico
- Ícones SVG inline do estilo Feather (traço 2 px), com tamanhos variados e cores diversas por categoria.
- Alguns ícones são repetitivos (o mesmo "link externo" em todo botão).

### Proposta
- **Peso e tamanho consistentes:** traço 1.5–1.75 px, grade de 24 px, alinhados opticamente à linha de base do texto adjacente (`vertical-align: -0.125em`).
- **Preferir SF Symbols equivalentes** (se for aceitável o uso do app Symbols para exportar SVG): `sun.max`, `moon`, `arrow.up.right.square`, `paperplane`, `envelope`, `person.crop.circle`.
- **Ícone monocromático** (`currentColor`) por padrão; cor apenas quando carrega significado (erro, sucesso, accent).
- Todo ícone decorativo com `aria-hidden="true"`; ícones que são o único conteúdo de um botão ganham `aria-label`.

---

## 10. Escrita e Microcopy (HIG › Writing)

| Hoje | Proposta | Motivo |
|---|---|---|
| "Canal Direto" (eyebrow) | *remover* ou "Contato" | Menos rótulos decorativos |
| "Envie uma mensagem" | "Fale comigo" ou manter | Título curto, tom humano |
| "Tem um projeto, ideia, convite ou dúvida? Preencha os campos abaixo:" | "Conte sobre seu projeto, ideia ou dúvida." | Menos de 12 palavras |
| "Resposta rápida" (badge) | "Respondo em até 1 dia útil" | Específico e verificável |
| "*obrigatório" (3×) | Marcar só opcionais | Reduz ruído |
| "Enviar Mensagem" | "Enviar" | Verbos diretos |
| "Seus dados são protegidos e enviados diretamente ao meu e-mail." | "Usamos seus dados apenas para responder esta mensagem." | Linguagem de privacidade clara |
| "Acessar Aplicação" / "Acessar Projeto" / "Acessar Extensão" / "Página & Download" | **"Abrir"** (app web) · **"Baixar"** (download) · **"Código"** (repositório) | Consistência de rótulos |
| "Todos os Projetos" | "Todos" | Chips curtos |
| "Por favor, informe seu nome." | "Informe seu nome." | Sem "por favor" em erros |
| "Por favor, insira um endereço de e-mail válido." | "Use um e-mail válido, como nome@exemplo.com." | Mostra o formato esperado |

Regras gerais: *sentence case* nos títulos e botões; sem pontos de exclamação em UI; sem jargão técnico (ex.: "Serverless") na interface.

---

## 11. Modo Claro e Escuro (HIG › Dark Mode)

- **Dois temas, mesma hierarquia.** Verifique que cada elemento mantém a mesma relação de contraste nos dois modos (ver seção 3).
- **Respeitar o sistema por padrão** (já feito via `prefers-color-scheme`) e **oferecer 3 estados** no seletor: *Automático · Claro · Escuro*, com "Automático" como padrão e ícone que reflete o estado.
- **Light mode:** fundo `#f2f2f7`, cartões brancos, texto preto; sombra suave em vez de borda (cards "flutuam" levemente).
- **Dark mode:** fundo preto, cartões `#1c1c1e`; **sem sombras** (elevação via cor), apenas hairline.
- Imagens e avatar: adicionar `filter: brightness(.92)` no dark mode quando muito claras, e `color-scheme: light dark` no `<meta>` (hoje é `content="dark"` — corrigir para `light dark` para que *form controls* nativos e barras de rolagem acompanhem o tema).
- `meta[name="theme-color"]` com duas versões via `media`:

```html
<meta name="theme-color" media="(prefers-color-scheme: dark)"  content="#000000">
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#f2f2f7">
```

---

## 12. Acessibilidade (HIG › Accessibility)

### Checklist
- [ ] **Alvos de toque ≥ 44 × 44 px** (hoje: botão de tema 40, chips 42, botões de card ≈ 40).
- [ ] **Contraste AA** em todo texto (ver 3.3); AAA para corpo, se possível.
- [ ] **Ordem de leitura/tab** coerente com a nova hierarquia (Hero → Projetos → Contato).
- [ ] **Landmarks:** `<header>`, `<nav aria-label="Principal">`, `<main>`, `<section aria-labelledby>`, `<footer>` (conferir).
- [ ] **Skip link** "Pular para o conteúdo" como primeiro elemento focável.
- [ ] **Foco visível** padronizado (anel de 3–4 px) em *todos* os controles; nunca `outline: none` sem substituto.
- [ ] **Formulário:** `label` associado, `aria-invalid`, `aria-describedby` para erros, região `aria-live` para sucesso.
- [ ] **Modal:** *focus trap*, `Esc` fecha, foco retorna ao gatilho, `inert` no conteúdo de fundo.
- [ ] **Links externos:** indicar "(abre em nova aba)" via `aria-label` ou `<span class="sr-only">`.
- [ ] **Imagens:** `alt` descritivo no avatar (já existe); decorativas com `alt=""`.
- [ ] **Reduce Motion / Reduce Transparency:** oferecer fallback sólido para `backdrop-filter`:

```css
@media (prefers-reduced-transparency: reduce) {
  .topbar, .project-card-item { backdrop-filter: none; background: var(--bg-secondary); }
}
```
- [ ] **Zoom 200 %** sem perda de conteúdo ou rolagem horizontal.
- [ ] **VoiceOver:** testar no Safari/macOS e iOS (rotor de *Headings*, *Links* e *Form Controls*).
- [ ] **Idioma:** `<html lang="pt-BR">` (já existe) e `lang="en"` em termos em inglês longos.

---

## 13. Performance Percebida (Responsividade Apple)

- **Fontes:** usar fontes de sistema elimina duas requisições ao Google Fonts e o *layout shift*; se mantiver Manrope/Inter, usar `font-display: swap` + `preload` do peso principal.
- **Font Awesome:** o `<link>` de `all.min.css` (~75 KB + fontes) **não é necessário** (os ícones já são SVG inline). Remover.
- **Imagens:** `Rafael.jpeg` em `webp/avif` com `width`/`height` explícitos, `decoding="async"` e `fetchpriority="high"` apenas no avatar acima da dobra.
- **Efeitos caros:** `backdrop-filter` e `filter: blur` grandes ⇒ limitar a topbar e ao modal; remover dos 14 cards.
- **`content-visibility: auto`** nos cards abaixo da dobra para renderização mais rápida.
- **Cache-busting (`?v=2.x`):** automatizar (hash no build) em vez de editar manualmente.

---

## 14. Responsividade e Adaptação de Dispositivo (HIG › Layout / Platforms)

| Largura | Comportamento |
|---|---|
| ≤ 430 px (iPhone) | Coluna única; topbar compacta; filtros em rolagem horizontal; botões de card em largura total; CTA do formulário fixo no rodapé do formulário |
| 431–834 px (iPad portrait) | Coluna única, mas cards em 2 colunas |
| 835–1180 px (iPad landscape / laptop) | Hero + formulário lado a lado; cards em 2–3 colunas |
| ≥ 1181 px (desktop) | Container de 1120 px, cards em 3 colunas, hero com tipografia grande |

- Testar em **Safari iOS** (barra de endereço dinâmica ⇒ usar `100svh`/`dvh` em vez de `100vh`).
- Suportar **orientação paisagem** no iPhone (sem cortar o formulário atrás do teclado: `scroll-margin-block` e `scrollIntoView` no campo focado).
- `touch-action: manipulation` nos botões para eliminar atraso de 300 ms e zoom por duplo toque.

---

## 15. Branding sem Competir com o Sistema (HIG › Branding)

- O **verde** permanece como assinatura, mas **apenas** como *accent*. Removê-lo de bordas, sombras e fundos decorativos.
- Logotipo/avatar: usar **foto circular limpa** (sem anel luminoso), tamanho 36 px na topbar e 96–120 px no hero.
- *Tom de voz:* profissional, caloroso e direto — o título "Prof. Esp." fica no hero, não na barra.
- Cores dos projetos: manter **um tom por categoria** (ex.: macOS = azul, IA = roxo, eventos = laranja, docência = verde) usando as *system colors* (`systemBlue`, `systemPurple`, `systemOrange`, `systemGreen`) e aplicar **apenas no ícone** do card, nunca em um banner inteiro.

---

## 16. Roteiro de Implementação Sugerido

**Fase 1 — Fundamentos (1–2 h)**
1. Novos tokens de cor, tipografia, espaçamento, raios e movimento (`tokens.css`).
2. Fonte de sistema + remoção do Font Awesome e Google Fonts desnecessários.
3. Alvos de toque 44 px, contraste e foco visível.
4. `meta color-scheme` e `theme-color` por modo.

**Fase 2 — Componentes (2–3 h)**
5. Topbar com material translúcido e versão mobile compacta.
6. Filtros em rolagem horizontal.
7. Card de projeto no formato "App Store" (ícone squircle).
8. Botões primário/secundário/terciário.
9. Formulário *inset grouped* + validação acessível.

**Fase 3 — Estrutura e conteúdo (1–2 h)**
10. Reordenar: Hero → Projetos → Contato.
11. Reescrever microcopy conforme a seção 10.
12. Simplificar fundo decorativo e rodapé.

**Fase 4 — Polimento (1–2 h)**
13. Movimento: *press*, entrada com `IntersectionObserver`, modal como *sheet*.
14. Seletor de tema com 3 estados (Automático/Claro/Escuro).
15. Skip link, *focus trap*, `aria-live`.
16. Auditoria: Lighthouse (≥ 95 em Acessibilidade/Boas práticas), Accessibility Inspector, teste em iPhone/iPad/Mac.

---

## 17. Critérios de Aceite

- [ ] Nenhum texto com contraste abaixo de **4,5:1** (3:1 para ≥ 24 px).
- [ ] Todos os alvos interativos ≥ **44 × 44 px**.
- [ ] Nenhum tamanho de fonte < **12 px** (corpo ≥ 16–17 px).
- [ ] Uma única cor de destaque, usada só em ações e foco.
- [ ] Zero `transition: all`; zero *glow* colorido em estado de repouso.
- [ ] Funciona com **VoiceOver**, **teclado** e **zoom 200 %**.
- [ ] Respeita `prefers-color-scheme`, `prefers-reduced-motion`, `prefers-reduced-transparency` e `prefers-contrast`.
- [ ] Sem *layout shift* (CLS < 0,05) e LCP < 2,0 s em 4G.
- [ ] Lighthouse: Performance ≥ 90 · Acessibilidade ≥ 95 · Boas práticas ≥ 95 · SEO ≥ 95.

---

## 18. Referências

- Apple Human Interface Guidelines — Color, Dark Mode, Typography, Layout, Materials, Motion, Accessibility, Icons, SF Symbols, Writing, Branding
- WCAG 2.2 — níveis AA / AAA
- Fontes de sistema: `-apple-system`, `SF Pro Text`, `SF Pro Display`, `SF Mono`
