// ==========================================================================
// 0. CONEXÃƒO SUPABASE E CONFIGURAÃ‡Ã•ES GERAIS
// ==========================================================================
const SUPABASE_URL = 'https://hhyvtehbsfoeuagwhklm.supabase.co';
const SUPABASE_KEY = 'sb_publishable_S9oWEYBafLstrVI2SJQ9uA_ijH5Ph9e';
const supabaseClient = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;

let clienteLogado = null;

// DICIONÃRIO DE MÃ“DULOS (O Painel CamaleÃ£o usa isso para montar as telas)
const TODOS_MODULOS = {
    "dashboard": { id: "dashboard-leads", icon: "fa-chart-pie", name: "Dashboard Leads" },
    "dashboard-agendamentos": { id: "dashboard-agendamentos", icon: "fa-chart-line", name: "Dash Agendamentos" },
    "inbox": { id: "inbox", icon: "fa-comments", name: "Atendimentos" },
    "crm": { id: "crm", icon: "fa-diagram-project", name: "CRM Visual" },
    "agenda": { id: "agenda", icon: "fa-calendar-check", name: "Agenda Inteligente" },
    "pedidos": { id: "pedidos", icon: "fa-motorcycle", name: "Delivery / Pedidos" },
    "cardapio": { id: "cardapio", icon: "fa-burger", name: "CardÃ¡pio" },
    "automations": { id: "automations", icon: "fa-wand-magic-sparkles", name: "AutomaÃ§Ãµes" },
    "management": { id: "management", icon: "fa-building-shield", name: "GestÃ£o Empresarial" },
    "settings": { id: "settings", icon: "fa-sliders", name: "ConfiguraÃ§Ãµes" }
};

// ==========================================================================
// 1. CHAVES DE ARMAZENAMENTO (LOCAL STORAGE)
// ==========================================================================
const SUPREME_STORAGE_KEYS = {
  whiteLabel: "supreme_whitelabel_config",
  backend: "supreme_backend_config",
  ai: "supreme_ai_config",
  sessao: "sessao_supreme_cliente"
};

// ==========================================================================
// 2. SUPREME DESIGN SYSTEM - COMPONENT FACTORY (VANILLA JS)
// ==========================================================================
const SupremeUI = {
    chatItem: function({ id, name, initials, preview, time, channel, status, unread, isActive }) {
        const activeClass = isActive ? 'active' : '';
        const unreadBadge = unread > 0 ? `<span class="badge status-open">${unread}</span>` : '';
        
        return `
            <button class="chat-item ${activeClass}" type="button" data-conversation-id="${id}">
                <div class="avatar">${initials}</div>
                <div class="chat-preview">
                    <h4><span>${name}</span><span class="chat-time">${time}</span></h4>
                    <p>${preview}</p>
                    <div class="chat-meta-line">
                        ${getChannelBadge(channel)}
                        <span class="badge status-${status}">${getStatusLabel(status)}</span>
                        ${unreadBadge}
                    </div>
                </div>
            </button>
        `;
    },

    chatMessage: function({ type, text, time }) {
        const msgClass = type === 'in' ? 'msg-in' : type === 'note' ? 'msg-note' : 'msg-out';
        const notePrefix = type === 'note' ? '<strong>Nota interna:</strong> ' : '';
        
        return `
            <div class="message ${msgClass}">
                ${notePrefix}${escapeHTML(text)}
                <span class="msg-time">${escapeHTML(time)}</span>
            </div>
        `;
    },

    kanbanCard: function({ id, title, company, value, probability }) {
        return `
            <article class="k-card" draggable="true" data-opportunity-id="${id}">
                <h4>${escapeHTML(title)}</h4>
                <p>${escapeHTML(company)}</p>
                <div class="k-card-footer">
                    <span>${formatCurrency(value)}</span>
                    <span>${probability}%</span>
                </div>
            </article>
        `;
    },

    automationCard: function({ id, name, description, icon, active }) {
        const btnClass = active ? 'btn-secondary' : 'btn-ghost';
        const toggleIcon = active ? 'fa-toggle-on' : 'fa-toggle-off';
        const statusText = active ? 'Ativa' : 'Inativa';

        return `
            <article class="automation-card">
                <div class="automation-icon"><i class="${icon}"></i></div>
                <h3>${escapeHTML(name)}</h3>
                <p>${escapeHTML(description)}</p>
                <button class="btn ${btnClass} full" type="button" data-toggle-automation="${id}">
                    <i class="fa-solid ${toggleIcon}"></i> ${statusText}
                </button>
            </article>
        `;
    }
};

// ==========================================================================
// 3. ESTADO GLOBAL DA APLICAÃ‡ÃƒO (STATE)
// ==========================================================================
const state = {
  activeModule: "",
  activeFilter: "all",
  activeConversationId: "conv-001",
  isInternalNote: false,
  uploadedLogoDataUrl: "",
  draggedOpportunityId: null,

  conversations: [
    {
      id: "conv-001", status: "open", assignedTo: "Ana Sales", lastAt: "09:42", unread: 2,
      contact: { name: "Mariana Costa", initials: "MC", company: "Costa Beauty Clinic", channel: "whatsapp", phone: "+55 11 98888-1200", tags: ["Lead quente", "AutomaÃ§Ã£o"], sentiment: "Positivo", value: 6800 },
      messages: [
        { type: "in", text: "OlÃ¡, vi a Supreme Tech no Instagram. Quero automatizar o atendimento.", time: "09:31" },
        { type: "out", text: "OlÃ¡, Mariana! Perfeito. Hoje vocÃªs recebem muitos leads?", time: "09:34" },
        { type: "in", text: "Sim, perdemos muitas por demora no retorno.", time: "09:42" }
      ]
    }
  ],

  opportunities: [
    { id: "opp-001", title: "AutomaÃ§Ã£o WhatsApp + IA", company: "Costa Beauty Clinic", value: 6800, stage: "Novo Lead", probability: 35, owner: "Ana Sales" },
    { id: "opp-002", title: "CRM para corretores", company: "Mendes ImÃ³veis", value: 9200, stage: "QualificaÃ§Ã£o", probability: 55, owner: "Bruno CX" }
  ],

  automations: [
    { id: "auto-001", name: "Novo lead WhatsApp", description: "Cria contato, aplica tag, envia saudaÃ§Ã£o e abre oportunidade no CRM.", icon: "fa-brands fa-whatsapp", active: true },
    { id: "auto-002", name: "Follow-up inteligente", description: "Detecta conversas sem resposta e agenda follow-up automÃ¡tico.", icon: "fa-solid fa-clock-rotate-left", active: true }
  ],

  contracts: [
    { client: "Costa Beauty Clinic", plan: "Automation Pro", status: "Em negociaÃ§Ã£o", mrr: 1890, due: "15/07/2026" }
  ]
};

// ==========================================================================
// 4. INICIALIZAÃ‡ÃƒO, LOGIN E EVENTOS
// ==========================================================================
document.addEventListener("DOMContentLoaded", bootSistemaCentral);

function initApp() {
  if (localStorage.getItem('supreme_active_area') !== 'client') return;
  const sessaoSalva = localStorage.getItem(SUPREME_STORAGE_KEYS.sessao);
  
  if (sessaoSalva) {
      iniciarSessao(JSON.parse(sessaoSalva));
  } else {
      document.getElementById('login-screen').style.display = 'flex';
      document.querySelector('.app-shell').style.display = 'none';
  }

  const loginForm = document.getElementById('login-form');
  if (loginForm) {
      loginForm.addEventListener('submit', realizarLogin);
  }
}

async function realizarLogin(e) {
    e.preventDefault();
    if (!supabaseClient) return showTechToast("Supabase nÃ£o configurado.", "error");

    const email = document.getElementById('email').value;
    const senha = document.getElementById('senha').value;
    const btn = e.target.querySelector('button');
    const textoOriginal = btn.innerText;
    
    btn.innerText = "Autenticando...";

    const { data: cliente, error } = await supabaseClient
        .from('clientes')
        .select('*')
        .eq('email', email)
        .eq('senha', senha)
        .single(); 

    btn.innerText = textoOriginal;

    if (cliente) {
        if (cliente.status === 'suspenso') {
            showTechToast("â›” Acesso Suspenso. Contate a administraÃ§Ã£o.", "error");
            return;
        }
        iniciarSessao(cliente);
    } else {
        document.getElementById('login-error').style.display = 'block';
    }
}

function iniciarSessao(dadosCliente) {
    clienteLogado = dadosCliente;
    localStorage.setItem(SUPREME_STORAGE_KEYS.sessao, JSON.stringify(dadosCliente));

    document.getElementById('login-screen').style.display = 'none';
    document.querySelector('.app-shell').style.display = 'flex';

    showTechToast(`Bem-vindo, ${clienteLogado.nome_empresa}!`, "success");

    loadSavedWhiteLabel(); 
    
    // O CORAÃ‡ÃƒO DO SISTEMA CAMALEÃƒO - Monta os menus baseados no DB
    renderSidebar(clienteLogado.segmento);

    bindEvents();
}

function fazerLogout() {
    clienteLogado = null;
    localStorage.removeItem(SUPREME_STORAGE_KEYS.sessao);
    document.querySelector('.app-shell').style.display = 'none';
    document.getElementById('login-screen').style.display = 'flex';
    document.getElementById('login-form').reset();
}

// --------------------------------------------------------------------------
// MOTOR DE RENDERIZAÃ‡ÃƒO DINÃ‚MICA DE MÃ“DULOS
// --------------------------------------------------------------------------
function renderSidebar(segmentosString) {
    const sidebarMenu = document.getElementById('dynamic-menu');
    if (!sidebarMenu) return;

    sidebarMenu.innerHTML = ''; 
    
    // Se o cliente nÃ£o tiver segmento salvo, usa um fallback seguro
    const modulosAtivos = (segmentosString || "dashboard,inbox,settings").split(',');

    let primeiroModuloAutorizado = null;

    modulosAtivos.forEach(modKey => {
        const chaveLimpa = modKey.trim();
        const configModulo = TODOS_MODULOS[chaveLimpa];

        if (configModulo) {
            // Guarda o ID do primeiro mÃ³dulo liberado para abrir a tela automaticamente
            if(!primeiroModuloAutorizado) {
                primeiroModuloAutorizado = configModulo.id;
            }

            // Desenha o botÃ£o na barra lateral
            sidebarMenu.innerHTML += `
                <button class="saas-btn" data-module="${configModulo.id}" title="${configModulo.name}" type="button">
                    <i class="fa-solid ${configModulo.icon}"></i>
                </button>
            `;
        }
    });

    // Adiciona evento de clique nos novos botÃµes gerados
    sidebarMenu.querySelectorAll('.saas-btn').forEach(btn => {
        btn.addEventListener('click', () => setActiveModule(btn.dataset.module));
    });

    // Navega para a primeira tela disponÃ­vel daquele cliente
    if (primeiroModuloAutorizado) {
        setActiveModule(primeiroModuloAutorizado);
    }
}

function setActiveModule(moduleName) {
    if(!moduleName) return;
    state.activeModule = moduleName;

    // 1. Atualiza cor do botÃ£o ativo no menu
    document.querySelectorAll(".saas-btn").forEach((button) => {
        button.classList.toggle("active", button.dataset.module === moduleName);
    });

    // 2. Trava de SeguranÃ§a: Esconde TODOS os painÃ©is
    document.querySelectorAll(".app-module").forEach((section) => {
        section.classList.remove("active");
    });

    // 3. Mostra apenas o painel solicitado
    const activeSection = document.getElementById(`module-${moduleName}`);
    if (activeSection) {
        activeSection.classList.add("active");
    }

    // 4. Executa a funÃ§Ã£o de renderizaÃ§Ã£o de dados especÃ­fica daquele mÃ³dulo
    if (moduleName === "dashboard-leads") renderDashboardLeads();
    if (moduleName === "dashboard-agendamentos") renderDashboardAgendamentos();
    if (moduleName === "crm") renderKanban();
    if (moduleName === "automations") renderAutomations();
    if (moduleName === "inbox") {
        renderConversations();
        renderActiveConversation();
    }
}

