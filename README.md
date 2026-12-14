# Confina Brasil — plataforma de coleta de dados

Plataforma web interna (PWA) para os técnicos da expedição Confina Brasil
registrarem propriedades e preencherem questionários em tablets, inclusive sem internet.

## Tecnologias

- Next.js + React + Tailwind (telas)
- Supabase (banco PostgreSQL, login e regras de acesso)
- Vercel (hospedagem)

## Rodar no seu computador

1. `npm install`
2. Copie `.env.example` para `.env.local` e preencha com a URL e a chave pública do Supabase.
3. `npm run dev` e abra http://localhost:3000

## Banco de dados

Os arquivos em `supabase/migrations/` são executados, em ordem, no
SQL Editor do Supabase.

## Segurança

- Nunca coloque no código a chave `service_role`/`secret` nem a senha do banco.
- O cadastro público de usuários deve ficar desligado no Supabase; os usuários são criados pelo administrador.
