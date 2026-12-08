# Homologação MailHub 0.6.0 — candidato
## Preparação
No Google Cloud, projeto MailHub, Google Auth Platform > Data Access, adicionar https://www.googleapis.com/auth/gmail.modify. Manter usuários de teste. Não publicar o aplicativo nem compartilhar credenciais. Reconectar cada conta pelo menu Arquivo > Conectar conta Google, sem desconectar previamente. Autorizar somente as contas de teste.
## Windows
```powershell
cd C:\mailhub-inicial\mailhub
git pull --ff-only origin main
npm.cmd ci
npm.cmd run check
npm.cmd test
npm.cmd run build
npm.cmd audit
npm.cmd run dev:desktop
```
## Checklist (usar mensagens descartáveis)
1. Login e perfis existentes preservados.
2. Duas contas autorizadas e importadas.
3. Entrada, Enviados, Rascunhos, Favoritos, Spam, Lixeira, Arquivados.
4. Alternar conta e perfil; marcadores personalizados por conta.
5. Carregar mais em cada pasta; sem duplicatas; atualizar manualmente.
6. Abrir mensagem e conferir leitura no Gmail; marcar não lida.
7. Favoritar e desfavoritar; conferir no Gmail.
8. Arquivar e voltar para entrada.
9. Lixeira e restauração; cancelar confirmação.
10. Spam e não spam (mensagem descartável).
11. Adicionar/remover marcador; conferir no Gmail.
12. Enviar e responder por ambas as contas; confirmação de envio.
13. Sincronização 60s, pausa, notificações sem duplicação.
14. Tema claro/escuro e preferências após reiniciar.
15. Testar falha de rede e autorização antiga; sem confirmação falsa.
## Limites
Sem exclusão definitiva, edição de rascunhos, download de anexos ou HTML completo. Arquivados é filtro aproximado. Paginação por conta, 15 por página; limite de 6000 registros em memória, atualização manual reinicia página. Perfis não são fronteiras de segurança. CI não substitui teste real. Versão final somente após aprovação.
