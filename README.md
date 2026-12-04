# MailHub — cliente de e-mails híbrido

Base inicial do projeto em **React + TypeScript + Vite** (Web/PWA), **Electron** (Desktop) e **Express** (API), organizada em monorepositório npm workspaces.

> **Estado:** protótipo funcional de interface com mensagens demonstrativas. Não envia, recebe ou sincroniza e-mails reais. Não informe credenciais neste protótipo.

## Execução

Requer Node.js 22 ou superior.

```bash
npm install
npm run dev        # web: http://localhost:5173
npm run dev:api    # em outro terminal: API http://localhost:3105/health
npm run dev:desktop # com web ativo: Electron
npm run check
npm run build
npm test
```

O app desktop usa a mesma interface da Web. Em desenvolvimento, o Electron carrega `http://localhost:5173`; para distribuição futura, utiliza `apps/web/dist/index.html`.

## Escopo implementado

- Layout de três painéis, caixa de entrada demonstrativa, pesquisa local e filtros simples.
- Perfis locais demonstrativos com nome, cor, tema, densidade e orientação da leitura, salvos no armazenamento do navegador.
- Alternância de caixas/contas de demonstração e composição de rascunho **sem envio**.
- API Express com `/health` e controle de CORS por origem.
- Separação de pacotes e configuração de build.

## Próximos marcos

1. Autenticação, isolamento por usuário, políticas RLS e gestão segura de sessões.
2. Conexão OAuth do Gmail/Microsoft e IMAP/SMTP com credenciais mantidas no servidor/cofre seguro.
3. Sincronização incremental com estados persistidos, anexos e sanitização de HTML.
4. Envio real de mensagens, rascunhos, pesquisa remota e tratamento de erros.
5. Empacotamento assinado Electron, atualização segura e testes E2E.

## Segurança

Nenhuma credencial ou token é armazenado no frontend nesta fase. O Electron usa `contextIsolation`, `sandbox`, `nodeIntegration: false` e política de navegação externa restrita. O código é inicial e requer auditoria antes de conectar contas reais. Configurar HTTPS e provedor de autenticação antes de disponibilizar publicamente.