function bindEvents() {
  document.querySelectorAll("[data-module-open]").forEach((button) => {
    button.addEventListener("click", () => setActiveModule(button.dataset.moduleOpen));
  });

  const bindIfExists = (id, event, func) => { const el = document.getElementById(id); if(el) el.addEventListener(event, func); };

  bindIfExists("btn-refresh-dashboard", "click", () => { renderDashboardLeads(); showTechToast("Atualizado.", "info"); });
  bindIfExists("btn-refresh-agenda-dash", "click", () => { renderDashboardAgendamentos(); showTechToast("MÃ©tricas da agenda atualizadas.", "info"); });

  const searchInput = document.getElementById("conversation-search");
  if(searchInput) searchInput.addEventListener("input", () => renderConversations());

  document.querySelectorAll(".filter-btn[data-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      state.activeFilter = button.dataset.filter;
      document.querySelectorAll(".filter-btn").forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      renderConversations();
    });
  });

  const convList = document.getElementById("conversations-list");
  if(convList) {
      convList.addEventListener("click", (event) => {
        const chatItem = event.target.closest(".chat-item");
        if (!chatItem) return;
        state.activeConversationId = chatItem.dataset.conversationId;
        const conversation = getActiveConversation();
        if (conversation) conversation.unread = 0;
        renderConversations();
        renderActiveConversation();
      });
  }

  document.querySelectorAll(".macro-tag[data-macro]").forEach((button) => {
    button.addEventListener("click", () => insertMacro(button.dataset.macro));
  });

  const toggleNote = document.getElementById("toggle-note");
  if(toggleNote) toggleNote.addEventListener("change", toggleInternalNote);

  const btnSend = document.getElementById("btn-send");
  if(btnSend) btnSend.addEventListener("click", sendMessage);

  const msgInput = document.getElementById("msg-input");
  if(msgInput) {
      msgInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter" && !event.shiftKey) {
          event.preventDefault();
          sendMessage();
        }
      });
  }

  bindIfExists("btn-ai-suggestion", "click", applyAISuggestion);
  bindIfExists("btn-ai-summary", "click", generateAISummary);
  bindIfExists("btn-analyze-sentiment", "click", analyzeSentiment);
  bindIfExists("btn-resolve-conversation", "click", resolveConversation);
  bindIfExists("btn-new-conversation", "click", createMockConversation);
  bindIfExists("btn-add-opportunity", "click", createOpportunity);

  const kanbanBoard = document.getElementById("kanban-board");
  if (kanbanBoard) {
      kanbanBoard.addEventListener("dragstart", handleKanbanDragStart);
      kanbanBoard.addEventListener("dragover", handleKanbanDragOver);
      kanbanBoard.addEventListener("drop", handleKanbanDrop);
  }

  bindIfExists("btn-create-automation", "click", createAutomation);
  
  const autoGrid = document.getElementById("automation-grid");
  if(autoGrid) {
      autoGrid.addEventListener("click", (event) => {
        const button = event.target.closest("[data-toggle-automation]");
        if (!button) return;
        toggleAutomation(button.dataset.toggleAutomation);
      });
  }

  bindIfExists("btn-export-report", "click", () => showTechToast("RelatÃ³rio empresarial exportado com sucesso.", "success"));
  bindIfExists("wl-logo-file", "change", handleLogoUpload);
  bindIfExists("btn-apply-whitelabel", "click", applyWhiteLabel);
  bindIfExists("btn-save-backend", "click", saveBackendConfig);
  bindIfExists("btn-save-ai", "click", saveAIConfig);
  bindIfExists("btn-logout", "click", fazerLogout);
}

// ==========================================================================
// 5. FUNÃ‡Ã•ES DE RENDERIZAÃ‡ÃƒO DE DADOS (KPIs, CRM, Chat)
// ==========================================================================

function renderDashboardLeads() {
  const kpiLeads = document.getElementById("kpi-leads");
  if(!kpiLeads) return; 

  const leads = state.conversations.length + 12;
  const conversions = state.opportunities.filter((opportunity) => opportunity.stage === "Fechado").length;
  const active = state.conversations.filter((conversation) => conversation.status === "open").length;
  const revenue = state.opportunities
    .filter((opportunity) => opportunity.stage === "Fechado")
    .reduce((total, opportunity) => total + opportunity.value, 0);

  const efficiency = Math.min(98, 86 + active + conversions);
  const averageResponse = "3m 24s";

  setText("kpi-leads", String(leads));
  setText("kpi-conversions", String(conversions));
  setText("kpi-active", String(active));
  setText("kpi-response", averageResponse);
  setText("kpi-efficiency", `${efficiency}%`);
  setText("kpi-revenue", formatCurrency(revenue));
  setText("hero-score", `${efficiency}%`);
  setText("hero-ai", String(37 + active));

  const insights = [
    "Leads com intenÃ§Ã£o comercial alta aumentaram 18% nas Ãºltimas 24h.",
    "Tempo mÃ©dio de primeira resposta estÃ¡ dentro da meta premium.",
    "IA recomenda priorizar oportunidades acima de R$ 8.000 no pipeline."
  ];

  const insightsContainer = document.getElementById("dashboard-insights");
  if(insightsContainer) insightsContainer.innerHTML = insights.map((item) => `<li>${escapeHTML(item)}</li>`).join("");
}

function renderDashboardAgendamentos() {
    // Exemplo de injeÃ§Ã£o de dados simulados (No futuro virÃ¡ do n8n/banco)
    setText("kpi-consultas-hoje", "14");
    setText("kpi-consultas-confirmadas", "12");
    setText("kpi-consultas-canceladas", "2");
    setText("kpi-comparecimento", "88%");
}

function renderConversations() {
  const list = document.getElementById("conversations-list");
  if (!list) return;

  const searchInput = document.getElementById("conversation-search");
  const search = searchInput ? searchInput.value.trim().toLowerCase() : "";

  const filtered = state.conversations.filter((conversation) => {
    const matchesFilter = state.activeFilter === "all" || conversation.status === state.activeFilter;
    const searchable = [
      conversation.contact.name,
      conversation.contact.company,
      conversation.contact.phone,
      getLastMessage(conversation).text
    ].join(" ").toLowerCase();

    return matchesFilter && searchable.includes(search);
  });

  if (filtered.length === 0) {
    list.innerHTML = `<div class="empty-state"><i class="fa-solid fa-magnifying-glass"></i><p>Nenhuma conversa encontrada.</p></div>`;
    return;
  }

  list.innerHTML = filtered.map((conversation) => {
    return SupremeUI.chatItem({
      id: conversation.id,
      name: conversation.contact.name,
      initials: conversation.contact.initials,
      preview: getLastMessage(conversation).text,
      time: conversation.lastAt,
      channel: conversation.contact.channel,
      status: conversation.status,
      unread: conversation.unread,
      isActive: conversation.id === state.activeConversationId
    });
  }).join("");
}

function renderActiveConversation() {
  const conversation = getActiveConversation();
  if (!conversation) return;

  setText("active-contact-name", conversation.contact.name);
  setText("active-contact-meta", `${conversation.contact.company} â€¢ ${capitalize(conversation.contact.channel)} â€¢ ${conversation.assignedTo}`);

  const assignSelect = document.getElementById("assign-select");
  if (assignSelect) assignSelect.value = conversation.assignedTo;

  const history = document.getElementById("chat-history");
  if (history) {
      history.innerHTML = conversation.messages.map((message) => {
        return SupremeUI.chatMessage({
          type: message.type,
          text: message.text,
          time: message.time
        });
      }).join("");
      history.scrollTop = history.scrollHeight;
  }

  renderContactDetails(conversation);
}

function renderContactDetails(conversation) {
  setText("details-avatar", conversation.contact.initials);
  setText("details-name", conversation.contact.name);
  setText("details-company", conversation.contact.company);
  setText("details-channel", capitalize(conversation.contact.channel));
  setText("details-phone", conversation.contact.phone);
  setText("details-value", formatCurrency(conversation.contact.value));
  setText("details-sentiment", conversation.contact.sentiment);

  const tagsContainer = document.getElementById("details-tags");
  if (tagsContainer) {
      tagsContainer.innerHTML = conversation.contact.tags
        .map((tag) => `<span class="tag">${escapeHTML(tag)}</span>`).join("");
  }

  const summaryOutput = document.getElementById("ai-summary-output");
  if (summaryOutput && !summaryOutput.dataset.generated) {
    summaryOutput.textContent = "Gere um resumo automÃ¡tico para visualizar o contexto da conversa.";
  }
}

function sendMessage() {
  const input = document.getElementById("msg-input");
  if(!input) return;
  const text = input.value.trim();
  const conversation = getActiveConversation();

  if (!conversation) return showTechToast("Selecione uma conversa antes de enviar.", "error");
  if (!text) return showTechToast("Digite uma mensagem antes de enviar.", "error");

  const messageType = state.isInternalNote ? "note" : "out";

  conversation.messages.push({
    type: messageType,
    text,
    time: getCurrentTime()
  });
  conversation.lastAt = getCurrentTime();

  if (!state.isInternalNote && conversation.status === "pending") {
    conversation.status = "open";
  }

  input.value = "";
  renderConversations();
  renderActiveConversation();
  showTechToast(state.isInternalNote ? "Nota interna adicionada." : "Mensagem enviada com sucesso.", "success");
}

function insertMacro(text) {
  const input = document.getElementById("msg-input");
  if(!input) return;
  const separator = input.value.trim().length > 0 ? " " : "";
  input.value = `${input.value}${separator}${text}`;
  input.focus();
}

function toggleInternalNote() {
  const toggle = document.getElementById("toggle-note");
  if(!toggle) return;
  state.isInternalNote = toggle.checked;

  const inputArea = document.getElementById("input-area");
  const inputField = document.getElementById("msg-input");
  const sendIcon = document.querySelector("#btn-send i");

  if(inputArea) inputArea.classList.toggle("internal-note-mode", state.isInternalNote);
  if(inputField) inputField.placeholder = state.isInternalNote ? "Escreva uma nota interna para sua equipe..." : "Digite sua mensagem ao cliente...";
  if(sendIcon) sendIcon.className = state.isInternalNote ? "fa-solid fa-lock" : "fa-solid fa-paper-plane";
}

function applyAISuggestion() {
  const conversation = getActiveConversation();
  if (!conversation) return showTechToast("Selecione uma conversa para usar a IA.", "error");

  const suggestion = createAISuggestion(conversation);
  const input = document.getElementById("msg-input");
  if(input) {
      input.value = suggestion;
      input.focus();
  }
  showTechToast("SugestÃ£o de IA aplicada no campo de mensagem.", "info");
}

function createAISuggestion(conversation) {
  const value = conversation.contact.value;
  if (conversation.contact.sentiment === "Preocupado") {
    return "Entendo sua preocupaÃ§Ã£o. Para garantir seguranÃ§a, podemos configurar limites de resposta para a IA.";
  }
  if (value >= 8000) {
    return "Recomendo uma implantaÃ§Ã£o com CRM visual, automaÃ§Ãµes de follow-up e IA para qualificaÃ§Ã£o dos leads.";
  }
  return "Perfeito. Podemos estruturar uma soluÃ§Ã£o com atendimento integrado e automaÃ§Ãµes.";
}

function generateAISummary() {
  const conversation = getActiveConversation();
  if (!conversation) return showTechToast("Selecione uma conversa para resumir.", "error");

  const lastInbound = [...conversation.messages].reverse().find((message) => message.type === "in");
  const summary = `Resumo IA: ${conversation.contact.name} da empresa ${conversation.contact.company} tem interesse em automaÃ§Ã£o. Ãšltima msg: "${lastInbound ? lastInbound.text : ""}".`;

  const output = document.getElementById("ai-summary-output");
  if(output) {
      output.textContent = summary;
      output.dataset.generated = "true";
  }
  showTechToast("Resumo gerado pela IA.", "success");
}

function analyzeSentiment() {
  const conversation = getActiveConversation();
  if (!conversation) return showTechToast("Selecione uma conversa para analisar.", "error");

  const joinedMessages = conversation.messages.map((message) => message.text.toLowerCase()).join(" ");

  if (joinedMessages.includes("preocup") || joinedMessages.includes("demora") || joinedMessages.includes("perdemos")) {
    conversation.contact.sentiment = "Preocupado";
  } else if (joinedMessages.includes("Ã³timo") || joinedMessages.includes("excelente") || joinedMessages.includes("perfeito")) {
    conversation.contact.sentiment = "Positivo";
  } else {
    conversation.contact.sentiment = "Neutro";
  }

  renderActiveConversation();
  showTechToast(`Sentimento classificado como: ${conversation.contact.sentiment}.`, "info");
}

