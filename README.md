# 🍽️ Sistema de Gestão de Restaurante

Sistema completo de gestão para restaurantes com interface moderna, responsiva e multi-tenant. Desenvolvido com React, TypeScript, Tailwind CSS, Shadcn UI e Supabase.

## 📋 Índice

- [Funcionalidades](#funcionalidades)
- [Tecnologias](#tecnologias)
- [Pré-requisitos](#pré-requisitos)
- [Instalação](#instalação)
- [Configuração do Supabase](#configuração-do-supabase)
- [Configuração do Ambiente](#configuração-do-ambiente)
- [Executando o Projeto](#executando-o-projeto)
- [Estrutura do Projeto](#estrutura-do-projeto)
- [Deploy](#deploy)
- [Uso do Sistema](#uso-do-sistema)
- [Troubleshooting](#troubleshooting)

## ✨ Funcionalidades

### 🔐 Autenticação
- Login e cadastro de usuários
- Reset de senha por e-mail
- Integração completa com Supabase Auth
- Proteção de rotas

### 📊 Dashboard
- Visualização de métricas do dia
- Cards de resumo: vendas, pedidos, reservas, mesas
- Vendas do mês
- Alertas de estoque baixo

### 🪑 Gerenciamento de Mesas
- Lista de mesas com status (livre/ocupada/reservada)
- Ações rápidas para alterar status
- Controle de capacidade

### 🛒 Pedidos
- Cadastro e edição de pedidos
- Associação com mesas
- Controle de status (em preparo, pronto, entregue, cancelado)
- Visualização de itens do pedido

### 📱 Cardápio Digital
- CRUD completo de pratos e bebidas
- Organização por categorias
- Upload de imagens
- Ativação/desativação de itens

### 📦 Gestão de Estoque
- Controle de ingredientes e produtos
- Alertas visuais para baixo estoque
- Unidades de medida personalizáveis
- Estoque mínimo configurável

### 📅 Reservas
- Registro de reservas de mesas
- Informações do cliente
- Visualização de reservas futuras e passadas
- Controle de status

### 📈 Relatórios
- Vendas por período
- Produtos mais vendidos
- Ocupação de mesas
- Exportação em CSV

### 👥 Funcionários
- CRUD de funcionários
- Níveis de acesso (admin, garçom, cozinha)
- Controle de status ativo/inativo

### ⚙️ Configurações
- Dados do restaurante
- Upload de logo
- Horário de funcionamento
- Integração Stripe (preparado)

## 🛠️ Tecnologias

- **Frontend:**
  - React 18
  - TypeScript
  - Tailwind CSS
  - Shadcn UI
  - React Router DOM
  - React Hook Form
  - Lucide React (ícones)

- **Backend:**
  - Supabase (PostgreSQL, Auth, Storage)
  - Row Level Security (RLS)

- **Ferramentas:**
  - Vite
  - ESLint
  - Git

## 📦 Pré-requisitos

- Node.js 18+ e npm/yarn
- Conta no Supabase (gratuita)
- Git

## 🚀 Instalação

1. **Clone o repositório:**
```bash
git clone <url-do-repositorio>
cd gestao-restaurante
```

2. **Instale as dependências:**
```bash
npm install
# ou
yarn install
```

## 🗄️ Configuração do Supabase

### 1. Criar Projeto no Supabase

1. Acesse [supabase.com](https://supabase.com)
2. Crie uma conta ou faça login
3. Crie um novo projeto
4. Anote a URL do projeto e as chaves de API

### 2. Executar Schema SQL

1. No painel do Supabase, vá em **SQL Editor**
2. Abra o arquivo `supabase/schema.sql`
3. Copie todo o conteúdo e execute no SQL Editor
4. Isso criará todas as tabelas, relacionamentos e políticas RLS

### 3. Criar Buckets de Storage

1. No painel do Supabase, vá em **Storage**
2. Crie os seguintes buckets:
   - `cardapio-images` (público)
   - `restaurante-logos` (público)

### 4. Configurar Políticas de Storage

Para cada bucket criado, adicione políticas RLS:

**cardapio-images:**
```sql
-- Política para leitura pública
CREATE POLICY "Imagens do cardápio são públicas"
ON storage.objects FOR SELECT
USING (bucket_id = 'cardapio-images');

-- Política para upload (apenas usuários autenticados do restaurante)
CREATE POLICY "Usuários podem fazer upload de imagens"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'cardapio-images' AND
  auth.role() = 'authenticated'
);
```

**restaurante-logos:**
```sql
-- Política para leitura pública
CREATE POLICY "Logos são públicos"
ON storage.objects FOR SELECT
USING (bucket_id = 'restaurante-logos');

-- Política para upload
CREATE POLICY "Usuários podem fazer upload de logos"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'restaurante-logos' AND
  auth.role() = 'authenticated'
);
```

## 🔧 Configuração do Ambiente

1. **Crie um arquivo `.env` na raiz do projeto:**
```env
VITE_SUPABASE_URL=sua-url-do-supabase
VITE_SUPABASE_ANON_KEY=sua-chave-anon-key
```

2. **Obtenha as credenciais:**
   - No painel do Supabase, vá em **Settings > API**
   - Copie a **URL** do projeto
   - Copie a **anon/public key**

3. **Cole no arquivo `.env`:**
```env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon-key-aqui
```

## ▶️ Executando o Projeto

1. **Inicie o servidor de desenvolvimento:**
```bash
npm run dev
# ou
yarn dev
```

2. **Acesse no navegador:**
```
http://localhost:5173
```

3. **Para build de produção:**
```bash
npm run build
# ou
yarn build
```

## 📁 Estrutura do Projeto

```
gestao-restaurante/
├── public/
├── src/
│   ├── components/
│   │   ├── layout/          # Layout principal
│   │   └── ui/              # Componentes Shadcn UI
│   ├── contexts/            # Contextos React (Auth)
│   ├── lib/                 # Utilitários e configurações
│   ├── pages/
│   │   ├── auth/            # Login, cadastro, reset senha
│   │   ├── dashboard/        # Dashboard principal
│   │   ├── mesas/           # Gerenciamento de mesas
│   │   ├── pedidos/         # Sistema de pedidos
│   │   ├── cardapio/        # Cardápio digital
│   │   ├── estoque/         # Gestão de estoque
│   │   ├── reservas/        # Reservas de mesas
│   │   ├── relatorios/      # Relatórios
│   │   ├── funcionarios/    # Gestão de funcionários
│   │   └── configuracoes/   # Configurações gerais
│   ├── App.tsx              # Componente principal
│   ├── main.tsx             # Entry point
│   └── index.css            # Estilos globais
├── supabase/
│   └── schema.sql           # Schema do banco de dados
├── .env                     # Variáveis de ambiente
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## 🚢 Deploy

### Deploy no Vercel (Recomendado)

1. **Instale a CLI da Vercel:**
```bash
npm i -g vercel
```

2. **Faça login:**
```bash
vercel login
```

3. **Configure as variáveis de ambiente:**
   - No painel da Vercel, vá em **Settings > Environment Variables**
   - Adicione:
     - `VITE_SUPABASE_URL`
     - `VITE_SUPABASE_ANON_KEY`

4. **Faça o deploy:**
```bash
vercel
```

### Deploy no Netlify

1. **Instale a CLI do Netlify:**
```bash
npm i -g netlify-cli
```

2. **Faça login:**
```bash
netlify login
```

3. **Crie um arquivo `netlify.toml`:**
```toml
[build]
  command = "npm run build"
  publish = "dist"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

4. **Configure as variáveis de ambiente no painel do Netlify**

5. **Faça o deploy:**
```bash
netlify deploy --prod
```

### Deploy via GitHub Actions

1. Crie um arquivo `.github/workflows/deploy.yml`:
```yaml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm install
      - run: npm run build
      - uses: vercel/action@v1
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.ORG_ID }}
          vercel-project-id: ${{ secrets.PROJECT_ID }}
```

## 📖 Uso do Sistema

### Primeiro Acesso

1. **Criar conta:**
   - Acesse `/cadastro`
   - Preencha nome, e-mail e senha
   - Confirme o e-mail (verifique a caixa de entrada)

2. **Criar restaurante:**
   - Após o login, você precisará criar um registro na tabela `restaurantes`
   - Execute no SQL Editor do Supabase:
   ```sql
   INSERT INTO restaurantes (id, nome)
   VALUES (auth.uid(), 'Nome do Seu Restaurante');
   ```

3. **Associar usuário ao restaurante:**
   ```sql
   INSERT INTO usuarios (id, restaurante_id, email, nome, cargo)
   VALUES (
     auth.uid(),
     auth.uid(), -- ou o ID do restaurante criado
     'seu@email.com',
     'Seu Nome',
     'admin'
   );
   ```

### Fluxo de Trabalho

1. **Configuração Inicial:**
   - Acesse **Configurações** e preencha os dados do restaurante
   - Cadastre mesas em **Mesas**
   - Adicione itens ao **Cardápio**
   - Configure o **Estoque**

2. **Operação Diária:**
   - Visualize métricas no **Dashboard**
   - Gerencie **Reservas**
   - Crie e acompanhe **Pedidos**
   - Monitore o **Estoque**

3. **Relatórios:**
   - Acesse **Relatórios** para análises
   - Exporte dados em CSV

## 🔒 Segurança

- **Row Level Security (RLS)** ativado em todas as tabelas
- Cada restaurante só acessa seus próprios dados
- Autenticação via Supabase Auth
- Políticas de acesso baseadas em cargo (admin, garçom, cozinha)

## 🐛 Troubleshooting

### Erro: "Variáveis de ambiente do Supabase não configuradas"
- Verifique se o arquivo `.env` existe e está na raiz
- Confirme que as variáveis começam com `VITE_`
- Reinicie o servidor de desenvolvimento

### Erro: "Row Level Security policy violation"
- Verifique se executou o `schema.sql` completo
- Confirme que o usuário está associado a um restaurante na tabela `usuarios`

### Imagens não aparecem
- Verifique se os buckets de storage foram criados
- Confirme as políticas RLS dos buckets
- Verifique se o arquivo foi enviado corretamente

### Erro ao fazer login
- Confirme que o e-mail foi verificado
- Verifique se o usuário existe na tabela `usuarios`
- Confirme que o usuário está associado a um restaurante

## 📝 Licença

Este projeto está sob a licença MIT.

## 🤝 Contribuindo

Contribuições são bem-vindas! Sinta-se à vontade para abrir issues ou pull requests.

## 📧 Suporte

Para dúvidas ou problemas, abra uma issue no repositório.

---

Desenvolvido com ❤️ para facilitar a gestão de restaurantes.

