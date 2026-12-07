# MailHub — homologação pessoal Gmail

Versão experimental, somente para um usuário Windows. Perfis não são fronteiras de segurança. Não use em computador compartilhado. Tokens e cache ficam no dispositivo. O logout Supabase não desconecta Gmail.

1. Coloque o JSON OAuth Desktop em %LOCALAPPDATA%\\MailHub\\credentials\\google-desktop.json.
2. Execute npm ci, npm run check, npm test, npm run build e npm run dev:desktop.
3. Arquivo > Conectar conta Google. Autorize uma conta de teste.
4. Cadastre o endereço exato em Preferências > Novo endereço de e-mail. Clique Atualizar Gmail.
5. Abra uma mensagem, confirme a leitura e envie um teste para si mesmo.
6. Reinicie e verifique a persistência. Repita com outras contas.

Limites: 15 mensagens por conta, texto simples, anexos apenas listados, cache de metadados, sem desconexão integrada ou isolamento por perfil, sem sincronização automática. Para revogar acesso use a página de segurança da conta Google. Não considere esta versão pronta para produção.
