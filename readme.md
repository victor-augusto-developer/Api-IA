# Api-IA

Proxy HTTP para provedores de IA com autenticação, streaming SSE, painel de consumo e persistência SQLite/SQL.js.

## Requisitos
- Node.js 20 ou superior
- Chave de API do OpenRouter
- npm install

## Configuração
Copie .env.example para .env e configure:

| Variável | Obrigatória | Descrição |
| --- | --- | --- |
| OPENROUTER_API_KEY | Sim | Chave privada do provedor |
| OPENROUTER_MODEL | Não | Modelo; padrão openrouter/auto |
| API_KEY | Sim para usar a API | Segredo de cliente com pelo menos 32 caracteres |
| DASHBOARD_USER | Sim para o painel | Usuário HTTP Basic |
| DASHBOARD_PASSWORD | Sim para o painel | Senha com pelo menos 16 caracteres |
| PORT | Não | Porta; padrão 8080 |
| RUNTIME | Não | desktop (padrão) ou termux |
| API_RATE_LIMIT | Não | Requisições/minuto por IP; padrão 20 |
| CHAT_RATE_LIMIT | Não | Mensagens/minuto por IP; padrão 10 |
| NODE_ENV | Não | Use production em produção |

Gere segredos aleatórios e exclusivos. Não publique seu arquivo .env nem coloque chaves no frontend ou no repositório.

## Executar
1. npm install
2. npm test
3. npm start

Para desenvolvimento, use npm run dev.

## API de chat completions
POST /v1/chat/completions

Cabeçalho obrigatório: Authorization: Bearer SUA_API_KEY.

Corpo JSON:
{
  "messages": [
    { "role": "user", "content": "Olá!" }
  ]
}

A resposta é enviada como Server-Sent Events (SSE). O cliente deve ler os eventos data: até [DONE].

## Painel
Acesse / e autentique usando DASHBOARD_USER e DASHBOARD_PASSWORD no diálogo HTTP Basic do navegador. As rotas do painel, estatísticas, chat interno e reset do banco exigem autenticação.

## Saúde
GET /health retorna { "status": "ok" }. Não expõe configurações ou segredos.

## Segurança e limites
- API protegida por Bearer API key.
- Painel protegido por HTTP Basic; use HTTPS fora da máquina local.
- Limites de tamanho do JSON, mensagens e histórico.
- Rate limit em memória por IP (não compartilhado entre processos/instâncias).
- Endpoint de reset exige também cabeçalho de confirmação.
- A chave do provedor permanece exclusivamente no backend.

Para implantação pública, coloque o serviço atrás de HTTPS/reverse proxy, configure limites também no proxy e use armazenamento compartilhado para rate limiting. O limitador embutido é simples e adequado a uma única instância; não substitui proteção distribuída contra abuso.

## Banco de dados
Desktop usa SQLite nativo. Termux usa SQL.js e persiste o arquivo após alterações. Faça backup regular de database/usage.db; não exponha essa pasta como conteúdo estático.

## Testes
npm test executa testes nativos do Node para validação de mensagens. Testes de integração com o provedor exigem credenciais e não são executados automaticamente.