function resolveConversation() {
  const conversation = getActiveConversation();
  if (!conversation) return showTechToast("Selecione uma conversa para resolver.", "error");

  conversation.status = "resolved";
  conversation.unread = 0;

  renderConversations();
  renderActiveConversation();
  if(state.activeModule === "dashboard-leads") renderDashboardLeads();
  showTechToast("Atendimento marcado como resolvido.", "success");
}

function createMockConversation() {
  const id = `conv-${String(state.conversations.length + 1).padStart(3, "0")}`;
  const conversation = {
    id, status: "open", assignedTo: "IA Copilot", lastAt: getCurrentTime(), unread: 1,
    contact: { name: "Novo Lead Premium", initials: "NL", company: "Empresa Local", channel: "whatsapp", phone: "+55 11 90000-0000", tags: ["Novo Lead"], sentiment: "Neutro", value: 5200 },
    messages: [{ type: "in", text: "OlÃ¡, quero conhecer as soluÃ§Ãµes da Supreme Tech.", time: getCurrentTime() }]
  };

  state.conversations.unshift(conversation);
  state.activeConversationId = id;

  renderConversations();
  renderActiveConversation();
  if(state.activeModule === "dashboard-leads") renderDashboardLeads();
  showTechToast("Nova conversa criada para demonstraÃ§Ã£o.", "success");
}

function renderKanban() {
    const board = document.getElementById("kanban-board");
    if (!board) return;
    const stages = ["Novo Lead", "QualificaÃ§Ã£o", "Proposta", "Fechado"];

    board.innerHTML = stages.map(stage => {
        const stageOpps = state.opportunities.filter(opp => opp.stage === stage);
        const stageTotal = stageOpps.reduce((sum, opp) => sum + opp.value, 0);

        const cardsHTML = stageOpps.map(opp => 
            SupremeUI.kanbanCard({
                id: opp.id, title: opp.title, company: opp.company, value: opp.value, probability: opp.probability
            })
        ).join("");

        return `
            <section class="kanban-column" data-stage="${escapeHTML(stage)}">
                <header class="kanban-header">
                    <h3>${escapeHTML(stage)}</h3>
                    <span>${stageOpps.length} oportunidades â€¢ ${formatCurrency(stageTotal)}</span>
                </header>
                <div class="kanban-cards">
                    ${cardsHTML}
                </div>
            </section>
        `;
    }).join("");
}

function handleKanbanDragStart(event) {
  const card = event.target.closest(".k-card");
  if (!card) return;
  state.draggedOpportunityId = card.dataset.opportunityId;
  event.dataTransfer.effectAllowed = "move";
}

function handleKanbanDragOver(event) {
  const column = event.target.closest(".kanban-column");
  if (!column) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = "move";
}

function handleKanbanDrop(event) {
  const column = event.target.closest(".kanban-column");
  if (!column || !state.draggedOpportunityId) return;

  const opportunity = state.opportunities.find((item) => item.id === state.draggedOpportunityId);
  if (!opportunity) return;

  opportunity.stage = column.dataset.stage;
  if (opportunity.stage === "Fechado") {
    opportunity.probability = 100;
  }

  state.draggedOpportunityId = null;
  renderKanban();
  if(state.activeModule === "dashboard-leads") renderDashboardLeads();
  showTechToast(`Oportunidade movida para ${opportunity.stage}.`, "success");
}

function createOpportunity() {
  const id = `opp-${String(state.opportunities.length + 1).padStart(3, "0")}`;
  state.opportunities.unshift({
    id, title: "Nova soluÃ§Ã£o SaaS", company: "Lead Enterprise", value: 7500, stage: "Novo Lead", probability: 25, owner: "Ana Sales"
  });

  renderKanban();
  if(state.activeModule === "dashboard-leads") renderDashboardLeads();
  showTechToast("Nova oportunidade criada no CRM.", "success");
}

function renderAutomations() {
  const grid = document.getElementById("automation-grid");
  if(!grid) return;
  
  grid.innerHTML = state.automations.map((automation) => {
    return SupremeUI.automationCard({
        id: automation.id, name: automation.name, description: automation.description, icon: automation.icon, active: automation.active
    });
  }).join("");
}

function toggleAutomation(id) {
  const automation = state.automations.find((item) => item.id === id);
  if (!automation) return;

  automation.active = !automation.active;
  renderAutomations();
  showTechToast(`AutomaÃ§Ã£o ${automation.active ? "ativada" : "desativada"}.`, "info");
}

function createAutomation() {
  const id = `auto-${String(state.automations.length + 1).padStart(3, "0")}`;
  state.automations.push({
    id, name: "Webhook para CRM externo", description: "Envia eventos de conversa.", icon: "fa-solid fa-plug-circle-bolt", active: false
  });

  renderAutomations();
  showTechToast("Nova automaÃ§Ã£o criada.", "success");
}

// ==========================================================================
// 6. FUNÃ‡Ã•ES DE CONFIGURAÃ‡ÃƒO (WHITE-LABEL, BACKEND, IA)
// ==========================================================================

function handleLogoUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  const allowedTypes = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];
  if (!allowedTypes.includes(file.type)) {
    showTechToast("Formato invÃ¡lido. Use PNG, JPG, WEBP ou SVG.", "error");
    event.target.value = "";
    return;
  }

  if (file.size > 1024 * 1024) {
    showTechToast("A imagem deve ter no mÃ¡ximo 1MB.", "error");
    event.target.value = "";
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    state.uploadedLogoDataUrl = String(reader.result);
    const fileNameDisplay = document.getElementById("file-name-display");
    if(fileNameDisplay) fileNameDisplay.textContent = file.name;
    const clientLogo = document.getElementById("client-logo-sidebar");
    if(clientLogo) clientLogo.src = state.uploadedLogoDataUrl;
    showTechToast("Logomarca carregada. Clique em aplicar.", "info");
  };
  reader.onerror = () => showTechToast("Erro ao carregar.", "error");
  reader.readAsDataURL(file);
}

function applyWhiteLabel() {
  const bgInput = document.getElementById("wl-bg");
  const primaryInput = document.getElementById("wl-primary");
  const accentInput = document.getElementById("wl-accent");
  const logoInput = document.getElementById("wl-logo-url");

  if (!bgInput || !primaryInput || !accentInput) return;

  const bgColor = bgInput.value;
  const primaryColor = primaryInput.value;
  const accentColor = accentInput.value;
  const logoUrl = logoInput ? logoInput.value.trim() : '';

  const clientLogo = document.getElementById("client-logo-sidebar");
  let finalLogo = state.uploadedLogoDataUrl || (clientLogo ? clientLogo.src : '');

  if (logoUrl) {
    if (!isValidURL(logoUrl)) return showTechToast("URL invÃ¡lida.", "error");
    finalLogo = logoUrl;
  }

  document.documentElement.style.setProperty("--bg-dark", bgColor);
  document.documentElement.style.setProperty("--primary", primaryColor);
  document.documentElement.style.setProperty("--primary-strong", lightenHex(primaryColor, 22));
  document.documentElement.style.setProperty("--accent", accentColor);
  if(clientLogo) clientLogo.src = finalLogo;

  const config = { bgColor, primaryColor, accentColor, logoUrl: finalLogo };
  localStorage.setItem(SUPREME_STORAGE_KEYS.whiteLabel, JSON.stringify(config));
  showTechToast("Identidade visual aplicada com sucesso.", "success");
}

function loadSavedWhiteLabel() {
  const rawConfig = localStorage.getItem(SUPREME_STORAGE_KEYS.whiteLabel);
  if (!rawConfig) return;

  try {
    const config = JSON.parse(rawConfig);
    if (config.bgColor) { 
        document.documentElement.style.setProperty("--bg-dark", config.bgColor); 
        const bgInput = document.getElementById("wl-bg");
        if(bgInput) bgInput.value = config.bgColor; 
    }
    if (config.primaryColor) {
      document.documentElement.style.setProperty("--primary", config.primaryColor);
      document.documentElement.style.setProperty("--primary-strong", lightenHex(config.primaryColor, 22));
      const primInput = document.getElementById("wl-primary");
      if(primInput) primInput.value = config.primaryColor;
    }
    if (config.accentColor) { 
        document.documentElement.style.setProperty("--accent", config.accentColor); 
        const accInput = document.getElementById("wl-accent");
        if(accInput) accInput.value = config.accentColor; 
    }
    if (config.logoUrl) { 
        const clientLogo = document.getElementById("client-logo-sidebar");
        if(clientLogo) clientLogo.src = config.logoUrl; 
    }
  } catch {
    localStorage.removeItem(SUPREME_STORAGE_KEYS.whiteLabel);
  }
}

function saveBackendConfig() {
  const backendURL = document.getElementById("backend-url")?.value.trim() || '';
  const accountId = document.getElementById("chatwoot-account")?.value.trim() || '';

  if (backendURL && !isValidURL(backendURL)) return showTechToast("URL invÃ¡lida.", "error");

  const config = { backendURL, accountId };
  localStorage.setItem(SUPREME_STORAGE_KEYS.backend, JSON.stringify(config));
  showTechToast("ConexÃ£o segura salva.", "success");
}

function saveAIConfig() {
  const toneInput = document.getElementById("ai-tone");
  const autoSummaryInput = document.getElementById("ai-autosummary");
  if(!toneInput || !autoSummaryInput) return;

  localStorage.setItem(SUPREME_STORAGE_KEYS.ai, JSON.stringify({ tone: toneInput.value, autosummary: autoSummaryInput.value }));
  showTechToast("ConfiguraÃ§Ãµes de IA salvas.", "success");
}

// ==========================================================================
// 7. FUNÃ‡Ã•ES UTILITÃRIAS E FORMATADORES
// ==========================================================================

function getActiveConversation() { return state.conversations.find((c) => c.id === state.activeConversationId); }
function getLastMessage(c) { return c.messages[c.messages.length - 1] || { text: "", time: "" }; }
function getStatusLabel(s) { const labels = { open: "Aberto", pending: "Pendente", resolved: "Resolvido" }; return labels[s] || s; }

function getChannelBadge(channel) {
  const normalized = channel.toLowerCase();
  if (normalized === "whatsapp") return '<span class="badge whatsapp"><i class="fa-brands fa-whatsapp"></i> WhatsApp</span>';
  if (normalized === "instagram") return '<span class="badge instagram"><i class="fa-brands fa-instagram"></i> Instagram</span>';
  return '<span class="badge email"><i class="fa-solid fa-envelope"></i> E-mail</span>';
}

function showTechToast(message, type = "info") {
  let container = document.getElementById("tech-toast-container");
  if(!container) {
      container = document.createElement("div");
      container.id = "tech-toast-container";
      document.body.appendChild(container);
  }
  const toast = document.createElement("div");
  const normalizedType = ["success", "error", "info"].includes(type) ? type : "info";
  const iconClass = normalizedType === "success" ? "fa-circle-check" : normalizedType === "error" ? "fa-circle-xmark" : "fa-circle-info";

  toast.className = `tech-toast toast-${normalizedType}`;
  toast.innerHTML = `
      <div class="toast-icon"><i class="fa-solid ${iconClass}"></i></div>
      <div class="toast-body"><h4>${normalizedType === "success" ? "Sucesso" : normalizedType === "error" ? "AtenÃ§Ã£o" : "InformaÃ§Ã£o"}</h4><p>${message}</p></div>
      <div class="toast-progress"></div>
  `;
  container.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add("show"));
  window.setTimeout(() => { toast.classList.remove("show"); window.setTimeout(() => toast.remove(), 300); }, 4000);
}

