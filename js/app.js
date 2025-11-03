// CartorIAr - Sistema de Chatbot de Legislação
// Desenvolvido para responder perguntas baseadas em legislações cadastradas

// ============================================
// CONFIGURAÇÃO DO BANCO DE DADOS (IndexedDB)
// ============================================

let db;
const DB_NAME = 'CartorIArDB';
const DB_VERSION = 1;

// Inicializar banco de dados
function initDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onerror = () => reject('Erro ao abrir banco de dados');

        request.onsuccess = (event) => {
            db = event.target.result;
            console.log('Banco de dados inicializado com sucesso');
            resolve(db);
        };

        request.onupgradeneeded = (event) => {
            db = event.target.result;

            // Store para legislações
            if (!db.objectStoreNames.contains('legislations')) {
                const legislationStore = db.createObjectStore('legislations', {
                    keyPath: 'id',
                    autoIncrement: true
                });
                legislationStore.createIndex('name', 'name', { unique: false });
                legislationStore.createIndex('date', 'date', { unique: false });
            }

            // Store para conversas
            if (!db.objectStoreNames.contains('conversations')) {
                const conversationStore = db.createObjectStore('conversations', {
                    keyPath: 'id',
                    autoIncrement: true
                });
                conversationStore.createIndex('timestamp', 'timestamp', { unique: false });
            }
        };
    });
}

// ============================================
// OPERAÇÕES NO BANCO DE DADOS
// ============================================

function addLegislation(legislation) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['legislations'], 'readwrite');
        const store = transaction.objectStore('legislations');
        const request = store.add(legislation);

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject('Erro ao adicionar legislação');
    });
}

function getAllLegislations() {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['legislations'], 'readonly');
        const store = transaction.objectStore('legislations');
        const request = store.getAll();

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject('Erro ao buscar legislações');
    });
}

function deleteLegislation(id) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['legislations'], 'readwrite');
        const store = transaction.objectStore('legislations');
        const request = store.delete(id);

        request.onsuccess = () => resolve();
        request.onerror = () => reject('Erro ao deletar legislação');
    });
}

function addConversation(message) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['conversations'], 'readwrite');
        const store = transaction.objectStore('conversations');
        const request = store.add(message);

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject('Erro ao salvar conversa');
    });
}

function getConversationCount() {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['conversations'], 'readonly');
        const store = transaction.objectStore('conversations');
        const request = store.count();

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject('Erro ao contar conversas');
    });
}

// ============================================
// PROCESSAMENTO DE ARQUIVOS
// ============================================

// Extrair texto de PDF
async function extractTextFromPDF(file) {
    try {
        const arrayBuffer = await file.arrayBuffer();
        const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
        const pdf = await loadingTask.promise;
        let fullText = '';

        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            const pageText = textContent.items.map(item => item.str).join(' ');
            fullText += pageText + '\n';
        }

        return fullText;
    } catch (error) {
        console.error('Erro ao processar PDF:', error);
        throw new Error('Não foi possível processar o arquivo PDF');
    }
}

// Extrair texto de DOCX
async function extractTextFromDOCX(file) {
    try {
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.extractRawText({ arrayBuffer: arrayBuffer });
        return result.value;
    } catch (error) {
        console.error('Erro ao processar DOCX:', error);
        throw new Error('Não foi possível processar o arquivo DOCX');
    }
}

// Extrair texto de arquivo TXT
async function extractTextFromTXT(file) {
    try {
        return await file.text();
    } catch (error) {
        console.error('Erro ao processar TXT:', error);
        throw new Error('Não foi possível processar o arquivo TXT');
    }
}

// ============================================
// MOTOR DE BUSCA E IA
// ============================================

// Normalizar texto
function normalizeText(text) {
    return text.toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') // Remove acentos
        .replace(/[^\w\s]/g, ' ') // Remove pontuação
        .replace(/\s+/g, ' ') // Normaliza espaços
        .trim();
}

