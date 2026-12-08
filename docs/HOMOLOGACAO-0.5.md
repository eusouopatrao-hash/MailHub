# MailHub 0.5.0 — homologação candidata
Base técnica: 3aa46231365a5f7396db04b9985194bf1ad26cfa. CI #22 aprovado. A versão dos manifests permanece 0.1.1 até aceite funcional.
## Atualização Windows
Feche o MailHub. No PowerShell:
```powershell
$ErrorActionPreference = 'Stop'
Set-Location 'C:\mailhub-inicial\mailhub'
git pull --ff-only origin main
if ($LASTEXITCODE -ne 0) { throw 'Falha Git' }
foreach ($etapa in @('check','test','build')) {
 npm.cmd run $etapa
 if ($LASTEXITCODE -ne 0) { throw "Falha $etapa" }
}
npm.cmd audit
Remove-Item Env:MAILHUB_DEV -ErrorAction SilentlyContinue
npm.cmd run dev:desktop
```
Não apagar dados locais, cofre OAuth ou perfis.
## Aceite funcional
1. Abrir perfil existente e importar contas autorizadas nas preferências.
2. Atualizar Gmail; conferir ambas as caixas e filtros.
3. Abrir mensagem; confirmar corpo e seleção preservados após atualização.
4. Enviar mensagem de teste de cada conta; confirmar recebimento e retorno da interface.
5. Ativar sincronização na sessão (60 s); verificar horário e estados.
6. Ativar notificações e enviar mensagem nova de outra caixa; verificar ausência de duplicação.
7. Testar pausa e intervalo manual; verificar temas claro/escuro.
8. Opcional: desconectar uma conta de teste, confirmar aviso e reconectar via menu Arquivo. A revogação pode exigir nova autorização.
## Limitações
Prévia de 15 mensagens por conta; cache 60 s; notificações somente em execução e em snapshots completos; perfis não são fronteiras de segurança. Pastas adicionais, anexos e encadeamento de respostas ainda pendentes. Não repetir envio quando resultado incerto sem conferir Enviados. OAuth externo em teste pode exigir reautorização.