function setText(id, text) { const el = document.getElementById(id); if (el) el.textContent = text; }
function escapeHTML(val) { return String(val).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;"); }
function formatCurrency(val) { return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(Number(val) || 0); }
function getCurrentTime() { return new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" }).format(new Date()); }
function capitalize(val) { const str = String(val || ""); if (!str) return ""; return str.charAt(0).toUpperCase() + str.slice(1); }
function isValidURL(val) { try { const url = new URL(val); return url.protocol === "http:" || url.protocol === "https:"; } catch { return false; } }
function lightenHex(hex, pct) {
  const norm = hex.replace("#", "");
  if (norm.length !== 6) return hex;
  const num = parseInt(norm, 16);
  const r = Math.min(255, (num >> 16) + Math.round(255 * (pct / 100)));
  const g = Math.min(255, ((num >> 8) & 255) + Math.round(255 * (pct / 100)));
  const b = Math.min(255, (num & 255) + Math.round(255 * (pct / 100)));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

// ==========================================================================
// 8. PERMISSÃ•ES, EQUIPE E AGENDA â€” NOVOS MÃ“DULOS
// ==========================================================================
// Arquitetura preparada para futura tabela `usuarios_equipe`:
//   id | cliente_id | nome | email | senha | perfil | permissoes (json) | criado_em
// O cliente_id sempre vem da conta master (clienteLogado.id) e Ã© herdado
// pelos funcionÃ¡rios, garantindo que todos enxerguem os dados da mesma conta.
// ==========================================================================

const EQUIPE_STORAGE_KEY = "supreme_usuarios_equipe";
const AGENDA_STORAGE_KEY = "supreme_agendamentos";

const TODAS_PERMISSOES = Object.keys(TODOS_MODULOS);

const PERMISSOES_PERFIL = {
  master:    TODAS_PERMISSOES.slice(),                                  // dono â€” tudo
  admin:     TODAS_PERMISSOES.slice(),                                  // admin â€” tudo (pode ser ajustado)
  atendente: ["inbox", "agenda", "crm", "dashboard"],                   // atendente padrÃ£o
};

let usuarioAtivo = null;   // funcionÃ¡rio (ou master) que estÃ¡ logado nesta sessÃ£o
let equipeCache = [];      // lista de funcionÃ¡rios da conta master
let editandoFuncId = null;
let editandoAgendaId = null;

// Estado da agenda
const agendaState = {
  view: "day",            // day | week | month
  cursor: new Date(),     // data de referÃªncia
  itens: [],
};

// ---------- PermissÃµes ----------
function obterPermissoesUsuario() {
  if (!usuarioAtivo) return TODAS_PERMISSOES.slice();
  if (usuarioAtivo.perfil === "master") return TODAS_PERMISSOES.slice();
  if (Array.isArray(usuarioAtivo.permissoes) && usuarioAtivo.permissoes.length) {
    return usuarioAtivo.permissoes.slice();
  }
  return PERMISSOES_PERFIL[usuarioAtivo.perfil] || ["dashboard"];
}

function temPermissao(modKey) {
  return obterPermissoesUsuario().includes(modKey);
}

// Filtra a sidebar respeitando as permissÃµes do usuÃ¡rio logado.
// Sobrescreve renderSidebar mantendo a assinatura original.
const _renderSidebarOriginal = renderSidebar;
renderSidebar = function(segmentosString) {
  const sidebarMenu = document.getElementById("dynamic-menu");
  if (!sidebarMenu) return;

  sidebarMenu.innerHTML = "";
  const modulosCliente = (segmentosString || "dashboard,inbox,settings").split(",").map(s => s.trim());
  const permitidos = obterPermissoesUsuario();
  const visiveis = modulosCliente.filter(m => permitidos.includes(m));

  let primeiro = null;
  visiveis.forEach(modKey => {
    const cfg = TODOS_MODULOS[modKey];
    if (!cfg) return;
    if (!primeiro) primeiro = cfg.id;
    sidebarMenu.innerHTML += `
      <button class="saas-btn" data-module="${cfg.id}" title="${cfg.name}" type="button">
        <i class="fa-solid ${cfg.icon}"></i>
      </button>`;
  });

  sidebarMenu.querySelectorAll(".saas-btn").forEach(btn => {
    btn.addEventListener("click", () => setActiveModuleSeguro(btn.dataset.module));
  });

  // chip do usuÃ¡rio
  const profile = document.querySelector(".saas-profile .avatar-sm");
  if (profile && usuarioAtivo) {
    const iniciais = (usuarioAtivo.nome || "ST").split(" ").map(p => p[0]).join("").slice(0,2).toUpperCase();
    profile.textContent = iniciais;
    profile.title = `${usuarioAtivo.nome} â€¢ ${usuarioAtivo.perfil}`;
    let chip = document.querySelector(".saas-profile .user-chip");
    if (!chip) {
      chip = document.createElement("span");
      chip.className = "user-chip";
      profile.parentElement.insertBefore(chip, profile.nextSibling);
    }
    chip.textContent = usuarioAtivo.perfil;
  }

  // Esconde elementos com data-requires-master se nÃ£o for master
  document.querySelectorAll("[data-requires-master]").forEach(el => {
    el.style.display = (usuarioAtivo && usuarioAtivo.perfil === "master") ? "" : "none";
  });

  if (primeiro) setActiveModuleSeguro(primeiro);
};

// Guard de rota: mapeia id de mÃ³dulo -> chave em TODOS_MODULOS
function chaveDoModulo(idOuChave) {
  if (TODOS_MODULOS[idOuChave]) return idOuChave;
  return Object.keys(TODOS_MODULOS).find(k => TODOS_MODULOS[k].id === idOuChave) || idOuChave;
}

function setActiveModuleSeguro(moduleId) {
  const chave = chaveDoModulo(moduleId);
  if (!temPermissao(chave)) {
    showTechToast("VocÃª nÃ£o tem permissÃ£o para acessar este mÃ³dulo.", "error");
    return;
  }
  setActiveModule(moduleId);

  // Render especÃ­fico dos novos mÃ³dulos
  if (moduleId === "agenda") renderAgenda();
  if (moduleId === "settings") renderEquipe();
}

// ---------- Login: extensÃ£o com fallback demo + sessÃ£o de funcionÃ¡rio ----------
const _iniciarSessaoOriginal = iniciarSessao;
iniciarSessao = function(dadosCliente) {
  // dadosCliente pode ser a conta master (clientes) ou um funcionÃ¡rio (usuarios_equipe)
  clienteLogado = dadosCliente.cliente_master || dadosCliente;
  usuarioAtivo = dadosCliente.usuario_equipe || {
    id: dadosCliente.id || "master",
    cliente_id: dadosCliente.id || "master",
    nome: dadosCliente.nome_empresa || dadosCliente.nome || "ProprietÃ¡rio",
    email: dadosCliente.email,
    perfil: "master",
    permissoes: TODAS_PERMISSOES.slice(),
  };

  localStorage.setItem(SUPREME_STORAGE_KEYS.sessao, JSON.stringify({
    ...clienteLogado,
    cliente_master: clienteLogado,
    usuario_equipe: usuarioAtivo,
  }));

  document.getElementById("login-screen").style.display = "none";
  document.querySelector(".app-shell").style.display = "flex";

  showTechToast(`Bem-vindo(a), ${usuarioAtivo.nome}!`, "success");

  loadSavedWhiteLabel();
  carregarEquipe();
  carregarAgenda();

  renderSidebar(clienteLogado.segmento || Object.keys(TODOS_MODULOS).join(","));
  bindEvents();
  bindEventsExtra();
};

// Fallback offline: se o Supabase nÃ£o autenticar, permite entrar como master demo.
const _realizarLoginOriginal = realizarLogin;
realizarLogin = async function(e) {
  e.preventDefault();
  const email = document.getElementById("email").value.trim();
  const senha = document.getElementById("senha").value;

  // 1) Tenta funcionÃ¡rio cadastrado localmente (futura tabela usuarios_equipe)
  const equipe = JSON.parse(localStorage.getItem(EQUIPE_STORAGE_KEY) || "[]");
  const funcionario = equipe.find(u => u.email === email && u.senha === senha);
  if (funcionario) {
    const master = JSON.parse(localStorage.getItem("supreme_cliente_master") || "null") || {
      id: funcionario.cliente_id, nome_empresa: "Conta Master", email: "master@local",
      segmento: Object.keys(TODOS_MODULOS).join(","),
    };
    return iniciarSessao({ cliente_master: master, usuario_equipe: funcionario });
  }

  // 2) Tenta Supabase (comportamento original)
  if (supabaseClient) {
    try {
      const { data: cliente } = await supabaseClient
        .from("clientes").select("*").eq("email", email).eq("senha", senha).single();
      if (cliente) {
        if (cliente.status === "suspenso") return showTechToast("â›” Acesso suspenso.", "error");
        localStorage.setItem("supreme_cliente_master", JSON.stringify(cliente));
        return iniciarSessao(cliente);
      }
    } catch (_) { /* segue p/ fallback */ }
  }

  // 3) Fallback demo (preview offline)
  if (email && senha.length >= 4) {
    const demo = {
      id: "demo-master", nome_empresa: "Conta Demo", email,
      segmento: Object.keys(TODOS_MODULOS).join(","),
    };
    localStorage.setItem("supreme_cliente_master", JSON.stringify(demo));
    showTechToast("Modo demo (sem backend) ativado.", "info");
    return iniciarSessao(demo);
  }

  document.getElementById("login-error").style.display = "block";
};

// ==========================================================================
// 9. EQUIPE â€” gestÃ£o de funcionÃ¡rios
// ==========================================================================
function carregarEquipe() {
  equipeCache = JSON.parse(localStorage.getItem(EQUIPE_STORAGE_KEY) || "[]");
}
function salvarEquipe() {
  localStorage.setItem(EQUIPE_STORAGE_KEY, JSON.stringify(equipeCache));
}

function renderEquipe() {
  const tbody = document.getElementById("equipe-table-body");
  if (!tbody) return;
  const items = equipeCache.filter(u => u.cliente_id === (clienteLogado?.id || "demo-master"));

  if (!items.length) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color: var(--text-muted); padding: 24px;">Nenhum funcionÃ¡rio cadastrado ainda.</td></tr>`;
    return;
  }

  tbody.innerHTML = items.map(u => {
    const perms = (u.permissoes || PERMISSOES_PERFIL[u.perfil] || []).slice(0, 5);
    const extras = (u.permissoes || []).length > 5 ? `<span class="mod-chip">+${(u.permissoes||[]).length - 5}</span>` : "";
    const chips = perms.map(p => `<span class="mod-chip">${TODOS_MODULOS[p]?.name || p}</span>`).join("") + extras;
    const isMaster = usuarioAtivo?.perfil === "master";
    return `
      <tr>
        <td><strong>${escapeHTML(u.nome)}</strong></td>
        <td>${escapeHTML(u.email)}</td>
        <td><span class="perfil-badge ${u.perfil}">${u.perfil}</span></td>
        <td>${chips || '<span style="color: var(--text-muted);">â€”</span>'}</td>
        <td>
          ${isMaster ? `
            <button class="btn-icon" type="button" data-editar-func="${u.id}" title="Editar"><i class="fa-solid fa-pen"></i></button>
            <button class="btn-icon danger" type="button" data-excluir-func="${u.id}" title="Excluir"><i class="fa-solid fa-trash"></i></button>
          ` : `<span style="color: var(--text-muted); font-size:0.78rem;">â€”</span>`}
        </td>
      </tr>`;
  }).join("");
}

function abrirModalFuncionario(funcId) {
  editandoFuncId = funcId || null;
  const titulo = document.getElementById("modal-funcionario-title");
  const btnDel = document.getElementById("btn-excluir-funcionario");

  // Monta checkboxes de permissÃµes
  const grid = document.getElementById("func-permissoes");
  grid.innerHTML = TODAS_PERMISSOES.map(k => `
    <label><input type="checkbox" data-perm="${k}"/> ${TODOS_MODULOS[k].name}</label>
  `).join("");

  if (funcId) {
    const u = equipeCache.find(x => x.id === funcId);
    if (!u) return;
    titulo.textContent = "Editar FuncionÃ¡rio";
    document.getElementById("func-id").value = u.id;
    document.getElementById("func-nome").value = u.nome;
    document.getElementById("func-email").value = u.email;
    document.getElementById("func-senha").value = u.senha;
    document.getElementById("func-perfil").value = u.perfil;
    const perms = u.permissoes || PERMISSOES_PERFIL[u.perfil] || [];
    grid.querySelectorAll("input[type=checkbox]").forEach(cb => { cb.checked = perms.includes(cb.dataset.perm); });
    btnDel.style.display = "";
  } else {
    titulo.textContent = "Adicionar FuncionÃ¡rio";
    document.getElementById("form-funcionario").reset();
    document.getElementById("func-id").value = "";
    document.getElementById("func-perfil").value = "atendente";
    PERMISSOES_PERFIL.atendente.forEach(p => {
      const cb = grid.querySelector(`input[data-perm="${p}"]`);
      if (cb) cb.checked = true;
    });
    btnDel.style.display = "none";
  }
  abrirModal("modal-funcionario");
}

function salvarFuncionario(e) {
  e.preventDefault();
  if (usuarioAtivo?.perfil !== "master") return showTechToast("Apenas o proprietÃ¡rio pode gerenciar a equipe.", "error");

  const nome = document.getElementById("func-nome").value.trim();
  const email = document.getElementById("func-email").value.trim();
  const senha = document.getElementById("func-senha").value;
  const perfil = document.getElementById("func-perfil").value;
  const permissoes = Array.from(document.querySelectorAll("#func-permissoes input[type=checkbox]:checked")).map(cb => cb.dataset.perm);

  if (editandoFuncId) {
    const u = equipeCache.find(x => x.id === editandoFuncId);
    if (u) Object.assign(u, { nome, email, senha, perfil, permissoes });
  } else {
    if (equipeCache.some(u => u.email === email)) return showTechToast("E-mail jÃ¡ cadastrado.", "error");
    equipeCache.push({
      id: `func-${Date.now()}`,
      cliente_id: clienteLogado?.id || "demo-master",
      nome, email, senha, perfil, permissoes,
      criado_em: new Date().toISOString(),
    });
  }
  salvarEquipe();
  renderEquipe();
  fecharModal("modal-funcionario");
  showTechToast("FuncionÃ¡rio salvo.", "success");
}

function excluirFuncionario() {
  if (!editandoFuncId) return;
  equipeCache = equipeCache.filter(u => u.id !== editandoFuncId);
  salvarEquipe();
  renderEquipe();
  fecharModal("modal-funcionario");
  showTechToast("FuncionÃ¡rio removido.", "info");
}

// ==========================================================================
// 10. AGENDA â€” visualizaÃ§Ãµes diÃ¡ria / semanal / mensal
// ==========================================================================
function carregarAgenda() {
  agendaState.itens = JSON.parse(localStorage.getItem(AGENDA_STORAGE_KEY) || "[]")
    .filter(a => a.cliente_id === (clienteLogado?.id || "demo-master"));
}
function salvarAgenda() {
  const todas = JSON.parse(localStorage.getItem(AGENDA_STORAGE_KEY) || "[]")
    .filter(a => a.cliente_id !== (clienteLogado?.id || "demo-master"));
  localStorage.setItem(AGENDA_STORAGE_KEY, JSON.stringify([...todas, ...agendaState.itens]));
}

function fmtDataISO(d) { return d.toISOString().slice(0,10); }
function startOfWeek(d) { const x = new Date(d); const dia = x.getDay(); x.setDate(x.getDate() - dia); x.setHours(0,0,0,0); return x; }
function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate()+n); return x; }
function mesNome(d) { return d.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }); }