// Tokenizar texto
function tokenize(text) {
    const normalized = normalizeText(text);
    return normalized.split(/\s+/).filter(word => word.length > 2);
}

// Calcular TF-IDF
function calculateTFIDF(legislations) {
    const documents = legislations.map(leg => ({
        id: leg.id,
        name: leg.name,
        tokens: tokenize(leg.content)
    }));

    const totalDocs = documents.length;
    const termDocCount = new Map();

    // Contar em quantos documentos cada termo aparece
    documents.forEach(doc => {
        const uniqueTerms = new Set(doc.tokens);
        uniqueTerms.forEach(term => {
            termDocCount.set(term, (termDocCount.get(term) || 0) + 1);
        });
    });

    // Calcular TF-IDF para cada documento
    return documents.map(doc => {
        const termFreq = new Map();
        doc.tokens.forEach(token => {
            termFreq.set(token, (termFreq.get(token) || 0) + 1);
        });

        const tfidf = new Map();
        termFreq.forEach((tf, term) => {
            const docFreq = termDocCount.get(term) || 1;
            const idf = Math.log(totalDocs / docFreq);
            tfidf.set(term, (tf / doc.tokens.length) * idf);
        });

        return {
            id: doc.id,
            name: doc.name,
            tfidf: tfidf,
            tokens: doc.tokens
        };
    });
}

// Buscar documentos relevantes
function searchRelevantDocs(query, legislations) {
    if (legislations.length === 0) {
        return [];
    }

    const queryTokens = tokenize(query);
    const docVectors = calculateTFIDF(legislations);

    // Calcular similaridade
    const scores = docVectors.map(doc => {
        let score = 0;
        queryTokens.forEach(token => {
            if (doc.tfidf.has(token)) {
                score += doc.tfidf.get(token);
            }
        });

        // Bonus para matches exatos
        const normalizedContent = normalizeText(legislations.find(l => l.id === doc.id).content);
        const normalizedQuery = normalizeText(query);
        if (normalizedContent.includes(normalizedQuery)) {
            score += 2.0;
        }

        return {
            id: doc.id,
            name: doc.name,
            score: score
        };
    });

    // Ordenar por score e retornar top resultados
    return scores
        .filter(s => s.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 3);
}

// Extrair trechos relevantes
function extractRelevantParts(content, query, maxLength = 500) {
    const normalizedContent = normalizeText(content);
    const normalizedQuery = normalizeText(query);
    const queryTokens = tokenize(query);

    // Dividir conteúdo em sentenças
    const sentences = content.split(/[.!?]\s+/);

    // Pontuar cada sentença
    const scoredSentences = sentences.map(sentence => {
        const normalizedSentence = normalizeText(sentence);
        let score = 0;

        // Pontos para cada token da query encontrado
        queryTokens.forEach(token => {
            if (normalizedSentence.includes(token)) {
                score += 1;
            }
        });

        // Bonus para match exato
        if (normalizedSentence.includes(normalizedQuery)) {
            score += 5;
        }

        return { sentence, score };
    });

    // Ordenar por relevância
    const relevant = scoredSentences
        .filter(s => s.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
        .map(s => s.sentence);

    if (relevant.length === 0) {
        // Se não encontrar nada específico, retorna o início
        return content.substring(0, maxLength) + '...';
    }

    const result = relevant.join('. ');
    return result.length > maxLength ? result.substring(0, maxLength) + '...' : result;
}

// Gerar resposta baseada nas legislações
async function generateResponse(query) {
    const legislations = await getAllLegislations();

    if (legislations.length === 0) {
        return {
            text: '❌ Nenhuma legislação cadastrada ainda. Por favor, cadastre legislações na aba "Gerenciar" para que eu possa responder suas perguntas.',
            sources: []
        };
    }

    const relevantDocs = searchRelevantDocs(query, legislations);

    if (relevantDocs.length === 0) {
        return {
            text: '❌ Não encontrei informações relevantes sobre sua pergunta nas legislações cadastradas. Tente reformular a pergunta ou verifique se a legislação adequada está cadastrada.',
            sources: []
        };
    }

    // Construir resposta
    let response = '📚 Encontrei informações relevantes nas seguintes legislações:\n\n';

    const sources = [];
    relevantDocs.forEach((doc, index) => {
        const legislation = legislations.find(l => l.id === doc.id);
        const relevantPart = extractRelevantParts(legislation.content, query);

        response += `**${index + 1}. ${doc.name}**\n`;
        response += `${relevantPart}\n\n`;

        sources.push(doc.name);
    });

    response += '\n💡 **Dica:** Você pode fazer perguntas mais específicas para obter informações mais detalhadas.';

    return {
        text: response,
        sources: sources
    };
}

// ============================================
// INTERFACE DO USUÁRIO
// ============================================

// Trocar abas
function switchTab(tabName) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));

    if (tabName === 'chat') {
        document.querySelectorAll('.tab-btn')[0].classList.add('active');
        document.getElementById('chat-tab').classList.add('active');
    } else {
        document.querySelectorAll('.tab-btn')[1].classList.add('active');
        document.getElementById('manage-tab').classList.add('active');
    }
}

