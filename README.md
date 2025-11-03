# CartorIAr - Biblioteca de Leis de Registro de Imóveis

Sistema inteligente de consulta e pesquisa de legislação relacionada a Registro de Imóveis, com busca avançada usando RAG (Retrieval Augmented Generation).

## 🚀 Funcionalidades

### 🔍 Busca Inteligente com RAG
- Sistema de busca semântica usando algoritmo TF-IDF
- Indexação automática de documentos
- Extração de trechos relevantes das leis
- Ordenação por relevância com score percentual
- Suporte para stopwords em português
- Busca em tempo real com resultados instantâneos

### 📚 Biblioteca Organizada
- **Organização por categorias:**
  - Alienação Fiduciária
  - Usucapião
  - Penhora e Constrições
  - Normas de Registro
  - Outros
- Interface em cards com preview do conteúdo
- Visualização completa das leis em modal
- Filtros por categoria com contadores
- Layout responsivo em grid

### ⚙️ Gerenciamento de Leis
- Adicionar leis por texto direto
- Upload de arquivos PDF, DOCX e TXT com processamento automático
- Extração automática de texto de documentos
- Categorização obrigatória
- Exclusão de leis com confirmação
- Persistência local usando IndexedDB

### 📊 Estatísticas
- Total de leis cadastradas
- Número de categorias ativas
- Contagem de pesquisas realizadas
- Atualização em tempo real

## 📖 Leis Pré-cadastradas

O sistema vem com 5 leis importantes pré-cadastradas:

1. **Lei 13.097/2015** - Alienação Fiduciária e Registro (Categoria: Alienação Fiduciária)
2. **Lei 14.382/2022** - Usucapião Extrajudicial (Categoria: Usucapião)
3. **Lei 6.015/1973** - Lei de Registros Públicos (Categoria: Normas de Registro)
4. **CPC/2015 Art. 828** - Averbação de Penhora (Categoria: Penhora e Constrições)
5. **Lei 10.931/2004** - Patrimônio de Afetação e Incorporação Imobiliária (Categoria: Normas de Registro)

## 🛠️ Tecnologias Utilizadas

- **Frontend**: HTML5, CSS3, JavaScript (Vanilla ES6+)
- **Banco de Dados**: IndexedDB (navegador)
- **Processamento de Documentos**:
  - PDF.js v3.11.174 para arquivos PDF
  - Mammoth.js v1.6.0 para arquivos DOCX
- **Algoritmo de Busca**: TF-IDF (Term Frequency-Inverse Document Frequency)
- **Interface**: Design moderno com animações CSS3

## 📖 Como Usar

### 🔎 Pesquisar Leis
1. Digite sua pergunta no campo de pesquisa no topo da página
   - Exemplo: "Como funciona a alienação fiduciária?"
   - Exemplo: "O que diz sobre usucapião extrajudicial?"
2. Clique em "Pesquisar" ou pressione Enter
3. Visualize os resultados ordenados por relevância
4. Clique em qualquer resultado para ver o texto completo da lei

### ➕ Adicionar Nova Lei
1. Clique no botão "+ Adicionar Lei"
2. Preencha o nome da lei (ex: "Lei 6.766/1979")
3. Selecione a categoria apropriada
4. Escolha o método de entrada:
   - **Texto Direto**: Cole o texto completo da lei no campo
   - **Upload de Arquivo**: Faça upload de um PDF, DOCX ou TXT
5. Clique em "Adicionar Lei"
6. A lei será processada e adicionada à biblioteca

### 🏷️ Filtrar por Categoria
- Use os botões de filtro coloridos para visualizar apenas leis de uma categoria específica
- Clique em "Todas" para ver todas as leis cadastradas
- Os filtros atualizam instantaneamente a visualização

### 👁️ Visualizar Lei Completa
- Clique em "Ver Completo" em qualquer card de lei
- A lei completa será exibida em um modal com scroll
- Clique no X ou fora do modal para fechar

### 🗑️ Excluir Lei
- Clique em "Excluir" no card da lei
- Confirme a exclusão no diálogo
- A lei será removida permanentemente do banco de dados

## 📁 Estrutura do Projeto

```
cartoriar.github.io/
├── index.html              # Página principal da biblioteca
├── js/
│   ├── app.js             # Lógica principal da aplicação
│   └── init-data.js       # Dados iniciais (leis pré-cadastradas)
├── chatbot.html           # (Legado - versão anterior)
├── index-old.html         # (Backup da versão anterior)
└── README.md              # Esta documentação
```

## 🧠 Funcionamento do RAG

O sistema RAG (Retrieval Augmented Generation) funciona em 3 etapas:

### 1. Indexação
- Todas as leis são tokenizadas e processadas
- É calculado o TF-IDF (Term Frequency-Inverse Document Frequency) para cada termo
- São removidas stopwords em português (de, da, do, para, com, etc.)
- Texto é normalizado (remoção de acentos, pontuação, lowercase)

### 2. Busca
- A query do usuário é tokenizada da mesma forma que os documentos
- É calculada a similaridade cosseno entre a query e cada documento
- São aplicados bônus adicionais:
  - +2.0 pontos para matches exatos no conteúdo
  - +0.5 pontos para matches no nome da lei
