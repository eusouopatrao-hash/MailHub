# Adaptadores de provedores

Planejamento: contrato comum para listar contas, pastas, mensagens, ler, enviar, alterar e gerenciar rascunhos. Gmail API permanece ativo. IMAP/SMTP, POP3/SMTP e Microsoft Graph serão adaptadores independentes. POP3 não oferece sincronização de pastas equivalente a IMAP. Credenciais ficam no processo privilegiado, com TLS obrigatório e descoberta de configuração sem transmitir senhas a servidores não confirmados. Nenhum novo protocolo foi implementado nesta etapa.
