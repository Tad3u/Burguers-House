# 🍔 Burguer's House Delivery

Sistema completo de delivery para hamburgueria artesanal, construído com Next.js 15, TypeScript, Tailwind CSS e Supabase.

## ✨ Funcionalidades

### 👤 Autenticação
- **Registro de usuários** - Criação de conta com nome, email e senha
- **Login com email/senha** - Autenticação segura
- **Login com Google** - Autenticação via OAuth do Google
- **Área administrativa** - Dashboard exclusivo para administradores
- **Proteção de rotas** - Redirecionamento automático para login

### 🛒 Sistema de Pedidos
- **Cardápio público** - Visualização sem necessidade de login
- **Carrinho de compras** - Adicione e gerencie itens
- **Finalização de pedido** - Formulário completo com dados de entrega
- **Acompanhamento em tempo real** - Status do pedido (Preparando, Saiu para entrega, Entregue)

### 👑 Administração
- **Dashboard administrativo** - Visão geral do negócio
- **Gerenciamento de pedidos** - Atualize status dos pedidos
- **Gerenciamento de produtos** - CRUD completo do cardápio
- **Gerenciamento de usuários** - Visualize e edite perfis

## 🚀 Tecnologias

- **Frontend**: Next.js 15, React 19, TypeScript
- **Estilização**: Tailwind CSS 3, class-variance-authority, clsx
- **Autenticação**: Supabase Auth (email/senha + Google OAuth)
- **Banco de Dados**: Supabase PostgreSQL
- **Estado**: React Context API
- **Notificações**: React Hot Toast
- **Ícones**: Lucide React

## 📋 Pré-requisitos

- Node.js 20+
- Conta no Supabase
- Git

## 🛠️ Instalação

1. **Clone o repositório**
   ```bash
   git clone https://github.com/seu-usuario/burgers-house-delivery
   cd burgers-house-delivery
Instale as dependências

bash
npm install
Configure as variáveis de ambiente

Crie um arquivo .env.local:

env
NEXT_PUBLIC_SUPABASE_URL=sua_url_do_supabase
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua_chave_anon_do_supabase
Configure o Supabase

Execute os seguintes SQLs no SQL Editor do Supabase:

sql
-- Criar tabela de perfis
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    phone TEXT,
    address TEXT,
    role TEXT DEFAULT 'cliente',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Criar tabela de produtos
CREATE TABLE public.products (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    image TEXT,
    category_id INT,
    is_available BOOLEAN DEFAULT true,
    preparation_time INT DEFAULT 20,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Criar tabela de pedidos
CREATE TABLE public.orders (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id),
    items JSONB NOT NULL,
    total DECIMAL(10,2) NOT NULL,
    status TEXT DEFAULT 'Pendente',
    delivery_address TEXT NOT NULL,
    payment_method TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Trigger para criar perfil automaticamente
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, name, role)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
        CASE 
            WHEN NEW.email = 'admin@burgershouse.com' THEN 'admin'
            ELSE 'cliente'
        END
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();
Configure autenticação com Google

No Supabase:

Vá para Authentication → Providers → Google

Ative e configure com Client ID e Secret do Google Cloud Console

No Google Cloud Console:

Crie um projeto

Configure OAuth 2.0

URIs de redirecionamento: https://seu-projeto.supabase.co/auth/v1/callback

Execute o projeto

bash
npm run dev
Acesse

text
http://localhost:3000
📁 Estrutura do Projeto
text
src/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── admin/
│   │   ├── page.tsx           # Dashboard admin
│   │   ├── products/          # Gerenciar produtos
│   │   └── users/             # Gerenciar usuários
│   ├── cart/page.tsx          # Carrinho de compras
│   ├── orders/
│   │   ├── page.tsx           # Lista de pedidos
│   │   └── [id]/page.tsx      # Acompanhamento
│   ├── layout.tsx
│   └── page.tsx               # Cardápio público
├── components/
│   └── Header.tsx
├── contexts/
│   └── AuthContext.tsx
├── utils/
│   └── supabase/
│       ├── client.ts
│       └── server.ts
└── middleware.ts              # Proteção de rotas
🔄 Fluxo de Funcionamento
Cliente
Visualiza cardápio sem login

Adiciona itens ao carrinho

Faz login ou cadastro

Preenche dados de entrega

Confirma pedido

Acompanha status em tempo real

Administrador
Login com credenciais admin

Acessa dashboard

Gerencia pedidos (atualiza status)

Gerencia produtos (CRUD)

Gerencia usuários

🎨 Personalização
Cores
Modifique as cores no tailwind.config.js ou globals.css:

css
@layer base {
  :root {
    --primary: #f97316;
    --secondary: #ea580c;
  }
}
Temas
O sistema suporta tema claro/escuro via classes Tailwind.

🚀 Deploy
Vercel (Recomendado)
bash
npm run build
Conecte seu repositório à Vercel e adicione as variáveis de ambiente.

Outras plataformas
Netlify

Railway

DigitalOcean

🔒 Variáveis de Ambiente
Variável	Descrição
NEXT_PUBLIC_SUPABASE_URL	URL do seu projeto Supabase
NEXT_PUBLIC_SUPABASE_ANON_KEY	Chave anônima do Supabase
📝 Comandos Úteis
bash
# Desenvolvimento
npm run dev

# Build de produção
npm run build

# Iniciar produção
npm start

# Verificar tipos TypeScript
npm run type-check

# Lint do código
npm run lint
🤝 Contribuição
Fork o projeto

Crie sua branch (git checkout -b feature/nova-feature)

Commit suas mudanças (git commit -m 'Adiciona nova feature')

Push para a branch (git push origin feature/nova-feature)

Abra um Pull Request

📄 Licença
MIT © Burguer's House

🙏 Agradecimentos
Next.js

Supabase

Tailwind CSS

Lucide Icons

Desenvolvido com ❤️ para a Burguer's House