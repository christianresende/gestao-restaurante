# 🚀 Instruções para Subir o Projeto no GitHub

O repositório Git local já foi inicializado e o commit inicial foi feito. Agora siga estes passos para conectar ao GitHub:

## Passo 1: Criar Repositório no GitHub

1. Acesse [github.com](https://github.com) e faça login
2. Clique no botão **"+"** no canto superior direito
3. Selecione **"New repository"**
4. Preencha:
   - **Repository name**: `gestao-restaurante` (ou outro nome de sua preferência)
   - **Description**: "Sistema completo de gestão para restaurantes"
   - **Visibility**: Escolha Public ou Private
   - **NÃO marque** "Initialize this repository with a README" (já temos um)
5. Clique em **"Create repository"**

## Passo 2: Conectar o Repositório Local ao GitHub

Execute os seguintes comandos no terminal (substitua `SEU_USUARIO` pelo seu usuário do GitHub):

```bash
cd "C:\Users\Windows\Desktop\vibe coding"

# Adicionar o repositório remoto
git remote add origin https://github.com/SEU_USUARIO/gestao-restaurante.git

# Renomear a branch principal para 'main' (se necessário)
git branch -M main

# Enviar o código para o GitHub
git push -u origin main
```

## Passo 3: Autenticação

Se solicitado, você precisará autenticar:

### Opção 1: Personal Access Token (Recomendado)
1. Vá em GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic)
2. Gere um novo token com permissões `repo`
3. Use o token como senha quando solicitado

### Opção 2: GitHub CLI
```bash
# Instalar GitHub CLI (se ainda não tiver)
# Depois executar:
gh auth login
```

## Comandos Úteis para o Futuro

```bash
# Ver status das alterações
git status

# Adicionar arquivos modificados
git add .

# Fazer commit
git commit -m "descrição das alterações"

# Enviar para o GitHub
git push

# Baixar alterações do GitHub
git pull
```

## Estrutura do Repositório

O repositório contém:
- ✅ Código fonte completo do sistema
- ✅ Schema do banco de dados (Supabase)
- ✅ README completo em português
- ✅ Arquivo `.gitignore` configurado
- ✅ Todas as dependências no `package.json`

**Importante**: O arquivo `.env` NÃO foi commitado (está no `.gitignore`), então você precisará criar um novo no servidor/deploy com as variáveis de ambiente.

---

Pronto! Seu código está versionado e pronto para deploy! 🎉

