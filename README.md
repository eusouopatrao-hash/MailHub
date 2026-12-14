# MailHub

Cliente de e-mail com interface React/Vite e aplicativo desktop Electron. O modo web de demonstração não substitui o aplicativo desktop para o Gmail.

## Abrir no Windows

Na pasta em que você já usa o MailHub, dê dois cliques em **Abrir-MailHub.cmd**. Não precisa manter o PowerShell aberto nem entrar novamente nas contas por causa de um reinício.

- **Primeira preparação ou atualização:** depois de baixar a versão desejada, rode **Preparar-MailHub.cmd** uma vez. Ele instala as dependências do projeto e monta a interface local. É necessário Node.js 22.13+ na linha 22, ou Node.js 24+. Encerre o MailHub antes de preparar uma atualização.
- **Uso diário:** use só **Abrir-MailHub.cmd**. Ele não baixa atualizações nem reinstala dependências. Você pode criar um atalho para esse arquivo na Área de Trabalho. Mantenha os dois arquivos `.cmd` na pasta do projeto.
- **Atualizar com Git:** feche o aplicativo, rode `git pull --ff-only origin main` na pasta do projeto, execute **Preparar-MailHub.cmd** e depois abra normalmente. O atalho e a preparação são separados de um instalador para distribuição.

## O que já funciona no desktop

- Perfis locais e várias contas Gmail autorizadas; leitura, envio e rascunhos.
- **Todas as contas** reúne as mensagens do perfil ativo, da mais recente para a mais antiga, inclusive ao carregar mais. Você também pode filtrar por conta e responder usando o endereço que recebeu o e-mail.
- Em **Perfis e configurações → Escolher contas Gmail autorizadas**, selecione as contas já conectadas que devem aparecer no perfil ativo e clique em **Vincular selecionadas**. Não é necessário autorizar de novo. **Remover do perfil** não desconecta a conta do Google.
- Download de anexos sob demanda e prévia de imagens e PDFs suportados. A prévia de PDF fica no aplicativo e não ativa links ou formulários do documento.
- Envio e rascunhos com até 10 anexos e 10 MB no total. **Salvar rascunho** guarda os anexos no Gmail; a recuperação local continua protegendo só o texto. Rascunhos com HTML, imagens embutidas ou vários destinatários devem ser editados no Gmail.
- Para usar uma conta já autorizada e vinculada ao perfil, clique em **Atualizar Gmail**. A configuração OAuth é necessária ao conectar uma conta pela primeira vez.

## Homologação no Windows

Use dois endereços que você controla e um arquivo de teste sem dados sensíveis. Em uma única sessão:

1. Abra pelo atalho e confirme que o perfil e as contas continuam disponíveis.
2. Envie uma mensagem com um anexo pequeno; confirme destinatário, nome e conteúdo recebidos.
3. Tente enviar outra mensagem e **cancele** na confirmação; verifique que ela não aparece em **Enviados**.
4. Abra a mensagem recebida e use **Salvar**; confira o arquivo salvo.
5. Salve um rascunho com PDF, feche e reabra o app. Em **Rascunhos**, confira o anexo, edite a mensagem e salve novamente. Deve continuar uma única cópia. Envie e confira o PDF na conta de destino.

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

POP e um instalador distribuível são etapas separadas; não fazem parte deste atalho.

## Piloto para contas fora do Gmail (desktop)

Em **Preferências → Testar conta fora do Gmail**, use uma caixa de teste. Selecione Hostinger Email ou Titan, conforme o serviço indicado no painel da sua caixa, ou digite os servidores do provedor. O piloto exige IMAP 993 com TLS e SMTP 465 com TLS ou 587 com STARTTLS obrigatório. O login é o endereço completo da caixa. Digite sua senha somente no MailHub.

**Testar e salvar conta** verifica IMAP e SMTP sem enviar mensagens. A senha é protegida pelo sistema operacional, e a configuração fica no perfil local. **Atualizar Entrada IMAP** mostra até 25 mensagens; abra uma delas para ler o texto. **Nova mensagem SMTP** e **Responder por SMTP** enviam texto para um destinatário, após confirmação. Confira a chegada na conta de destino: aceitação pelo SMTP não confirma entrega final.

Nesta primeira versão, as contas de teste ficam separadas da caixa unificada do Gmail. O piloto não muda o estado de leitura, não oferece download de anexos, não gerencia rascunhos ou pastas e não grava automaticamente uma cópia em Enviados. POP ainda não está disponível.
