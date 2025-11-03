// CartorIAr - Biblioteca de Leis de Registro de Imóveis
// Sistema com busca inteligente por RAG (Retrieval Augmented Generation)

// ============================================
// CONFIGURAÇÃO DO BANCO DE DADOS (IndexedDB)
// ============================================

let db;
const DB_NAME = 'CartorIArDB';
const DB_VERSION = 2; // Aumentado para suportar categorias

let currentFilter = 'all';
let allLaws = [];

// Mapeamento de categorias
const CATEGORY_NAMES = {
    'alienacao-fiduciaria': 'Alienação Fiduciária',
    'usucapiao': 'Usucapião',
    'penhora': 'Penhora e Constrições',
    'registro': 'Normas de Registro',
    'outros': 'Outros'
};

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
                legislationStore.createIndex('category', 'category', { unique: false });
                legislationStore.createIndex('date', 'date', { unique: false });
            } else {
                // Se já existir, tentar adicionar índice de categoria
                const transaction = event.currentTarget.transaction;
                const legislationStore = transaction.objectStore('legislations');

                if (!legislationStore.indexNames.contains('category')) {
                    legislationStore.createIndex('category', 'category', { unique: false });
                }
            }

            // Store para estatísticas
            if (!db.objectStoreNames.contains('stats')) {
                const statsStore = db.createObjectStore('stats', {
                    keyPath: 'id'
                });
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

function getSearchCount() {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['stats'], 'readonly');
        const store = transaction.objectStore('stats');
        const request = store.get('searchCount');

        request.onsuccess = () => {
            const result = request.result;
            resolve(result ? result.count : 0);
        };
        request.onerror = () => reject('Erro ao buscar contagem');
    });
}

function incrementSearchCount() {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['stats'], 'readwrite');
        const store = transaction.objectStore('stats');
        const getRequest = store.get('searchCount');

        getRequest.onsuccess = () => {
            const current = getRequest.result ? getRequest.result.count : 0;
            const putRequest = store.put({ id: 'searchCount', count: current + 1 });

            putRequest.onsuccess = () => resolve(current + 1);
            putRequest.onerror = () => reject('Erro ao incrementar contagem');
        };

        getRequest.onerror = () => reject('Erro ao buscar contagem');
    });
}

// ============================================
// PROCESSAMENTO DE ARQUIVOS
// ============================================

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

async function extractTextFromTXT(file) {
    try {
        return await file.text();
    } catch (error) {
        console.error('Erro ao processar TXT:', error);
        throw new Error('Não foi possível processar o arquivo TXT');
    }
}

// ============================================
// MOTOR DE BUSCA RAG (TF-IDF)
// ============================================

function normalizeText(text) {
    return text.toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') // Remove acentos
        .replace(/[^\w\s]/g, ' ') // Remove pontuação
        .replace(/\s+/g, ' ') // Normaliza espaços
        .trim();
}

function tokenize(text) {
    const normalized = normalizeText(text);
    const stopWords = new Set(['de', 'da', 'do', 'dos', 'das', 'a', 'o', 'as', 'os', 'um', 'uma', 'e', 'para', 'com', 'por', 'em', 'no', 'na', 'nos', 'nas']);
    return normalized.split(/\s+/)
        .filter(word => word.length > 2 && !stopWords.has(word));
}

function calculateTFIDF(legislations) {
    const documents = legislations.map(leg => ({
        id: leg.id,
        name: leg.name,
        category: leg.category,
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
            category: doc.category,
            tfidf: tfidf,
            tokens: doc.tokens
        };
    });
}

function searchRelevantDocs(query, legislations) {
    if (legislations.length === 0) {
        return [];
    }

    const queryTokens = tokenize(query);
    const docVectors = calculateTFIDF(legislations);

    // Calcular similaridade
    const scores = docVectors.map(doc => {
        let score = 0;

        // Score baseado em TF-IDF
        queryTokens.forEach(token => {
            if (doc.tfidf.has(token)) {
                score += doc.tfidf.get(token);
            }
        });

        // Bonus para matches exatos no conteúdo
        const legislation = legislations.find(l => l.id === doc.id);
        const normalizedContent = normalizeText(legislation.content);
        const normalizedQuery = normalizeText(query);

        if (normalizedContent.includes(normalizedQuery)) {
            score += 2.0;
        }

        // Bonus para match no nome da lei
        const normalizedName = normalizeText(doc.name);
        queryTokens.forEach(token => {
            if (normalizedName.includes(token)) {
                score += 0.5;
            }
        });

        return {
            id: doc.id,
            name: doc.name,
            category: doc.category,
            score: score
        };
    });

    // Ordenar por score e retornar top resultados
    return scores
        .filter(s => s.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 5);
}

