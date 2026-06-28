# Chatwoot Integrações Avançadas

Este projeto contém modificações exclusivas e independentes (arquitetura desacoplada) para o Chatwoot, injetando novas funcionalidades através do Nginx. Esta abordagem garante que você possa atualizar seu Chatwoot para novas versões no futuro sem perder ou quebrar essas funcionalidades.

## Funcionalidades Incluídas
- **Envio de GIFs (Tenor API):** Botão injetado na interface do Chatwoot que permite a busca e envio de GIFs na conversa (via Webhook + AstraCalls para WhatsApp).
- **Agendamento de Mensagens:** Microserviço em Python (APScheduler) com banco SQLite próprio para agendar e disparar mensagens automáticas via API oficial do Chatwoot.
- **AstraCalls (VoIP WhatsApp):** Integração para ligações WebRTC diretamente do painel do Chatwoot usando WhatsApp.

## Como Subir o Projeto

### 1. Requisitos
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) rodando.
- Git instalado.

### 2. Configurando o Ambiente
Crie ou edite o arquivo `.env` na raiz do projeto com as credenciais padrões e as chaves da API do Chatwoot:
```env
FRONTEND_URL=http://<SEU_IP_LOCAL>:8080
# Outras variaveis do Chatwoot...
```

Crie o arquivo `.env.gif` na raiz (utilizado pelos serviços customizados):
```env
CHATWOOT_URL=http://rails:3000
CHATWOOT_ACCOUNT_ID=1
CHATWOOT_API_TOKEN=<seu_token_da_api>
```

### 3. Rodando com o Docker Compose
Toda a orquestração foi feita no `docker-compose.yml`. Basta rodar:

```bash
docker-compose up -d --build
```
Este comando subirá o Chatwoot, banco de dados (Postgres, Redis), e nossos serviços customizados: `chatwoot-proxy` (Nginx), `gif-service`, `schedule-service` e `astracalls`.

### 4. Dica de Acesso Local
Se quiser utilizar a funcionalidade de Ligações com o microfone liberado pelo navegador, acesse utilizando: `http://localhost:8080` (devido a restrições de segurança de microfone do navegador, que requer SSL/HTTPS ou a tag localhost).
Se for testar do celular, acesse usando o IP da sua máquina (Ex: `http://192.168.0.24:8080`).