function renderAgenda() {
  const container = document.getElementById("agenda-grid-container");
  const label = document.getElementById("agenda-period-label");
  if (!container) return;

  if (agendaState.view === "day") {
    label.textContent = agendaState.cursor.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });
    container.innerHTML = renderAgendaDay(agendaState.cursor);
  } else if (agendaState.view === "week") {
    const ini = startOfWeek(agendaState.cursor);
    const fim = addDays(ini, 6);
    label.textContent = `${ini.toLocaleDateString("pt-BR")} â€“ ${fim.toLocaleDateString("pt-BR")}`;
    container.innerHTML = renderAgendaWeek(ini);
  } else {
    label.textContent = mesNome(agendaState.cursor);
    container.innerHTML = renderAgendaMonth(agendaState.cursor);
  }

  container.querySelectorAll("[data-agenda-slot]").forEach(el => {
    el.addEventListener("click", (ev) => {
      if (ev.target.closest("[data-agenda-card]")) return;
      abrirModalAgendamento(null, el.dataset.agendaSlot, el.dataset.agendaHora);
    });
  });
  container.querySelectorAll("[data-agenda-card]").forEach(el => {
    el.addEventListener("click", () => abrirModalAgendamento(el.dataset.agendaCard));
  });
}

function renderAgendaDay(date) {
  const iso = fmtDataISO(date);
  let html = `<div class="agenda-day">`;
  for (let h = 7; h < 21; h++) {
    const hora = String(h).padStart(2,"0") + ":00";
    const itens = agendaState.itens.filter(a => a.data === iso && a.hora.startsWith(String(h).padStart(2,"0")));
    html += `<div class="slot-time">${hora}</div>`;
    html += `<div class="slot-body" data-agenda-slot="${iso}" data-agenda-hora="${hora}">`;
    html += itens.map(cardAgendamento).join("");
    html += `</div>`;
  }
  html += `</div>`;
  return html;
}

function renderAgendaWeek(ini) {
  const dias = ["Dom","Seg","Ter","Qua","Qui","Sex","SÃ¡b"];
  const hoje = fmtDataISO(new Date());
  let html = `<div class="agenda-week">`;
  html += `<div class="week-head first"></div>`;
  for (let i=0; i<7; i++) {
    const d = addDays(ini, i);
    const ehHoje = fmtDataISO(d) === hoje ? "today" : "";
    html += `<div class="week-head ${ehHoje}"><strong>${dias[i]}</strong><span>${String(d.getDate()).padStart(2,"0")}/${String(d.getMonth()+1).padStart(2,"0")}</span></div>`;
  }
  for (let h=7; h<21; h++) {
    const hora = String(h).padStart(2,"0") + ":00";
    html += `<div class="slot-time">${hora}</div>`;
    for (let i=0; i<7; i++) {
      const d = addDays(ini, i);
      const iso = fmtDataISO(d);
      const itens = agendaState.itens.filter(a => a.data === iso && a.hora.startsWith(String(h).padStart(2,"0")));
      html += `<div class="slot-cell" data-agenda-slot="${iso}" data-agenda-hora="${hora}">${itens.map(cardAgendamento).join("")}</div>`;
    }
  }
  html += `</div>`;
  return html;
}

function renderAgendaMonth(date) {
  const dias = ["Dom","Seg","Ter","Qua","Qui","Sex","SÃ¡b"];
  const primeiro = new Date(date.getFullYear(), date.getMonth(), 1);
  const inicio = addDays(primeiro, -primeiro.getDay());
  const hoje = fmtDataISO(new Date());

  let html = `<div class="agenda-month">`;
  dias.forEach(d => html += `<div class="month-head">${d}</div>`);
  for (let i=0; i<42; i++) {
    const d = addDays(inicio, i);
    const iso = fmtDataISO(d);
    const out = d.getMonth() !== date.getMonth() ? "out" : "";
    const ehHoje = iso === hoje ? "today" : "";
    const itens = agendaState.itens.filter(a => a.data === iso);
    const visiveis = itens.slice(0, 2).map(cardAgendamento).join("");
    const mais = itens.length > 2 ? `<span class="more-pill">+${itens.length-2} mais</span>` : "";
    html += `<div class="month-cell ${out} ${ehHoje}" data-agenda-slot="${iso}" data-agenda-hora="09:00">
      <span class="day-num">${d.getDate()}</span>${visiveis}${mais}
    </div>`;
  }
  html += `</div>`;
  return html;
}

function cardAgendamento(a) {
  return `<div class="agenda-card status-${a.status}" data-agenda-card="${a.id}">
    <strong>${escapeHTML(a.hora)} â€¢ ${escapeHTML(a.paciente)}</strong>
    <span>${escapeHTML(a.servico)} â€” ${escapeHTML(a.profissional)}</span>
  </div>`;
}

function abrirModalAgendamento(id, dataIso, hora) {
  editandoAgendaId = id || null;
  const titulo = document.getElementById("modal-agendamento-title");
  const btnDel = document.getElementById("btn-excluir-agendamento");
  const form = document.getElementById("form-agendamento");
  form.reset();

  if (id) {
    const a = agendaState.itens.find(x => x.id === id);
    if (!a) return;
    titulo.textContent = "Editar agendamento";
    document.getElementById("ag-id").value = a.id;
    document.getElementById("ag-data").value = a.data;
    document.getElementById("ag-hora").value = a.hora;
    document.getElementById("ag-duracao").value = a.duracao;
    document.getElementById("ag-paciente").value = a.paciente;
    document.getElementById("ag-telefone").value = a.telefone || "";
    document.getElementById("ag-servico").value = a.servico;
    document.getElementById("ag-profissional").value = a.profissional;
    document.getElementById("ag-status").value = a.status;
    document.getElementById("ag-observacoes").value = a.observacoes || "";
    btnDel.style.display = "";
  } else {
    titulo.textContent = "Novo agendamento";
    document.getElementById("ag-data").value = dataIso || fmtDataISO(new Date());
    document.getElementById("ag-hora").value = hora || "09:00";
    document.getElementById("ag-duracao").value = 30;
    document.getElementById("ag-status").value = "pendente";
    btnDel.style.display = "none";
  }
  abrirModal("modal-agendamento");
}

function salvarAgendamento(e) {
  e.preventDefault();
  const payload = {
    data: document.getElementById("ag-data").value,
    hora: document.getElementById("ag-hora").value,
    duracao: Number(document.getElementById("ag-duracao").value) || 30,
    paciente: document.getElementById("ag-paciente").value.trim(),
    telefone: document.getElementById("ag-telefone").value.trim(),
    servico: document.getElementById("ag-servico").value.trim(),
    profissional: document.getElementById("ag-profissional").value.trim(),
    status: document.getElementById("ag-status").value,
    observacoes: document.getElementById("ag-observacoes").value.trim(),
    cliente_id: clienteLogado?.id || "demo-master",
  };

  if (editandoAgendaId) {
    const a = agendaState.itens.find(x => x.id === editandoAgendaId);
    if (a) Object.assign(a, payload);
  } else {
    agendaState.itens.push({ id: `ag-${Date.now()}`, ...payload });
  }
  salvarAgenda();
  renderAgenda();
  fecharModal("modal-agendamento");
  showTechToast("Agendamento salvo.", "success");
}

function excluirAgendamento() {
  if (!editandoAgendaId) return;
  agendaState.itens = agendaState.itens.filter(a => a.id !== editandoAgendaId);
  salvarAgenda();
  renderAgenda();
  fecharModal("modal-agendamento");
  showTechToast("Agendamento removido.", "info");
}

// ==========================================================================
// 11. MODAIS â€” abrir/fechar genÃ©rico
// ==========================================================================
function abrirModal(id) {
  const m = document.getElementById(id);
  if (!m) return;
  m.classList.add("open");
  m.setAttribute("aria-hidden", "false");
}
function fecharModal(id) {
  const m = document.getElementById(id);
  if (!m) return;
  m.classList.remove("open");
  m.setAttribute("aria-hidden", "true");
}

// ==========================================================================
// 12. BINDING DE EVENTOS EXTRA (agenda + equipe + modais)
// ==========================================================================
function bindEventsExtra() {
  // Modal close
  document.querySelectorAll("[data-close-modal]").forEach(el => {
    el.addEventListener("click", () => fecharModal(el.dataset.closeModal));
  });

  // Agenda
  document.querySelectorAll("[data-agenda-view]").forEach(btn => {
    btn.addEventListener("click", () => {
      agendaState.view = btn.dataset.agendaView;
      document.querySelectorAll("[data-agenda-view]").forEach(b => b.classList.toggle("active", b === btn));
      renderAgenda();
    });
  });
  const prev = document.getElementById("btn-agenda-prev");
  const next = document.getElementById("btn-agenda-next");
  const today = document.getElementById("btn-agenda-today");
  const novo = document.getElementById("btn-novo-agendamento");
  if (prev) prev.addEventListener("click", () => { agendaCursorMove(-1); });
  if (next) next.addEventListener("click", () => { agendaCursorMove(1); });
  if (today) today.addEventListener("click", () => { agendaState.cursor = new Date(); renderAgenda(); });
  if (novo) novo.addEventListener("click", () => abrirModalAgendamento());

  const formAg = document.getElementById("form-agendamento");
  if (formAg) formAg.addEventListener("submit", salvarAgendamento);
  const btnDelAg = document.getElementById("btn-excluir-agendamento");
  if (btnDelAg) btnDelAg.addEventListener("click", excluirAgendamento);

  // Equipe
  const btnAddFunc = document.getElementById("btn-adicionar-funcionario");
  if (btnAddFunc) btnAddFunc.addEventListener("click", () => abrirModalFuncionario());

  const formFunc = document.getElementById("form-funcionario");
  if (formFunc) formFunc.addEventListener("submit", salvarFuncionario);
  const btnDelFunc = document.getElementById("btn-excluir-funcionario");
  if (btnDelFunc) btnDelFunc.addEventListener("click", excluirFuncionario);

  const equipeBody = document.getElementById("equipe-table-body");
  if (equipeBody) {
    equipeBody.addEventListener("click", (e) => {
      const ed = e.target.closest("[data-editar-func]");
      const ex = e.target.closest("[data-excluir-func]");
      if (ed) abrirModalFuncionario(ed.dataset.editarFunc);
      if (ex) {
        editandoFuncId = ex.dataset.excluirFunc;
        excluirFuncionario();
      }
    });
  }

  // Quando o perfil padrÃ£o muda no modal de funcionÃ¡rio, prÃ©-marca permissÃµes sugeridas
  const selPerfil = document.getElementById("func-perfil");
  if (selPerfil) {
    selPerfil.addEventListener("change", () => {
      if (editandoFuncId) return; // nÃ£o sobrescreve ediÃ§Ã£o
      const perms = PERMISSOES_PERFIL[selPerfil.value] || [];
      document.querySelectorAll("#func-permissoes input[type=checkbox]").forEach(cb => {
        cb.checked = perms.includes(cb.dataset.perm);
      });
    });
  }
}

