/**
 * =====================================================================
 * PORTFÓLIO & CONTATO — PROF. ESP. RAFAEL DE SENA SELVAGIO
 * BACKEND SERVERLESS GRATUITO (GOOGLE SHEETS + GMAIL)
 * =====================================================================
 * Como configurar em 1 minuto:
 *  1. Crie uma planilha nova no Google Sheets (ex: "Contatos do Portfólio").
 *  2. No menu superior, clique em: Extensões > Apps Script.
 *  3. Apague o código padrão e cole TODO este arquivo.
 *  4. Clique em Salvar (Ctrl+S ou Cmd+S).
 *  5. No menu de funções (ao lado de "Executar"), selecione `initialSetup`
 *     e clique em "Executar" (conceda as permissões da sua conta Google).
 *  6. No canto superior direito, clique em "Implantar" > "Nova implantação":
 *     - Clique na engrenagem e escolha "App da Web" (Web App).
 *     - Descrição: "Formulário de Contato Portfólio"
 *     - Executar como: "Eu (professor.rafael.selvagio@gmail.com)"
 *     - Quem pode acessar: "Qualquer pessoa" (Anyone) <-- IMPORTANTE!
 *  7. Clique em "Implantar", copie a "URL do app da Web" (termina com /exec)
 *     e cole na constante `CONTACT_WEBHOOK_URL` em `src/scripts/main.js`
 *     (ou envie aqui no chat para eu atualizar e fazer o push).
 * =====================================================================
 */

var CONFIG = {
  EMAIL_DESTINO: "professor.rafael.selvagio@gmail.com",
  NOME_ABA: "Mensagens Recebidas",
  ENVIAR_CONFIRMACAO_VISITANTE: true
};

/**
 * Cria e formata automaticamente a aba e os cabeçalhos da planilha
 */
function initialSetup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(CONFIG.NOME_ABA) || ss.getSheets()[0];
  sheet.setName(CONFIG.NOME_ABA);

  if (sheet.getLastRow() === 0) {
    var headers = [
      "Data e Hora",
      "Nome",
      "E-mail",
      "Mensagem",
      "Status do E-mail",
      "Origem / Dispositivo"
    ];
    sheet.appendRow(headers);

    var headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setBackground("#065f46");
    headerRange.setFontColor("#ffffff");
    headerRange.setFontWeight("bold");
    headerRange.setFontSize(11);
    headerRange.setHorizontalAlignment("center");
    headerRange.setVerticalAlignment("middle");
    sheet.setRowHeight(1, 36);
    sheet.setFrozenRows(1);

    var widths = [155, 200, 240, 420, 170, 220];
    for (var i = 0; i < widths.length; i++) {
      sheet.setColumnWidth(i + 1, widths[i]);
    }
  }
  return sheet;
}

/**
 * Recebe os envios POST do formulário do site (GitHub Pages)
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.tryLock(10000);

  try {
    var data = {};

    // Suporta JSON puro (text/plain) ou parâmetros de formulário
    if (e && e.postData && e.postData.contents) {
      try {
        data = JSON.parse(e.postData.contents);
      } catch (jsonErr) {
        data = e.parameter || {};
      }
    } else if (e && e.parameter) {
      data = e.parameter;
    }

    // Proteção anti-spam (Honeypot): se campo oculto vier preenchido por robô, ignora silenciosamente
    if (data.website && String(data.website).trim() !== "") {
      return jsonResponse({ status: "success", ignored: true });
    }

    var nome = String(data.name || "").trim();
    var email = String(data.email || data._replyto || "").trim();
    var mensagem = String(data.message || "").trim();
    var origem = String(data.origin || "Portfólio GitHub Pages").trim();

    if (!nome || !email || !mensagem) {
      return jsonResponse({
        status: "error",
        message: "Campos obrigatórios ausentes (nome, e-mail ou mensagem)."
      });
    }

    var timestamp = Utilities.formatDate(new Date(), "America/Sao_Paulo", "dd/MM/yyyy HH:mm:ss");
    var sheet = initialSetup();

    // 1. Dispara e-mail para você (com replyTo direto para o visitante)
    var statusEmail = "Enviado com sucesso";
    try {
      enviarEmailNotificacao(nome, email, mensagem, timestamp, origem);
    } catch (mailErr) {
      statusEmail = "Erro no envio: " + mailErr.message;
    }

    // 2. Opcional: envia cópia de confirmação elegante para quem entrou em contato
    if (CONFIG.ENVIAR_CONFIRMACAO_VISITANTE && isValidEmail(email)) {
      try {
        enviarEmailConfirmacaoVisitante(nome, email, mensagem);
      } catch ( visitErr ) {
        // Falha no auto-reply do visitante não impede o registro principal
      }
    }

    // 3. Registra na planilha do Google Sheets como backup permanente
    sheet.appendRow([
      timestamp,
      nome,
      email,
      mensagem,
      statusEmail,
      origem
    ]);

    var lastRow = sheet.getLastRow();
    sheet.getRange(lastRow, 1, 1, 6).setVerticalAlignment("top").setWrap(true);

    return jsonResponse({
      status: "success",
      message: "Mensagem registrada e enviada com sucesso!",
      timestamp: timestamp
    });

  } catch (err) {
    return jsonResponse({
      status: "error",
      message: err.toString()
    });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Endpoint GET para testar se o Web App está online no navegador
 */