- Documentos são ordenados por score de relevância

### 3. Recuperação
- Os 5 documentos mais relevantes são selecionados
- Para cada documento, são extraídas as 4 sentenças mais relevantes
- Sentenças são pontuadas pela presença de termos da query
- Resultados são apresentados com:
  - Nome da lei
  - Categoria
  - Trechos relevantes
  - Score de relevância em percentual

## 🌐 Compatibilidade

O sistema funciona em navegadores modernos que suportam:
- IndexedDB (armazenamento local)
- ES6+ JavaScript (Promises, Async/Await, Arrow Functions)
- FileReader API (para upload de arquivos)
- CSS Grid e Flexbox

### Testado em:
- ✅ Chrome/Edge 90+
- ✅ Firefox 88+
- ✅ Safari 14+
- ✅ Opera 76+

### Não funciona em:
- ❌ Internet Explorer (qualquer versão)
- ❌ Navegadores muito antigos sem suporte a ES6

## 📱 Responsividade

O sistema é totalmente responsivo e se adapta a:
- 💻 **Desktop** (1920px+): Layout em grid com 3-4 colunas
- 💻 **Laptop** (1024px-1919px): Layout em grid com 2-3 colunas
- 📱 **Tablet** (768px-1023px): Layout em grid com 2 colunas
- 📱 **Mobile** (< 768px): Layout em coluna única

## 🔒 Privacidade e Segurança

- **100% Local**: Todos os dados ficam no IndexedDB do seu navegador
- **Sem Servidor**: Não há envio de dados para servidores externos
- **Sem Rastreamento**: Nenhum dado de uso é coletado ou enviado
- **Offline-First**: Funciona completamente offline após primeiro carregamento
- **Open Source**: Código totalmente auditável no GitHub

## 🎨 Interface

### Design Moderno
- Gradiente roxo/azul no fundo
- Cards com hover effects
- Modais elegantes
- Animações suaves
- Loading indicators

### Cores
- Primário: #3498db (Azul)
- Secundário: #2c3e50 (Cinza escuro)
- Sucesso: #27ae60 (Verde)
- Erro: #e74c3c (Vermelho)
- Background: Gradiente #667eea → #764ba2

## 🚀 Melhorias Futuras

Planejadas:
- [ ] Exportação de leis em PDF
- [ ] Compartilhamento de resultados de pesquisa via link
- [ ] Histórico de pesquisas salvo
- [ ] Sistema de favoritos/marcadores
- [ ] Busca avançada com operadores booleanos (AND, OR, NOT)
- [ ] Filtro por data/ano da lei
- [ ] Tags/palavras-chave customizáveis
- [ ] Integração com APIs governamentais de legislação
- [ ] Modo escuro
- [ ] PWA (Progressive Web App) com instalação
- [ ] Sincronização entre dispositivos (opcional)
- [ ] Anotações e comentários nas leis
- [ ] Comparação lado a lado de leis
- [ ] Exportação/importação do banco de dados

## 📝 Exemplos de Pesquisa

### Exemplo 1: Alienação Fiduciária
**Pergunta:** "Como funciona o registro da alienação fiduciária?"

**Resultado Esperado:**
- Lei 13.097/2015, Art. 56
- Trechos sobre direito real de aquisição e garantia
- Score alto devido ao match exato

### Exemplo 2: Usucapião
**Pergunta:** "Procedimento de usucapião extrajudicial"

**Resultado Esperado:**
- Lei 14.382/2022
- Artigos sobre documentação necessária
- Prazos e notificações

### Exemplo 3: Penhora
**Pergunta:** "Como averbar penhora de imóvel?"

**Resultado Esperado:**
- CPC/2015 Art. 828
- Procedimentos de averbação
- Efeitos do registro

## 🔧 Instalação

### GitHub Pages (Recomendado)
1. Acesse: `https://[seu-usuario].github.io/cartoriar.github.io`
2. Pronto! Sem necessidade de instalação

### Local
1. Clone o repositório:
   ```bash
   git clone https://github.com/[seu-usuario]/cartoriar.github.io.git
   ```
2. Abra `index.html` em um navegador moderno
3. Pronto para usar!

### Servidor Local (Opcional)
```bash
# Python 3
python -m http.server 8000

# Node.js com http-server
npx http-server

# Acesse: http://localhost:8000
```

## 🤝 Contribuindo

Contribuições são bem-vindas! Para contribuir:

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/NovaFeature`)
3. Commit suas mudanças (`git commit -m 'Adiciona nova feature'`)
4. Push para a branch (`git push origin feature/NovaFeature`)
5. Abra um Pull Request

## 📄 Licença

Este projeto é de código aberto e está disponível sob a licença MIT.

## 👨‍💻 Autor

**CartorIAr** - Sistema desenvolvido para facilitar o acesso e consulta à legislação de Registro de Imóveis por profissionais do direito, cartórios e estudantes.

---

**CartorIAr** - Biblioteca Inteligente de Leis de Registro de Imóveis 📚⚖️🤖
