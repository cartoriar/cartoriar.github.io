# CartorIAr - Chatbot de Legislação

Sistema completo de chatbot que responde perguntas baseadas em legislações cadastradas, com suporte para upload de arquivos PDF/DOCX e links.

## 🚀 Funcionalidades

### 📚 Cadastro de Legislações

O sistema suporta três formas de cadastro de legislação:

1. **Upload de Arquivos**
   - PDF (.pdf)
   - DOCX/DOC (.docx, .doc)
   - TXT (.txt)

2. **Cadastro via Link**
   - URLs diretas para documentos HTML
   - Extração automática de conteúdo

3. **Texto Direto**
   - Cole o texto da legislação diretamente
   - Ideal para trechos específicos

### 🤖 Motor de Busca Inteligente

- **Algoritmo TF-IDF**: Busca baseada em relevância semântica
- **Tokenização e Normalização**: Processamento avançado de texto
- **Extração de Trechos Relevantes**: Mostra apenas as partes mais importantes
- **Múltiplas Fontes**: Consulta em todas as legislações cadastradas

### 💬 Interface de Chat

- Design moderno e responsivo
- Histórico de conversas
- Indicação de fontes utilizadas
- Animações suaves
- Totalmente funcional offline após carregamento inicial

### 💾 Armazenamento Local

- **IndexedDB**: Banco de dados local no navegador
- **Persistência**: Dados mantidos mesmo após fechar o navegador
- **Privacidade**: Todos os dados ficam apenas no seu dispositivo

## 🛠️ Tecnologias Utilizadas

- **HTML5**: Estrutura da aplicação
- **CSS3**: Estilização moderna e responsiva
- **JavaScript (ES6+)**: Lógica da aplicação
- **IndexedDB**: Armazenamento local
- **PDF.js**: Processamento de arquivos PDF
- **Mammoth.js**: Processamento de arquivos DOCX

## 📖 Como Usar

### 1. Cadastrar Legislações

1. Clique na aba "Gerenciar"
2. Escolha o método de cadastro:
   - **Por Arquivo**: Dê um nome e selecione o arquivo
   - **Por Link**: Informe nome e URL do documento
   - **Por Texto**: Informe nome e cole o texto
3. Clique em "Cadastrar"

### 2. Fazer Perguntas

1. Na aba "Chat", digite sua pergunta na caixa de texto
2. Pressione Enter ou clique em "Enviar"
3. O chatbot buscará nas legislações cadastradas e responderá
4. As fontes consultadas serão exibidas abaixo da resposta

### 3. Gerenciar Legislações

- Visualize todas as legislações cadastradas na sidebar
- Delete legislações clicando no botão 🗑️
- Acompanhe as estatísticas (total de legislações e conversas)

## 🔍 Como Funciona a Busca

### Algoritmo TF-IDF (Term Frequency-Inverse Document Frequency)

1. **Tokenização**: O texto é dividido em palavras-chave
2. **Normalização**: Remove acentos e pontuação
3. **Cálculo TF-IDF**:
   - TF (Term Frequency): Frequência do termo no documento
   - IDF (Inverse Document Frequency): Raridade do termo entre documentos
4. **Ranking**: Documentos são ordenados por relevância
5. **Extração**: Trechos mais relevantes são extraídos e exibidos

### Exemplo

**Pergunta:** "Como funciona o registro de imóveis?"

**Processo:**
1. Sistema identifica termos-chave: `registro`, `imoveis`
2. Busca em todas as legislações cadastradas
3. Calcula relevância usando TF-IDF
4. Extrai trechos que mencionam esses termos
5. Apresenta resposta ordenada por relevância

## 📊 Estrutura do Projeto

```
cartoriar.github.io/
├── index.html          # Página principal do chatbot
├── index-old.html      # Backup da página antiga
├── chatbot.html        # Template do chatbot (backup)
├── js/
│   └── app.js         # Lógica principal da aplicação
├── css/               # (Estilos inline no HTML)
├── data/              # (Dados no IndexedDB do navegador)
└── README.md          # Esta documentação
```

## 🔧 Instalação e Deploy

### GitHub Pages

1. O site já está configurado para GitHub Pages
2. Acesse: `https://[seu-usuario].github.io/cartoriar.github.io`
3. Pronto para usar!

### Local

1. Clone o repositório
2. Abra `index.html` em um navegador moderno
3. Pronto!

## 🌐 Compatibilidade

### Navegadores Suportados

- ✅ Chrome/Edge (versão 80+)
- ✅ Firefox (versão 75+)
- ✅ Safari (versão 13+)
- ✅ Opera (versão 67+)

### Requisitos

- JavaScript habilitado
- IndexedDB suportado
- Conexão com internet (apenas para carregar bibliotecas externas)

## 📱 Responsividade

O sistema é totalmente responsivo e funciona perfeitamente em:

- 💻 Desktop
- 📱 Tablets
- 📱 Smartphones

## 🔒 Privacidade e Segurança

- **100% Local**: Todos os dados ficam no seu navegador
- **Sem Servidor**: Não há envio de dados para servidores externos
- **Sem Rastreamento**: Nenhum dado de uso é coletado
- **Open Source**: Código totalmente auditável

## 🚀 Melhorias Futuras

- [ ] Integração com APIs de IA (GPT, Claude, etc.)
- [ ] Export/Import de legislações
- [ ] Busca avançada com filtros
- [ ] Comparação entre legislações
- [ ] Anotações e marcações
- [ ] Compartilhamento de conversas
- [ ] Modo escuro
- [ ] PWA (Progressive Web App)

## 📝 Exemplos de Uso

### Exemplo 1: Registro de Imóveis

**Pergunta:** "Quais são os registros necessários na matrícula do imóvel?"

**Resposta Esperada:**
- Lista dos tipos de registro (Art. 54 da Lei 13.097/2015)
- Informações sobre averbações
- Requisitos legais

### Exemplo 2: Constrição Judicial

**Pergunta:** "Como funciona a averbação de constrição judicial?"

**Resposta Esperada:**
- Procedimentos de averbação (Art. 54, inciso II)
- Requisitos do CPC
- Prazos e responsabilidades

## 🤝 Contribuindo

Este é um projeto open source. Contribuições são bem-vindas!

1. Fork o projeto
2. Crie uma branch para sua feature
3. Commit suas mudanças
4. Push para a branch
5. Abra um Pull Request

## 📄 Licença

Este projeto é de código aberto e está disponível sob a licença MIT.

## 👨‍💻 Desenvolvedor

Desenvolvido para auxiliar profissionais do direito e cartórios no acesso rápido à informações legislativas.

---

**CartorIAr** - Inteligência Artificial para Legislação Cartorária 🏛️🤖