// Atualizar lista de legislações
async function updateLegislationList() {
    const legislations = await getAllLegislations();
    const listElement = document.getElementById('legislation-list');

    if (legislations.length === 0) {
        listElement.innerHTML = '<li style="color: #95a5a6; padding: 20px; text-align: center;">Nenhuma legislação cadastrada</li>';
    } else {
        listElement.innerHTML = legislations.map(leg => `
            <li class="legislation-item">
                <span>${leg.name}</span>
                <button class="delete-btn" onclick="handleDeleteLegislation(${leg.id})">🗑️</button>
            </li>
        `).join('');
    }

    // Atualizar estatísticas
    document.getElementById('total-legislations').textContent = legislations.length;
    const convCount = await getConversationCount();
    document.getElementById('total-conversations').textContent = convCount;
}

// Deletar legislação
async function handleDeleteLegislation(id) {
    if (confirm('Tem certeza que deseja deletar esta legislação?')) {
        await deleteLegislation(id);
        await updateLegislationList();
        addSystemMessage('✅ Legislação removida com sucesso!');
    }
}

// Upload de arquivo
async function uploadFile() {
    const nameInput = document.getElementById('file-legislation-name');
    const fileInput = document.getElementById('file-upload');

    const name = nameInput.value.trim();
    const file = fileInput.files[0];

    if (!name || !file) {
        alert('Por favor, preencha o nome e selecione um arquivo.');
        return;
    }

    try {
        addSystemMessage('⏳ Processando arquivo...');

        let content = '';
        const fileExtension = file.name.split('.').pop().toLowerCase();

        if (fileExtension === 'pdf') {
            content = await extractTextFromPDF(file);
        } else if (fileExtension === 'docx' || fileExtension === 'doc') {
            content = await extractTextFromDOCX(file);
        } else if (fileExtension === 'txt') {
            content = await extractTextFromTXT(file);
        } else {
            alert('Formato de arquivo não suportado. Use PDF, DOCX ou TXT.');
            return;
        }

        const legislation = {
            name: name,
            content: content,
            source: 'file',
            filename: file.name,
            date: new Date().toISOString()
        };

        await addLegislation(legislation);
        await updateLegislationList();

        nameInput.value = '';
        fileInput.value = '';

        addSystemMessage(`✅ Legislação "${name}" cadastrada com sucesso!`);
        switchTab('chat');
    } catch (error) {
        console.error('Erro ao processar arquivo:', error);
        alert('Erro ao processar arquivo: ' + error.message);
    }
}

