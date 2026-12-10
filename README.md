# MailHub

Cliente de e-mail com interface React/Vite e aplicativo desktop Electron. O modo web de demonstração não substitui o aplicativo desktop para o Gmail.

## Abrir no Windows

Na pasta em que você já usa o MailHub, dê dois cliques em **Abrir-MailHub.cmd**. Não precisa manter o PowerShell aberto nem entrar novamente nas contas por causa de um reinício.

- **Primeira preparação ou atualização:** depois de baixar a versão desejada, rode **Preparar-MailHub.cmd** uma vez. Ele instala as dependências do projeto e monta a interface local. É necessário Node.js 22.13+ na linha 22, ou Node.js 24+. Encerre o MailHub antes de preparar uma atualização.
- **Uso diário:** use só **Abrir-MailHub.cmd**. Ele não baixa atualizações nem reinstala dependências. Você pode criar um atalho para esse arquivo na Área de Trabalho. Mantenha os dois arquivos `.cmd` na pasta do projeto.
- **Atualizar com Git:** feche o aplicativo, rode `git pull --ff-only origin main` na pasta do projeto, execute **Preparar-MailHub.cmd** e depois abra normalmente. O atalho e a preparação são separados de um instalador para distribuição.

## O que já funciona no desktop

- Perfis locais e várias contas Gmail autorizadas; leitura, envio e rascunhos.
- Download de anexos sob demanda e prévia de imagens e PDFs suportados. A prévia de PDF fica no aplicativo e não ativa links ou formulários do documento.
- Envio de anexos em mensagens novas: até 10 arquivos e 10 MB no total. Anexos não são guardados em rascunhos nem na recuperação local.
- Para usar uma conta já autorizada e vinculada ao perfil, clique em **Atualizar Gmail**. A configuração OAuth é necessária ao conectar uma conta pela primeira vez.

## Homologação no Windows

Use dois endereços que você controla e um arquivo de teste sem dados sensíveis. Em uma única sessão:

1. Abra pelo atalho e confirme que o perfil e as contas continuam disponíveis.
2. Envie uma mensagem com um anexo pequeno; confirme destinatário, nome e conteúdo recebidos.
3. Tente enviar outra mensagem e **cancele** na confirmação; verifique que ela não aparece em **Enviados**.
4. Abra a mensagem recebida e use **Salvar**; confira o arquivo salvo.
5. Salve, reabra e edite um rascunho sem anexo; confira que não duplicou e que pode ser enviado.

A prévia de PDF já foi aprovada com Gmail real no Windows. Repita esse teste se houver uma regressão na visualização.

## Desenvolvimento

```bash
npm ci
npm run check
npm test
npm run build
npm run dev:desktop
```

Sem `MAILHUB_DEV=1`, o Electron abre a interface compilada. Para desenvolvimento com atualização ao editar o código, inicie `npm run dev` e execute o desktop com `MAILHUB_DEV=1` no terminal separado. A API Express pode ser iniciada com `npm run dev:api`.

IMAP, POP e SMTP e um instalador distribuível são etapas separadas; não fazem parte deste atalho.
