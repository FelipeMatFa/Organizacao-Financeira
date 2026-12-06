# Meu Financeiro

Aplicação pessoal responsiva para registrar despesas, pagamentos de terceiros, investimentos, cartões e categorias. Construída com Next.js (React), TypeScript e MongoDB, pronta para deploy na Vercel.

## Requisitos

- Node.js 20+
- MongoDB Atlas ou instância MongoDB acessível
- Conta Cloudflare para ativar Turnstile CAPTCHA antes de publicar

## Rodar localmente

1. Extraia o projeto e entre na pasta.
2. Instale dependências: `npm install`
3. Copie `.env.example` para `.env.local`.
4. Preencha `MONGODB_URI`, `MONGODB_DB` e `JWT_SECRET`.
5. Execute `npm run dev` e abra `http://localhost:3000`.

O primeiro usuário pode criar a conta pela tela de login. As contas são isoladas por `userId` em todas as operações.

## CAPTCHA / Cloudflare Turnstile

A autenticação valida o token no servidor com a API oficial Siteverify. Crie um widget Turnstile no painel Cloudflare e configure:
- `TURNSTILE_SITE_KEY`
- `TURNSTILE_SECRET_KEY`

**Importante:** esta versão inclui o ponto de validação no backend e o campo para token, mas não incorpora ainda o widget visual oficial/autopreenchimento. Antes de colocar em produção, integre o script/widget oficial Turnstile no `components/AuthForm.tsx`, usando a site key, e remova o modo de teste local. Sem `TURNSTILE_SECRET_KEY`, a autenticação é permitida apenas fora de produção; em produção, falha fechada.

## Publicar na Vercel

1. Suba o repositório no GitHub.
2. Importe o repositório na Vercel.
3. Configure as variáveis do `.env.example` em Project Settings > Environment Variables.
4. Configure `APP_URL` com o domínio final.
5. Faça deploy.

## Funcionalidades incluídas

- Login e cadastro com senha armazenada via bcrypt e sessão JWT em cookie HttpOnly.
- Despesas diárias com categoria, data, valor e meio de pagamento.
- Contas/boletos de terceiros separados dos gastos pessoais.
- Carteira de investimentos por ativo, tipo e instituição.
- Gráfico de composição da carteira por tipo.
- Saldo-base mensal manual e comparação com valor atual.
- Cadastro de cartões, dia de fechamento e vencimento.
- Compras parceladas e recorrências mensais.
- Categorias personalizáveis e gráfico circular de despesas.
- Layout responsivo para celular e computador.

## Observações importantes / próximos aprimoramentos

- **Investimentos:** a comparação mensal usa o saldo-base salvo no documento `investmentSnapshots`. Registre manualmente a base no começo do mês para uma variação coerente; não é cotação automática nem rentabilidade líquida.
- **Cartões:** a soma mensal é uma estimativa das parcelas/recorrências cadastradas. O cálculo avançado de competência de fatura, virada de ciclo e compras feitas após o fechamento deve ser refinado conforme as regras de cada cartão.
- **Contas a pagar:** os registros são separados dos gastos pessoais; não são somados no gráfico de despesas.
- **Segurança:** configure Turnstile visual, rate limiting na autenticação, validação de schema no backend, política de backup do MongoDB e rotação de segredo antes de uso real. Não publique `.env.local`.
- **Uso individual:** o primeiro cadastro aberto cria uma conta. Para uso privado, após criar sua conta, implemente convite/admin ou desabilite cadastro público.

## Estrutura

- `app/` páginas e rotas API
- `components/` componentes React
- `lib/` conexão MongoDB, sessão e utilitários