// Upload de link
async function uploadLink() {
    const nameInput = document.getElementById('link-legislation-name');
    const urlInput = document.getElementById('link-url');

    const name = nameInput.value.trim();
    const url = urlInput.value.trim();

    if (!name || !url) {
        alert('Por favor, preencha todos os campos.');
        return;
    }

    try {
        addSystemMessage('⏳ Buscando conteúdo do link...');

        const response = await fetch(url);
        const content = await response.text();

        // Tentar extrair texto do HTML
        const parser = new DOMParser();
        const doc = parser.parseFromString(content, 'text/html');
        const textContent = doc.body.innerText || doc.body.textContent;

        const legislation = {
            name: name,
            content: textContent,
            source: 'link',
            url: url,
            date: new Date().toISOString()
        };

        await addLegislation(legislation);
        await updateLegislationList();

        nameInput.value = '';
        urlInput.value = '';

        addSystemMessage(`✅ Legislação "${name}" cadastrada com sucesso!`);
        switchTab('chat');
    } catch (error) {
        console.error('Erro ao buscar link:', error);
        alert('Erro ao buscar conteúdo do link. Verifique se a URL está correta e acessível.');
    }
}

// Upload de texto
async function uploadText() {
    const nameInput = document.getElementById('text-legislation-name');
    const textInput = document.getElementById('text-content');

    const name = nameInput.value.trim();
    const content = textInput.value.trim();

    if (!name || !content) {
        alert('Por favor, preencha todos os campos.');
        return;
    }

    try {
        const legislation = {
            name: name,
            content: content,
            source: 'text',
            date: new Date().toISOString()
        };

        await addLegislation(legislation);
        await updateLegislationList();

        nameInput.value = '';
        textInput.value = '';

        addSystemMessage(`✅ Legislação "${name}" cadastrada com sucesso!`);
        switchTab('chat');
    } catch (error) {
        console.error('Erro ao cadastrar texto:', error);
        alert('Erro ao cadastrar legislação.');
    }
}

// ============================================
// INTERFACE DE CHAT
// ============================================