function doGet() {
  return jsonResponse({
    status: "online",
    service: "Webhook de Contato — Prof. Esp. Rafael de Sena Selvagio"
  });
}

function enviarEmailNotificacao(nome, email, mensagem, timestamp, origem) {
  var assunto = "📬 Novo contato pelo Portfólio: " + nome;
  var mensagemHtml = [
    '<div style="font-family: system-ui, -apple-system, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">',
    '  <div style="background: #06090e; color: #ffffff; padding: 20px 24px; border-bottom: 3px solid #10b981;">',
    '    <h2 style="margin: 0; font-size: 18px;">Nova mensagem recebida pelo Portfólio</h2>',
    '    <p style="margin: 4px 0 0; color: #94a3b8; font-size: 13px;">Recebida em ' + escapeHtml(timestamp) + '</p>',
    '  </div>',
    '  <div style="padding: 24px; background: #ffffff; color: #0f172a;">',
    '    <p style="margin: 0 0 12px;"><strong>Nome:</strong> ' + escapeHtml(nome) + '</p>',
    '    <p style="margin: 0 0 16px;"><strong>E-mail:</strong> <a href="mailto:' + escapeHtml(email) + '" style="color: #059669;">' + escapeHtml(email) + '</a></p>',
    '    <div style="background: #f8fafc; border-left: 4px solid #10b981; padding: 16px; border-radius: 6px; white-space: pre-wrap; line-height: 1.6;">' + escapeHtml(mensagem) + '</div>',
    '    <p style="margin: 20px 0 0; font-size: 12px; color: #64748b;">Origem: ' + escapeHtml(origem) + ' • Basta clicar em <strong>Responder</strong> neste e-mail para falar diretamente com ' + escapeHtml(nome) + '.</p>',
    '  </div>',
    '</div>'
  ].join("\n");

  MailApp.sendEmail({
    to: CONFIG.EMAIL_DESTINO,
    replyTo: email,
    name: "Portfólio Rafael Selvagio",
    subject: assunto,
    body: "Nome: " + nome + "\nE-mail: " + email + "\nData: " + timestamp + "\n\nMensagem:\n" + mensagem,
    htmlBody: mensagemHtml
  });
}

function enviarEmailConfirmacaoVisitante(nome, email, mensagem) {
  var assunto = "Recebi sua mensagem! — Prof. Esp. Rafael de Sena Selvagio";
  var html = [
    '<div style="font-family: system-ui, -apple-system, sans-serif; max-width: 580px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">',
    '  <div style="background: #06090e; color: #ffffff; padding: 20px 24px; border-bottom: 3px solid #10b981;">',
    '    <h2 style="margin: 0; font-size: 18px;">Olá, ' + escapeHtml(nome) + '!</h2>',
    '  </div>',
    '  <div style="padding: 24px; background: #ffffff; color: #0f172a; line-height: 1.6;">',
    '    <p style="margin-top: 0;">Obrigado por entrar em contato! Recebi sua mensagem com sucesso e retornarei o mais breve possível.</p>',
    '    <p style="font-size: 13px; color: #475569; margin-bottom: 6px;"><strong>Resumo da mensagem enviada:</strong></p>',
    '    <div style="background: #f8fafc; border: 1px solid #e2e8f0; padding: 14px; border-radius: 6px; font-size: 14px; color: #334155; white-space: pre-wrap;">' + escapeHtml(mensagem) + '</div>',
    '    <p style="margin: 20px 0 0; font-size: 14px;">Atenciosamente,<br><strong>Prof. Esp. Rafael de Sena Selvagio</strong><br><span style="color: #64748b; font-size: 13px;">Instrutor de Formação Profissional &amp; Desenvolvedor</span></p>',
    '  </div>',
    '</div>'
  ].join("\n");

  MailApp.sendEmail({
    to: email,
    replyTo: CONFIG.EMAIL_DESTINO,
    name: "Prof. Esp. Rafael de Sena Selvagio",
    subject: assunto,
    body: "Olá, " + nome + "!\n\nObrigado pelo contato! Recebi sua mensagem e retornarei o mais breve possível.\n\nAtenciosamente,\nProf. Esp. Rafael de Sena Selvagio",
    htmlBody: html
  });
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