function agendaCursorMove(direcao) {
  const c = agendaState.cursor;
  if (agendaState.view === "day") c.setDate(c.getDate() + direcao);
  else if (agendaState.view === "week") c.setDate(c.getDate() + direcao*7);
  else c.setMonth(c.getMonth() + direcao);
  agendaState.cursor = new Date(c);
  renderAgenda();
}
app.JS

// ========================================================================== 
// ADMIN MASTER CONSOLIDADO
// ========================================================================== 
// ==========================================================================
// 1. CONEXÃƒO COM O BANCO DE DADOS (SUPABASE)
// O coraÃ§Ã£o do sistema. O Admin e o Cliente leem daqui.
// ==========================================================================
let clientesReais = [];

// ==========================================================================
// 2. MOTOR DE NOTIFICAÃ‡Ã•ES (TOAST)
// ==========================================================================
function mostrarToast(mensagem, tipo = 'success') {
    let container = document.getElementById('toast-container');
    if(!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast-msg ${tipo}`;
    toast.innerHTML = mensagem;
    container.appendChild(toast);
    
    // AnimaÃ§Ã£o de entrada e saÃ­da
    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 400); // Remove do HTML depois de sumir
    }, 3500); // Fica na tela por 3.5 segundos
}

// ==========================================================================
// 3. MEMÃ“RIA DE SESSÃƒO DO ADMIN MASTER
// ==========================================================================
function bootAdminMaster() {
    if (localStorage.getItem('supreme_active_area') !== 'admin') return;
    document.body.className = 'admin-mode';
    document.getElementById('portal-screen').style.display = 'none';
    document.getElementById('client-app').style.display = 'none';
    document.getElementById('admin-app').style.display = 'block';
    if(localStorage.getItem('admin_supreme_logado') === 'true') {
        document.getElementById('login-admin').style.display = 'none';
        document.getElementById('admin-panel').style.display = 'flex';
        carregarTabelaDoBanco();
    } else {
        document.getElementById('login-admin').style.display = 'flex';
        document.getElementById('admin-panel').style.display = 'none';
    }
}

// LOGIN MASTER
async function entrarAdmin(e) {
    e.preventDefault();
    const senha = document.getElementById('admin-senha').value;
    
    // Senha Mestra (Hardcoded conforme sua arquitetura de seguranÃ§a atual)
    if(senha === '69227100Jp@') { 
        localStorage.setItem('admin_supreme_logado', 'true'); 
        document.getElementById('login-admin').style.display = 'none';
        document.getElementById('admin-panel').style.display = 'flex';
        await carregarTabelaDoBanco();
        mostrarToast('ðŸ‘‹ Bem-vindo de volta, Master!', 'success'); 
    } else {
        document.getElementById('erro-login').style.display = 'block';
    }
}

function sairAdmin() {
    localStorage.removeItem('admin_supreme_logado'); 
    document.getElementById('admin-panel').style.display = 'none';
    document.getElementById('login-admin').style.display = 'flex';
    document.getElementById('form-login').reset();
    document.getElementById('erro-login').style.display = 'none';
}

function navegarAdmin(idSecao, elementoMenu) {
    document.querySelectorAll('.menu-item').forEach(m => m.classList.remove('active'));
    elementoMenu.classList.add('active');
    document.querySelectorAll('.section-panel').forEach(s => s.classList.remove('active'));
    document.getElementById(idSecao).classList.add('active');
}

// ==========================================================================
// 4. BUSCAR DADOS E ATUALIZAR O FINANCEIRO (DASHBOARD)
// ==========================================================================
async function carregarTabelaDoBanco() {
    const tbody = document.getElementById('tabela-clientes');
    if(!tbody) return;
    tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;">Buscando dados no servidor...</td></tr>';

    const { data: clientes, error } = await supabaseClient
        .from('clientes')
        .select('*')
        .order('id', { ascending: false }); 

    if (error) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; color:red;">Erro ao buscar clientes.</td></tr>';
        return;
    }

    clientesReais = clientes;
    renderizarTabela();
    atualizarDashboard(); 
}

// INTELIGÃŠNCIA DO DASHBOARD (MRR)
function atualizarDashboard() {
    let ativos = 0;
    let suspensos = 0;
    let receitaMensal = 0;

    clientesReais.forEach(c => {
        let statusAtual = c.status || 'ativo';
        if (statusAtual === 'ativo') {
            ativos++;
            receitaMensal += Number(c.valor_mensalidade) || 0; 
        } else {
            suspensos++;
        }
    });

    const statValues = document.querySelectorAll('.stat-card .value');
    if(statValues.length >= 3) {
        statValues[0].innerText = ativos;
        statValues[1].innerText = suspensos;
        statValues[2].innerText = `R$ ${receitaMensal.toFixed(2).replace('.', ',')}`;
    }
}

// ==========================================================================
// 5. RENDERIZAR A TABELA GERAL DE CLIENTES
// ==========================================================================
function renderizarTabela() {
    const buscaEl = document.getElementById('busca-cliente');
    const termoBusca = buscaEl ? buscaEl.value.toLowerCase() : '';
    const tbody = document.getElementById('tabela-clientes');
    if(!tbody) return;
    tbody.innerHTML = ''; 

    // A MÃGICA DO FILTRO: Verifica nome, email ou instÃ¢ncia
    const clientesFiltrados = clientesReais.filter(c => 
        (c.nome_empresa && c.nome_empresa.toLowerCase().includes(termoBusca)) || 
        (c.email && c.email.toLowerCase().includes(termoBusca)) || 
        (c.nome_instancia && c.nome_instancia.toLowerCase().includes(termoBusca))
    );

    if (clientesFiltrados.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;">Nenhum cliente encontrado.</td></tr>';
        return;
    }

    clientesFiltrados.forEach(c => {
        let statusAtual = c.status || 'ativo'; 
        let badge = statusAtual === 'ativo' ? '<span class="badge badge-active">ðŸŸ¢ ATIVO</span>' : '<span class="badge badge-suspended">ðŸ”´ SUSPENSO</span>';
        let botaoAcao = statusAtual === 'ativo' ? `<button class="btn-action suspend" onclick="mudarStatus(${c.id}, 'suspenso')">Cortar Acesso</button>` : `<button class="btn-action reactivate" onclick="mudarStatus(${c.id}, 'ativo')">Reativar Conta</button>`;
        let nomeInstancia = c.nome_instancia ? c.nome_instancia : '<span style="color:gray;">N/A</span>';

        tbody.innerHTML += `
            <tr>
                <td style="color: var(--primary);">#${c.id}</td>
                <td style="color: #fff; font-weight: bold;">${c.nome_empresa}</td>
                <td style="color: var(--text-muted); font-size: 12px;">${c.email}</td>
                <td style="color: #00d2ff; font-family: monospace;">${nomeInstancia}</td>
                <td style="text-transform: capitalize;">${c.segmento}</td>
                <td style="text-transform: capitalize;">${c.plano}</td>
                <td>${badge}</td>
                <td>
                    ${botaoAcao}
                    <button class="btn-action" style="margin-left: 5px;" onclick="alert('Senha do cliente: ${c.senha}')" title="Ver Senha">ðŸ”‘</button>
                    <button class="btn-action" style="margin-left: 5px; color: #ffc107; border-color: #ffc107;" onclick="abrirModalEdicao(${c.id})" title="Editar">âœï¸</button>
                    <button class="btn-action" style="margin-left: 5px; color: var(--danger); border-color: var(--danger);" onclick="excluirCliente(${c.id})" title="Excluir">ðŸ—‘ï¸</button>
                </td>
            </tr>
        `;
    });
}

// CORTAR OU REATIVAR ACESSO (O cliente perde acesso ao Painel CamaleÃ£o na hora)
async function mudarStatus(id, novoStatus) {
    const confirmacao = confirm(`Tem certeza que deseja mudar o status do cliente #${id} para ${novoStatus.toUpperCase()}?`);
    if(confirmacao) {
        const { error } = await supabaseClient
            .from('clientes')
            .update({ status: novoStatus })
            .eq('id', id);

        if (error) {
            alert("Erro ao atualizar o status no servidor.");
        } else {
            await carregarTabelaDoBanco(); 
        }
    }
}

// ... (mantenha as configuraÃ§Ãµes de topo, login e tabela iguais) ...

// ==========================================================================
// 6. CADASTRO UNIFICADO DE EMPRESAS (COM ESCOLHA DE MÃ“DULOS)
// ==========================================================================
async function cadastrarCliente(e) {
    e.preventDefault();
    const form = e.target;
    const formData = new FormData(form);
    const dados = Object.fromEntries(formData.entries());

    // CAPTURA OS MÃ“DULOS SELECIONADOS NO CHECKBOX
    const modulosCheckbox = form.querySelectorAll('input[name="modulos_selecionados"]:checked');
    const modulosArray = Array.from(modulosCheckbox).map(cb => cb.value);
    const modulosString = modulosArray.join(','); // Ex: "dashboard,inbox,agenda"

    if (modulosArray.length === 0) {
        alert("Selecione pelo menos um mÃ³dulo (ex: Dashboard) para o cliente.");
        return;
    }

    const btnSubmit = form.querySelector('button[type="submit"]');
    const txtOriginal = btnSubmit.innerText;
    btnSubmit.innerText = "Criando no Servidor...";

    const { data: novoCliente, error: erroCliente } = await supabaseClient
        .from('clientes')
        .insert([{ 
            nome_empresa: dados.nome_empresa, 
            email: dados.email_cliente, 
            senha: dados.senha, 
            segmento: modulosString, // Salvamos a lista de mÃ³dulos aqui!
            plano: dados.plano,
            valor_implantacao: dados.valor_implantacao, 
            valor_mensalidade: dados.valor_mensalidade,
            nome_instancia: dados.nome_instancia,
            status: 'ativo'
        }])
        .select();

    if (erroCliente) {
        alert("Erro: Este e-mail jÃ¡ pode estar cadastrado.");
        console.error(erroCliente);
        btnSubmit.innerText = txtOriginal;
        return;
    }

    const clienteId = novoCliente[0].id;
    const { error: erroConfig } = await supabaseClient
        .from('configuracoes_robo')
        .insert([{ cliente_id: clienteId, dados_painel: {} }]);

    btnSubmit.innerText = txtOriginal;

    if (erroConfig) {
        console.error(erroConfig);
    } else {
        alert(`âœ… Sucesso! O painel da empresa "${dados.nome_empresa}" foi criado com os mÃ³dulos: ${modulosString}`);
        form.reset();
        await carregarTabelaDoBanco();
        navegarAdmin('sec-clientes', document.querySelectorAll('.menu-item')[1]);
    }
}

// ==========================================================================
// 7. SISTEMA DE EDIÃ‡ÃƒO DE CLIENTES (COM CHECKBOXES)
// ==========================================================================
function abrirModalEdicao(id) {
    const cliente = clientesReais.find(c => c.id === id);
    if (!cliente) return;

    document.getElementById('edit-id').value = cliente.id;
    document.getElementById('edit-nome').value = cliente.nome_empresa || '';
    document.getElementById('edit-email').value = cliente.email || '';
    document.getElementById('edit-instancia').value = cliente.nome_instancia || '';
    document.getElementById('edit-plano').value = cliente.plano || 'supreme start';
    document.getElementById('edit-setup').value = cliente.valor_implantacao || 0;
    document.getElementById('edit-mensalidade').value = cliente.valor_mensalidade || 0;
    document.getElementById('edit-senha').value = cliente.senha || '';

    // MARCA AS CAIXINHAS CORRETAS DE ACORDO COM O BANCO
    const modulosAtivos = cliente.segmento ? cliente.segmento.split(',') : [];
    document.querySelectorAll('#form-editar-cliente input[name="modulos_selecionados"]').forEach(cb => {
        cb.checked = modulosAtivos.includes(cb.value);
    });

    const modal = document.getElementById('modal-edicao');
    if(modal) modal.style.display = 'flex';
}

async function salvarEdicao(e) {
    e.preventDefault();
    const form = e.target;
    const btnSubmit = form.querySelector('button[type="submit"]');
    const txtOrig = btnSubmit.innerText;
    
    // CAPTURA OS MÃ“DULOS ATUALIZADOS
    const modulosCheckbox = form.querySelectorAll('input[name="modulos_selecionados"]:checked');
    const modulosString = Array.from(modulosCheckbox).map(cb => cb.value).join(',');

    btnSubmit.innerText = "Atualizando Cofre...";
    const id = document.getElementById('edit-id').value;
    
    const dadosAtualizados = {
        nome_empresa: document.getElementById('edit-nome').value,
        email: document.getElementById('edit-email').value,
        nome_instancia: document.getElementById('edit-instancia').value,
        segmento: modulosString, // Atualiza os mÃ³dulos liberados
        plano: document.getElementById('edit-plano').value,
        valor_implantacao: document.getElementById('edit-setup').value,
        valor_mensalidade: document.getElementById('edit-mensalidade').value,
        senha: document.getElementById('edit-senha').value
    };

    const { error } = await supabaseClient
        .from('clientes')
        .update(dadosAtualizados)
        .eq('id', id);

    btnSubmit.innerText = txtOrig;

    if (error) {
        alert("Erro ao atualizar!");
        console.error(error);
    } else {
        mostrarToast("âœ… Dados e mÃ³dulos atualizados com sucesso!", "success");
        fecharModalEdicao();
        await carregarTabelaDoBanco(); 
    }
}

// ==========================================================================
// 7. SISTEMA DE EDIÃ‡ÃƒO DE CLIENTES
// ==========================================================================
function abrirModalEdicao(id) {
    const cliente = clientesReais.find(c => c.id === id);
    if (!cliente) return;

    document.getElementById('edit-id').value = cliente.id;
    document.getElementById('edit-nome').value = cliente.nome_empresa || '';
    document.getElementById('edit-email').value = cliente.email || '';
    document.getElementById('edit-instancia').value = cliente.nome_instancia || '';
    document.getElementById('edit-segmento').value = cliente.segmento || 'clinica';
    document.getElementById('edit-plano').value = cliente.plano || 'supreme start';
    document.getElementById('edit-setup').value = cliente.valor_implantacao || 0;
    document.getElementById('edit-mensalidade').value = cliente.valor_mensalidade || 0;
    document.getElementById('edit-senha').value = cliente.senha || '';

    const modal = document.getElementById('modal-edicao');
    if(modal) modal.style.display = 'flex';
}

function fecharModalEdicao() {
    const modal = document.getElementById('modal-edicao');
    if(modal) modal.style.display = 'none';
}

async function salvarEdicao(e) {
    e.preventDefault();
    const form = e.target;
    const btnSubmit = form.querySelector('button[type="submit"]');
    const txtOrig = btnSubmit.innerText;
    
    btnSubmit.innerText = "Atualizando Cofre...";

    const id = document.getElementById('edit-id').value;
    
    // Monta o pacote com os dados novos
    const dadosAtualizados = {
        nome_empresa: document.getElementById('edit-nome').value,
        email: document.getElementById('edit-email').value,
        nome_instancia: document.getElementById('edit-instancia').value,
        segmento: document.getElementById('edit-segmento').value, // Se mudar o segmento aqui, o Painel do Cliente muda de "cara" automaticamente
        plano: document.getElementById('edit-plano').value,
        valor_implantacao: document.getElementById('edit-setup').value,
        valor_mensalidade: document.getElementById('edit-mensalidade').value,
        senha: document.getElementById('edit-senha').value
    };

    // Manda para o Supabase substituir
    const { error } = await supabaseClient
        .from('clientes')
        .update(dadosAtualizados)
        .eq('id', id);

    btnSubmit.innerText = txtOrig;

    if (error) {
        alert("Erro ao atualizar! Verifique se o e-mail jÃ¡ nÃ£o pertence a outra empresa.");
        console.error(error);
    } else {
        mostrarToast("âœ… Dados atualizados com sucesso!", "success");
        fecharModalEdicao();
        await carregarTabelaDoBanco(); 
    }
}


// ============================================================
// ADMIN EXTRAS â€” Planos (CRUD), campos extras de empresa,
// status "cancelado" e binding plano â†” mÃ³dulos.
// Tudo via localStorage (frontend-only) por enquanto.
// ============================================================

const PLANOS_KEY = 'supreme_planos';
const EXTRAS_EMPRESA_KEY = 'supreme_empresas_extras';

const MODULOS_DISPONIVEIS = [
  { key: 'dashboard',   label: 'ðŸ“Š Dashboard' },
  { key: 'inbox',       label: 'ðŸ’¬ Atendimentos' },
  { key: 'crm',         label: 'ðŸŽ¯ CRM Visual' },
  { key: 'agenda',      label: 'ðŸ“… Agenda (IA)' },
  { key: 'pedidos',     label: 'ðŸ” Delivery' },
  { key: 'automations', label: 'ðŸ¤– AutomaÃ§Ãµes' },
  { key: 'management',  label: 'ðŸ¢ GestÃ£o' },
  { key: 'settings',    label: 'âš™ï¸ Configs' },
];

// ---------- Estilos extras (badge cancelado + chips) ----------
(function injectStyles() {
  const css = `
    .badge-cancelled { background: rgba(136,136,136,0.12); color:#aaa; border:1px solid rgba(136,136,136,0.35); }
    .chip-mod { display:inline-block; padding:3px 8px; margin:2px; border-radius:12px; background:#1f1f1f; color:#d4af37; font-size:10px; border:1px solid #333; text-transform:uppercase; letter-spacing:.5px; }
    .btn-action.cancel { color:#888; border-color:#444; }
    .btn-action.cancel:hover { background:#333; color:#fff; }
  `;
  const tag = document.createElement('style');
  tag.textContent = css;
  document.head.appendChild(tag);
})();

// ============================================================
// PLANOS â€” CRUD em localStorage
// ============================================================
function listarPlanos() {
  let raw = localStorage.getItem(PLANOS_KEY);
  if (!raw) {
    const seed = [
      { id: 'p_start', nome: 'Supreme Start', valor: 197,  modulos: ['dashboard','inbox','settings'], descricao: 'Plano de entrada.' },
      { id: 'p_pro',   nome: 'Supreme Pro',   valor: 397,  modulos: ['dashboard','inbox','crm','agenda','settings'], descricao: 'Plano intermediÃ¡rio.' },
      { id: 'p_elite', nome: 'Supreme Elite', valor: 697,  modulos: MODULOS_DISPONIVEIS.map(m => m.key), descricao: 'Acesso completo.' },
    ];
    localStorage.setItem(PLANOS_KEY, JSON.stringify(seed));
    return seed;
  }
  try { return JSON.parse(raw); } catch { return []; }
}

function persistirPlanos(planos) {
  localStorage.setItem(PLANOS_KEY, JSON.stringify(planos));
}

function resetFormPlano() {
  document.getElementById('plano-id').value = '';
  document.getElementById('plano-nome').value = '';
  document.getElementById('plano-valor').value = '';
  document.getElementById('plano-descricao').value = '';
  document.querySelectorAll('#plano-modulos-grid input[type="checkbox"]').forEach(cb => cb.checked = false);
  document.getElementById('titulo-form-plano').textContent = 'Cadastrar Plano';
}

function salvarPlano(e) {
  e.preventDefault();
  const id = document.getElementById('plano-id').value || ('p_' + Date.now());
  const nome = document.getElementById('plano-nome').value.trim();
  const valor = parseFloat(document.getElementById('plano-valor').value) || 0;
  const descricao = document.getElementById('plano-descricao').value.trim();
  const modulos = Array.from(document.querySelectorAll('#plano-modulos-grid input[type="checkbox"]:checked')).map(cb => cb.value);

  if (!modulos.length) { alert('Selecione pelo menos um mÃ³dulo para o plano.'); return; }

  const planos = listarPlanos();
  const idx = planos.findIndex(p => p.id === id);
  const novo = { id, nome, valor, modulos, descricao };
  if (idx >= 0) planos[idx] = novo; else planos.push(novo);
  persistirPlanos(planos);

  if (typeof mostrarToast === 'function') mostrarToast('âœ… Plano salvo!', 'success');
  resetFormPlano();
  renderTabelaPlanos();
  popularSelectsDePlanos();
}

function editarPlano(id) {
  const p = listarPlanos().find(x => x.id === id);
  if (!p) return;
  document.getElementById('plano-id').value = p.id;
  document.getElementById('plano-nome').value = p.nome;
  document.getElementById('plano-valor').value = p.valor;
  document.getElementById('plano-descricao').value = p.descricao || '';
  document.querySelectorAll('#plano-modulos-grid input[type="checkbox"]').forEach(cb => {
    cb.checked = p.modulos.includes(cb.value);
  });
  document.getElementById('titulo-form-plano').textContent = 'Editando: ' + p.nome;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function excluirPlano(id) {
  if (!confirm('Excluir este plano? Empresas vinculadas continuarÃ£o com os mÃ³dulos atuais.')) return;
  const planos = listarPlanos().filter(p => p.id !== id);
  persistirPlanos(planos);
  renderTabelaPlanos();
  popularSelectsDePlanos();
  if (typeof mostrarToast === 'function') mostrarToast('ðŸ—‘ï¸ Plano excluÃ­do.', 'info');
}

function contarEmpresasDoPlano(nomePlano) {
  if (!Array.isArray(clientesReais)) return 0;
  return clientesReais.filter(c => (c.plano || '').toLowerCase() === nomePlano.toLowerCase()).length;
}

function renderTabelaPlanos() {
  const tbody = document.getElementById('tabela-planos');
  if (!tbody) return;
  const planos = listarPlanos();
  if (!planos.length) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:#888;">Nenhum plano cadastrado.</td></tr>';
    return;
  }
  tbody.innerHTML = planos.map(p => {
    const chips = p.modulos.map(m => `<span class="chip-mod">${m}</span>`).join('');
    const empresas = contarEmpresasDoPlano(p.nome);
    return `
      <tr>
        <td style="color:#fff; font-weight:bold;">${p.nome}</td>
        <td style="color:var(--success);">R$ ${Number(p.valor).toFixed(2).replace('.', ',')}</td>
        <td>${chips}</td>
        <td>${empresas}</td>
        <td>
          <button class="btn-action" style="color:#ffc107; border-color:#ffc107;" onclick="editarPlano('${p.id}')">âœï¸ Editar</button>
          <button class="btn-action" style="color:var(--danger); border-color:var(--danger);" onclick="excluirPlano('${p.id}')">ðŸ—‘ï¸</button>
        </td>
      </tr>
    `;
  }).join('');
}

// ============================================================
// LIGAR PLANO â†” MÃ“DULOS nos formulÃ¡rios de empresa
// ============================================================
function popularSelectsDePlanos() {
  const planos = listarPlanos();
  ['cadastro-plano', 'edit-plano'].forEach(selId => {
    const sel = document.getElementById(selId);
    if (!sel) return;
    const atual = sel.value;
    sel.innerHTML = planos.map(p => `<option value="${p.nome}" data-modulos="${p.modulos.join(',')}">${p.nome} â€” R$ ${Number(p.valor).toFixed(2)}</option>`).join('');
    if (atual) sel.value = atual;
  });
}

function aplicarModulosDoPlano(selectEl) {
  const opt = selectEl.options[selectEl.selectedIndex];
  if (!opt) return;
  const mods = (opt.dataset.modulos || '').split(',').filter(Boolean);
  const formId = selectEl.dataset.targetForm;
  const form = document.getElementById(formId);
  if (!form) return;
  form.querySelectorAll('input[name="modulos_selecionados"]').forEach(cb => {
    cb.checked = mods.includes(cb.value);
  });
}

document.addEventListener('change', (ev) => {
  const t = ev.target;
  if (t && (t.id === 'cadastro-plano' || t.id === 'edit-plano')) {
    aplicarModulosDoPlano(t);
  }
});

// ============================================================
// CAMPOS EXTRAS da empresa (CNPJ, responsÃ¡vel, etc) em localStorage
// ============================================================
function getExtrasEmpresa(id) {
  try {
    const all = JSON.parse(localStorage.getItem(EXTRAS_EMPRESA_KEY) || '{}');
    return all[id] || {};
  } catch { return {}; }
}
function setExtrasEmpresa(id, dados) {
  const all = JSON.parse(localStorage.getItem(EXTRAS_EMPRESA_KEY) || '{}');
  all[id] = { ...(all[id] || {}), ...dados };
  localStorage.setItem(EXTRAS_EMPRESA_KEY, JSON.stringify(all));
}

// ============================================================
// OVERRIDES â€” empresa: cadastrar, editar, render tabela, cancelar
// ============================================================

// Override cadastrarCliente para tambÃ©m salvar campos extras
const _cadastrarOriginal = window.cadastrarCliente;
window.cadastrarCliente = async function (e) {
  e.preventDefault();
  const form = e.target;
  const fd = new FormData(form);
  const extras = {
    cnpj: fd.get('extra_cnpj') || '',
    responsavel: fd.get('extra_responsavel') || '',
    telefone: fd.get('extra_telefone') || '',
    vencimento: fd.get('extra_vencimento') || '',
    observacoes: fd.get('extra_observacoes') || '',
  };
  // Stash temporariamente â€” apÃ³s o insert no Supabase, ligamos via id mais recente
  window.__extrasPendentes = extras;
  return _cadastrarOriginal.call(this, e);
};

// ApÃ³s carregar tabela, se houver extras pendentes e novo cliente apareceu, vincula
const _carregarOrig = window.carregarTabelaDoBanco;
window.carregarTabelaDoBanco = async function () {
  await _carregarOrig.apply(this, arguments);
  if (window.__extrasPendentes && Array.isArray(clientesReais) && clientesReais.length) {
    const ultimo = clientesReais[0];
    setExtrasEmpresa(ultimo.id, window.__extrasPendentes);
    window.__extrasPendentes = null;
  }
  renderTabelaPlanos();
};

// Override abrirModalEdicao para preencher extras + plano dinÃ¢mico
window.abrirModalEdicao = function (id) {
  const cliente = (clientesReais || []).find(c => c.id === id);
  if (!cliente) return;
  popularSelectsDePlanos();

  document.getElementById('edit-id').value = cliente.id;
  document.getElementById('edit-nome').value = cliente.nome_empresa || '';
  document.getElementById('edit-email').value = cliente.email || '';
  document.getElementById('edit-instancia').value = cliente.nome_instancia || '';
  document.getElementById('edit-setup').value = cliente.valor_implantacao || 0;
  document.getElementById('edit-mensalidade').value = cliente.valor_mensalidade || 0;
  document.getElementById('edit-senha').value = cliente.senha || '';

  const selPlano = document.getElementById('edit-plano');
  if (selPlano && cliente.plano) {
    const opt = Array.from(selPlano.options).find(o => o.value.toLowerCase() === cliente.plano.toLowerCase());
    if (opt) selPlano.value = opt.value;
  }

  const modulosAtivos = cliente.segmento ? cliente.segmento.split(',') : [];
  document.querySelectorAll('#form-editar-cliente input[name="modulos_selecionados"]').forEach(cb => {
    cb.checked = modulosAtivos.includes(cb.value);
  });

  const extras = getExtrasEmpresa(cliente.id);
  document.getElementById('edit-cnpj').value = extras.cnpj || '';
  document.getElementById('edit-responsavel').value = extras.responsavel || '';
  document.getElementById('edit-telefone').value = extras.telefone || '';
  document.getElementById('edit-vencimento').value = extras.vencimento || '';
  document.getElementById('edit-observacoes').value = extras.observacoes || '';

  document.getElementById('modal-edicao').style.display = 'flex';
};

// Override salvarEdicao para salvar mÃ³dulos + extras
window.salvarEdicao = async function (e) {
  e.preventDefault();
  const id = document.getElementById('edit-id').value;
  const modulos = Array.from(document.querySelectorAll('#form-editar-cliente input[name="modulos_selecionados"]:checked')).map(cb => cb.value).join(',');

  const dados = {
    nome_empresa: document.getElementById('edit-nome').value,
    email: document.getElementById('edit-email').value,
    nome_instancia: document.getElementById('edit-instancia').value,
    segmento: modulos,
    plano: document.getElementById('edit-plano').value,
    valor_implantacao: document.getElementById('edit-setup').value,
    valor_mensalidade: document.getElementById('edit-mensalidade').value,
    senha: document.getElementById('edit-senha').value,
  };

  const { error } = await supabaseClient.from('clientes').update(dados).eq('id', id);
  if (error) { alert('Erro ao atualizar.'); console.error(error); return; }

  setExtrasEmpresa(id, {
    cnpj: document.getElementById('edit-cnpj').value,
    responsavel: document.getElementById('edit-responsavel').value,
    telefone: document.getElementById('edit-telefone').value,
    vencimento: document.getElementById('edit-vencimento').value,
    observacoes: document.getElementById('edit-observacoes').value,
  });

  if (typeof mostrarToast === 'function') mostrarToast('âœ… Empresa atualizada!', 'success');
  fecharModalEdicao();
  await carregarTabelaDoBanco();
};

// CANCELAR empresa
window.cancelarEmpresa = async function (id) {
  if (!confirm('Cancelar definitivamente a empresa #' + id + '? O acesso serÃ¡ bloqueado e o cliente sai do MRR.')) return;
  const { error } = await supabaseClient.from('clientes').update({ status: 'cancelado' }).eq('id', id);
  if (error) { alert('Erro ao cancelar.'); return; }
  await carregarTabelaDoBanco();
  if (typeof mostrarToast === 'function') mostrarToast('âš« Empresa cancelada.', 'info');
};

window.excluirCliente = async function (id) {
  if (!confirm('EXCLUIR permanentemente a empresa #' + id + '? Esta aÃ§Ã£o nÃ£o pode ser desfeita.')) return;
  const { error } = await supabaseClient.from('clientes').delete().eq('id', id);
  if (error) { alert('Erro ao excluir.'); return; }
  await carregarTabelaDoBanco();
  if (typeof mostrarToast === 'function') mostrarToast('ðŸ—‘ï¸ Empresa excluÃ­da.', 'info');
};

// Override renderizarTabela â€” adiciona filtro status + badge cancelado + aÃ§Ã£o cancelar
window.renderizarTabela = function () {
  const buscaEl = document.getElementById('busca-cliente');
  const termo = buscaEl ? buscaEl.value.toLowerCase() : '';
  const filtroStatus = (document.getElementById('filtro-status') || {}).value || '';
  const tbody = document.getElementById('tabela-clientes');
  if (!tbody) return;
  const lista = (clientesReais || []).filter(c => {
    const okBusca = (c.nome_empresa || '').toLowerCase().includes(termo) ||
                    (c.email || '').toLowerCase().includes(termo) ||
                    (c.nome_instancia || '').toLowerCase().includes(termo);
    const status = c.status || 'ativo';
    const okStatus = !filtroStatus || status === filtroStatus;
    return okBusca && okStatus;
  });

  if (!lista.length) {
    tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;">Nenhuma empresa encontrada.</td></tr>';
    return;
  }

  tbody.innerHTML = lista.map(c => {
    const status = c.status || 'ativo';
    let badge;
    if (status === 'ativo')        badge = '<span class="badge badge-active">ðŸŸ¢ ATIVO</span>';
    else if (status === 'suspenso') badge = '<span class="badge badge-suspended">ðŸ”´ SUSPENSO</span>';
    else                            badge = '<span class="badge badge-cancelled">âš« CANCELADO</span>';

    let acoes = '';
    if (status === 'ativo') {
      acoes += `<button class="btn-action suspend" onclick="mudarStatus(${c.id}, 'suspenso')">Suspender</button>`;
      acoes += `<button class="btn-action cancel" style="margin-left:5px;" onclick="cancelarEmpresa(${c.id})">Cancelar</button>`;
    } else if (status === 'suspenso') {
      acoes += `<button class="btn-action reactivate" onclick="mudarStatus(${c.id}, 'ativo')">Reativar</button>`;
      acoes += `<button class="btn-action cancel" style="margin-left:5px;" onclick="cancelarEmpresa(${c.id})">Cancelar</button>`;
    } else {
      acoes += `<button class="btn-action reactivate" onclick="mudarStatus(${c.id}, 'ativo')">Reativar</button>`;
    }

    return `
      <tr>
        <td style="color: var(--primary);">#${c.id}</td>
        <td style="color:#fff; font-weight:bold;">${c.nome_empresa || ''}</td>
        <td style="color: var(--text-muted); font-size:12px;">${c.email || ''}</td>
        <td style="color:#00d2ff; font-family:monospace;">${c.nome_instancia || '<span style="color:gray;">N/A</span>'}</td>
        <td style="font-size:11px; color:#888;">${(c.segmento || '').split(',').filter(Boolean).length} mÃ³dulos</td>
        <td style="text-transform: capitalize;">${c.plano || 'â€”'}</td>
        <td>${badge}</td>
        <td>
          ${acoes}
          <button class="btn-action" style="margin-left:5px; color:#ffc107; border-color:#ffc107;" onclick="abrirModalEdicao(${c.id})" title="Editar">âœï¸</button>
          <button class="btn-action" style="margin-left:5px; color:var(--danger); border-color:var(--danger);" onclick="excluirCliente(${c.id})" title="Excluir">ðŸ—‘ï¸</button>
        </td>
      </tr>
    `;
  }).join('');
};

// ============================================================
// BOOT
// ============================================================
function bootExtras() {
  popularSelectsDePlanos();
  renderTabelaPlanos();
}

// Tenta apÃ³s login + na carga inicial
const _entrarOrig = window.entrarAdmin;
window.entrarAdmin = async function (e) {
  await _entrarOrig.call(this, e);
  setTimeout(bootExtras, 200);
};

window.addEventListener('load', () => {
  setTimeout(bootExtras, 300);
});
// ==========================================================================
// SISTEMA CENTRAL: seleÃ§Ã£o entre Painel CamaleÃ£o e Painel Master
// ==========================================================================
function setPlatformMode(mode) {
  document.body.classList.remove("portal-mode", "client-mode", "admin-mode");
  document.body.classList.add(`${mode}-mode`);
}

function esconderAmbientes() {
  const clientApp = document.getElementById("client-app");
  const adminApp = document.getElementById("admin-app");
  const portal = document.getElementById("portal-screen");
  if (clientApp) clientApp.style.display = "none";
  if (adminApp) adminApp.style.display = "none";
  if (portal) portal.style.display = "none";
}

function mostrarPortal() {
  localStorage.removeItem("supreme_active_area");
  setPlatformMode("portal");
  esconderAmbientes();
  const portal = document.getElementById("portal-screen");
  const loginCliente = document.getElementById("login-screen");
  const shellCliente = document.querySelector(".app-shell");
  const loginAdmin = document.getElementById("login-admin");
  const painelAdmin = document.getElementById("admin-panel");
  if (portal) portal.style.display = "flex";
  if (loginCliente) loginCliente.style.display = "none";
  if (shellCliente) shellCliente.style.display = "none";
  if (loginAdmin) loginAdmin.style.display = "none";
  if (painelAdmin) painelAdmin.style.display = "none";
}

function abrirAreaCliente() {
  localStorage.setItem("supreme_active_area", "client");
  setPlatformMode("client");
  esconderAmbientes();
  const clientApp = document.getElementById("client-app");
  if (clientApp) clientApp.style.display = "block";
  initApp();
}

function abrirAreaAdmin() {
  localStorage.setItem("supreme_active_area", "admin");
  bootAdminMaster();
}

function voltarPortal() {
  mostrarPortal();
}

function bootSistemaCentral() {
  const activeArea = localStorage.getItem("supreme_active_area");
  if (activeArea === "client") abrirAreaCliente();
  else if (activeArea === "admin") abrirAreaAdmin();
  else mostrarPortal();
}

window.abrirAreaCliente = abrirAreaCliente;
window.abrirAreaAdmin = abrirAreaAdmin;
window.voltarPortal = voltarPortal;
