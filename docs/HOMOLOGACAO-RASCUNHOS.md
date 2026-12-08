# Homologação 0.6 — rascunhos e recuperação

Usar mensagens de teste, sem dados sensíveis. Atualizar main, npm ci, check, test, build e iniciar desktop.

- Criar rascunho textual em cada conta e conferir no Gmail web.
- Abrir, editar e salvar; conferir que não duplicou.
- Cancelar envio e exclusão; conferir preservação.
- Enviar rascunho de teste e conferir Enviados e destinatário.
- Excluir apenas rascunho de teste e conferir no Gmail.
- Digitar, aguardar cópia local protegida, fechar e recuperar.
- Repetir offline e após reinício. Verificar separação por perfil.
- Confirmar que envio e exclusão limpam a recuperação.
- Conferir marcadores personalizados, pastas, paginação e sincronização.
- Confirmar que rascunhos HTML, anexos e respostas não suportadas não são sobrescritos.

Limites: uma recuperação por perfil, janela de debounce de 700 ms, edição textual simples, sem sincronização automática de rascunhos com Gmail. CI não substitui testes reais. Não repetir envio ou criação incerta sem conferir Gmail.