function addMessage(text, isUser, sources = null) {
    const messagesContainer = document.getElementById('chat-messages');

    // Remover mensagem de estado vazio se existir
    const emptyState = messagesContainer.querySelector('.empty-state');
    if (emptyState) {
        emptyState.remove();
    }

    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${isUser ? 'user' : 'bot'}`;

    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';
    avatar.textContent = isUser ? 'U' : '🤖';

    const content = document.createElement('div');
    content.className = 'message-content';

    // Converter markdown básico
    let formattedText = text
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\n/g, '<br>');

    content.innerHTML = formattedText;

    if (sources && sources.length > 0) {
        const sourceDiv = document.createElement('div');
        sourceDiv.className = 'message-source';
        sourceDiv.textContent = `Fontes: ${sources.join(', ')}`;
        content.appendChild(sourceDiv);
    }

    messageDiv.appendChild(avatar);
    messageDiv.appendChild(content);
    messagesContainer.appendChild(messageDiv);

    // Scroll para o final
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function addSystemMessage(text) {
    addMessage(text, false);
}

async function sendMessage() {
    const input = document.getElementById('user-input');
    const sendBtn = document.getElementById('send-btn');
    const query = input.value.trim();

    if (!query) return;

    // Desabilitar input
    input.disabled = true;
    sendBtn.disabled = true;

    // Adicionar mensagem do usuário
    addMessage(query, true);
    input.value = '';

    // Salvar conversa
    await addConversation({
        type: 'user',
        text: query,
        timestamp: new Date().toISOString()
    });

    // Mostrar loading
    const loadingDiv = document.createElement('div');
    loadingDiv.className = 'message bot';
    loadingDiv.id = 'loading-message';
    loadingDiv.innerHTML = `
        <div class="message-avatar">🤖</div>
        <div class="message-content">
            <div class="loading"></div> Buscando informações...
        </div>
    `;
    document.getElementById('chat-messages').appendChild(loadingDiv);

    // Gerar resposta
    try {
        const response = await generateResponse(query);

        // Remover loading
        loadingDiv.remove();

        // Adicionar resposta
        addMessage(response.text, false, response.sources);

        // Salvar resposta
        await addConversation({
            type: 'bot',
            text: response.text,
            sources: response.sources,
            timestamp: new Date().toISOString()
        });

        // Atualizar estatísticas
        const convCount = await getConversationCount();
        document.getElementById('total-conversations').textContent = convCount;
    } catch (error) {
        console.error('Erro ao gerar resposta:', error);
        loadingDiv.remove();
        addMessage('❌ Desculpe, ocorreu um erro ao processar sua pergunta. Tente novamente.', false);
    }

    // Reabilitar input
    input.disabled = false;
    sendBtn.disabled = false;
    input.focus();
}

function handleKeyPress(event) {
    if (event.key === 'Enter') {
        sendMessage();
    }
}

// ============================================
// INICIALIZAÇÃO
// ============================================

window.addEventListener('DOMContentLoaded', async () => {
    try {
        await initDB();
        await updateLegislationList();

        // Mensagem de boas-vindas se não houver conversas
        const convCount = await getConversationCount();
        if (convCount === 0) {
            console.log('CartorIAr inicializado com sucesso!');
        }

        // Migrar legislação do index.html se existir
        const legislations = await getAllLegislations();
        if (legislations.length === 0) {
            // Adicionar a legislação padrão do index.html
            const defaultLegislation = {
                name: 'LEI Nº 13.097/2015',
                content: `LEI Nº 13.097, DE 19 DE JANEIRO DE 2015

Reduz a zero as alíquotas da Contribuição para o PIS/PASEP, da COFINS, da Contribuição para o PIS/Pasep-Importação e da Cofins-Importação incidentes sobre a receita de vendas e na importação de partes utilizadas em aerogeradores; prorroga os benefícios previstos nas Leis n º 9.250, de 26 de dezembro de 1995, 9.440, de 14 de março de 1997, 10.931, de 2 de agosto de 2004, 11.196, de 21 de novembro de 2005, 12.024, de 27 de agosto de 2009, e 12.375, de 30 de dezembro de 2010...

Seção II - Dos Registros na Matrícula do Imóvel

Art. 54. Os negócios jurídicos que tenham por fim constituir, transferir ou modificar direitos reais sobre imóveis são eficazes em relação a atos jurídicos precedentes, nas hipóteses em que não tenham sido registradas ou averbadas na matrícula do imóvel as seguintes informações:

I - registro de citação de ações reais ou pessoais reipersecutórias;

II - averbação, por solicitação do interessado, de constrição judicial, de que a execução foi admitida pelo juiz ou de fase de cumprimento de sentença, procedendo-se nos termos previstos no art. 828 da Lei nº 13.105, de 16 de março de 2015 (Código de Processo Civil);

III - averbação de restrição administrativa ou convencional ao gozo de direitos registrados, de indisponibilidade ou de outros ônus quando previstos em lei; e

IV - averbação, mediante decisão judicial, da existência de outro tipo de ação cujos resultados ou responsabilidade patrimonial possam reduzir seu proprietário à insolvência, nos termos do inciso IV do caput do art. 792 da Lei nº 13.105, de 16 de março de 2015 (Código de Processo Civil).

V - averbação, mediante decisão judicial, de qualquer tipo de constrição judicial incidente sobre o imóvel ou sobre o patrimônio do titular do imóvel, inclusive a proveniente de ação de improbidade administrativa ou a oriunda de hipoteca judiciária.`,
                source: 'text',
                date: new Date().toISOString()
            };
            await addLegislation(defaultLegislation);
            await updateLegislationList();
        }
    } catch (error) {
        console.error('Erro ao inicializar aplicação:', error);
        alert('Erro ao inicializar o sistema. Verifique se seu navegador suporta IndexedDB.');
    }
});