function extractRelevantParts(content, query, maxLength = 600) {
    const normalizedContent = normalizeText(content);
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

        return { sentence, score };
    });

    // Ordenar por relevância
    const relevant = scoredSentences
        .filter(s => s.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 4)
        .map(s => s.sentence);

    if (relevant.length === 0) {
        // Se não encontrar nada específico, retorna o início
        return content.substring(0, maxLength) + '...';
    }

    const result = relevant.join('. ');
    return result.length > maxLength ? result.substring(0, maxLength) + '...' : result;
}

// ============================================
// INTERFACE DE USUÁRIO
// ============================================

// Renderizar grid de leis
async function renderLawsGrid() {
    const grid = document.getElementById('laws-grid');

    let filteredLaws = allLaws;
    if (currentFilter !== 'all') {
        filteredLaws = allLaws.filter(law => law.category === currentFilter);
    }

    if (filteredLaws.length === 0) {
        grid.innerHTML = `
            <div class="empty-state">
                <h3>Nenhuma lei encontrada</h3>
                <p>${currentFilter === 'all' ? 'Adicione leis usando o botão acima' : 'Não há leis nesta categoria'}</p>
            </div>
        `;
        return;
    }

    grid.innerHTML = filteredLaws.map(law => {
        const preview = law.content.substring(0, 200);
        const categoryName = CATEGORY_NAMES[law.category] || 'Outros';

        return `
            <div class="law-card">
                <div class="law-card-header">
                    <h3>${law.name}</h3>
                </div>
                <span class="law-category">${categoryName}</span>
                <p>${preview}...</p>
                <div class="law-card-footer">
                    <button class="view-btn" onclick="viewLaw(${law.id})">Ver Completo</button>
                    <button class="delete-btn-small" onclick="deleteLaw(${law.id})">Excluir</button>
                </div>
            </div>
        `;
    }).join('');
}

// Atualizar estatísticas
async function updateStats() {
    allLaws = await getAllLegislations();

    // Total de leis
    document.getElementById('total-laws').textContent = allLaws.length;

    // Total de categorias únicas
    const categories = new Set(allLaws.map(law => law.category || 'outros'));
    document.getElementById('total-categories').textContent = categories.size;

    // Total de pesquisas
    const searchCount = await getSearchCount();
    document.getElementById('total-searches').textContent = searchCount;

    await renderLawsGrid();
}

// Filtrar por categoria
function filterByCategory(category) {
    currentFilter = category;

    // Atualizar botões
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.category === category) {
            btn.classList.add('active');
        }
    });

    renderLawsGrid();
}

// Visualizar lei completa
async function viewLaw(id) {
    const law = allLaws.find(l => l.id === id);
    if (!law) return;

    document.getElementById('modal-law-title').textContent = law.name;
    document.getElementById('modal-law-category').textContent = CATEGORY_NAMES[law.category] || 'Outros';
    document.getElementById('modal-law-content').textContent = law.content;

    document.getElementById('view-modal').classList.add('active');
}

function closeViewModal() {
    document.getElementById('view-modal').classList.remove('active');
}

// Deletar lei
async function deleteLaw(id) {
    if (!confirm('Tem certeza que deseja excluir esta lei?')) return;

    showLoading();
    try {
        await deleteLegislation(id);
        await updateStats();
        alert('Lei excluída com sucesso!');
    } catch (error) {
        console.error('Erro ao excluir lei:', error);
        alert('Erro ao excluir lei');
    } finally {
        hideLoading();
    }
}

// Modal de adicionar lei
function openAddModal() {
    document.getElementById('add-modal').classList.add('active');
    document.getElementById('add-law-form').reset();
}

function closeAddModal() {
    document.getElementById('add-modal').classList.remove('active');
}

function changeInputMethod() {
    const method = document.getElementById('input-method').value;
    const textGroup = document.getElementById('text-input-group');
    const fileGroup = document.getElementById('file-input-group');

    if (method === 'text') {
        textGroup.style.display = 'block';
        fileGroup.style.display = 'none';
        document.getElementById('law-content').required = true;
        document.getElementById('law-file').required = false;
    } else {
        textGroup.style.display = 'none';
        fileGroup.style.display = 'block';
        document.getElementById('law-content').required = false;
        document.getElementById('law-file').required = true;
    }
}

// Adicionar lei
document.getElementById('add-law-form').addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = document.getElementById('law-name').value.trim();
    const category = document.getElementById('law-category').value;
    const method = document.getElementById('input-method').value;

    if (!name || !category) {
        alert('Por favor, preencha todos os campos obrigatórios');
        return;
    }

    showLoading();

    try {
        let content = '';

        if (method === 'text') {
            content = document.getElementById('law-content').value.trim();
            if (!content) {
                alert('Por favor, insira o conteúdo da lei');
                hideLoading();
                return;
            }
        } else {
            const file = document.getElementById('law-file').files[0];
            if (!file) {
                alert('Por favor, selecione um arquivo');
                hideLoading();
                return;
            }

            const fileExtension = file.name.split('.').pop().toLowerCase();

            if (fileExtension === 'pdf') {
                content = await extractTextFromPDF(file);
            } else if (fileExtension === 'docx' || fileExtension === 'doc') {
                content = await extractTextFromDOCX(file);
            } else if (fileExtension === 'txt') {
                content = await extractTextFromTXT(file);
            } else {
                alert('Formato de arquivo não suportado. Use PDF, DOCX ou TXT.');
                hideLoading();
                return;
            }
        }

        const legislation = {
            name: name,
            category: category,
            content: content,
            date: new Date().toISOString()
        };

        await addLegislation(legislation);
        await updateStats();

        closeAddModal();
        alert('Lei adicionada com sucesso!');
    } catch (error) {
        console.error('Erro ao adicionar lei:', error);
        alert('Erro ao adicionar lei: ' + error.message);
    } finally {
        hideLoading();
    }
});

// Pesquisar com RAG
async function performSearch() {
    const query = document.getElementById('search-input').value.trim();
    const resultsDiv = document.getElementById('search-results');

    if (!query) {
        resultsDiv.classList.remove('active');
        return;
    }

    showLoading();

    try {
        await incrementSearchCount();
        await updateStats();

        const relevantDocs = searchRelevantDocs(query, allLaws);

        if (relevantDocs.length === 0) {
            resultsDiv.innerHTML = `
                <div style="text-align: center; padding: 20px;">
                    <h3 style="color: #e74c3c; margin-bottom: 10px;">Nenhum resultado encontrado</h3>
                    <p>Não encontramos leis relevantes para sua pesquisa. Tente usar palavras-chave diferentes.</p>
                </div>
            `;
        } else {
            const resultsHTML = relevantDocs.map(doc => {
                const law = allLaws.find(l => l.id === doc.id);
                const excerpt = extractRelevantParts(law.content, query);
                const categoryName = CATEGORY_NAMES[doc.category] || 'Outros';

                return `
                    <div class="search-result-item" onclick="viewLaw(${doc.id})">
                        <h3>${doc.name}</h3>
                        <span class="law-category" style="display: inline-block; margin-bottom: 10px;">${categoryName}</span>
                        <p>${excerpt}</p>
                        <p style="margin-top: 10px; font-size: 12px; color: #3498db;">
                            <strong>Relevância:</strong> ${(doc.score * 100).toFixed(1)}%
                        </p>
                    </div>
                `;
            }).join('');

            resultsDiv.innerHTML = `
                <h3 style="margin-bottom: 15px; color: #2c3e50;">📊 Encontramos ${relevantDocs.length} resultado(s) relevante(s):</h3>
                ${resultsHTML}
            `;
        }

        resultsDiv.classList.add('active');
    } catch (error) {
        console.error('Erro ao pesquisar:', error);
        alert('Erro ao realizar pesquisa');
    } finally {
        hideLoading();
    }
}

// Pesquisar ao pressionar Enter
document.getElementById('search-input')?.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        performSearch();
    }
});

// Loading
function showLoading() {
    document.getElementById('loading-overlay').classList.add('active');
}

function hideLoading() {
    document.getElementById('loading-overlay').classList.remove('active');
}

// Fechar modais ao clicar fora
window.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal')) {
        e.target.classList.remove('active');
    }
});

// ============================================
// INICIALIZAÇÃO
// ============================================

window.addEventListener('DOMContentLoaded', async () => {
    try {
        await initDB();
        await updateStats();

        // Adicionar leis padrão se não houver nenhuma
        const legislations = await getAllLegislations();
        if (legislations.length === 0) {
            console.log('Nenhuma legislação encontrada. Banco vazio.');
        }
    } catch (error) {
        console.error('Erro ao inicializar aplicação:', error);
        alert('Erro ao inicializar o sistema. Verifique se seu navegador suporta IndexedDB.');
    }
});
