# Pontes da loja (A/C e Sonos) → Supabase

Para a noite da mudança. As duas pontes do PC do POS (`gioco-ac-bridge` e
`gioco-sonos-bridge`) passam a ler os comandos e a escrever o estado no
Supabase em vez do Firebase. O código é o mesmo nos dois casos: quem decide é
o interruptor `GIOCO_DESTINO` (`firebase`, que é o que vale sem nada, ou
`supabase`).

**Fazer isto na mesma noite em que a `centro-de-controlo.html` passa a ler e a
escrever no Supabase.** Antes disso, uma ponte em Supabase não vê os comandos
que a página ainda põe no Firebase, e a página não vê o estado que a ponte
escreve no Supabase.

O que muda no Supabase: `dispositivos_comandos` (os comandos, marcados
`executado`/`falhou`), `dispositivos_estado` (as MESMAS linhas que a cópia do
Firebase criou — estado, favoritos, fila, unidades, config, diario/AAAA-MM-DD)
e `estado_programas` (`ponte_ac` / `ponte_sonos`, de 5 em 5 min).

---

## 0. Antes de começar

- Portátil na tailnet, na raiz do repo, no ramo com estas alterações.
- Os dois valores do Supabase: `SUPABASE_URL` e `SUPABASE_SECRET_KEY`. Estão no
  `.env` da raiz do repo no portátil (o mesmo das ferramentas da migração), ou
  no Supabase → Project Settings → Data API (Project URL) e → API Keys →
  "Secret keys" (a que começa por `sb_secret_`). **Nunca** os pôr num ficheiro
  do repo nem colá-los numa conversa.

## 1. Copiar o código novo para o POS

No portátil (o `destino.py` vai para AS DUAS pastas, ao lado de cada script):

```
ssh POS@100.97.211.74 "copy C:\gioco\ac\ac_bridge.py C:\gioco\ac\ac_bridge.py.antes-supabase"
ssh POS@100.97.211.74 "copy C:\gioco\sonos\sonos_bridge.py C:\gioco\sonos\sonos_bridge.py.antes-supabase"
scp servicos/ac-bridge/ac_bridge.py servicos/comum/destino.py POS@100.97.211.74:C:/gioco/ac/
scp servicos/sonos/sonos_bridge.py servicos/comum/destino.py POS@100.97.211.74:C:/gioco/sonos/
```

Sem o ficheiro de chave do passo 2 isto continua em Firebase, exactamente
como antes — pode ser feito com antecedência.

## 2. Ficheiro com a chave (um por serviço)

No portátil, FORA do repo (ex.: no Ambiente de Trabalho), criar
`supabase.env` com três linhas:

```
GIOCO_DESTINO=supabase
SUPABASE_URL=<Project URL>
SUPABASE_SECRET_KEY=<chave sb_secret_…>
```

Copiar para o POS, fechar as permissões e apagar a cópia do portátil:

```
scp ~/Desktop/supabase.env POS@100.97.211.74:C:/gioco/ac/supabase.env
scp ~/Desktop/supabase.env POS@100.97.211.74:C:/gioco/sonos/supabase.env
ssh POS@100.97.211.74 "icacls C:\gioco\ac\supabase.env /inheritance:r /grant:r SYSTEM:F /grant:r Administrators:F"
ssh POS@100.97.211.74 "icacls C:\gioco\sonos\supabase.env /inheritance:r /grant:r SYSTEM:F /grant:r Administrators:F"
rm ~/Desktop/supabase.env
```

A linha `GIOCO_DESTINO=supabase` do ficheiro É o interruptor. (Também se pode
usar uma variável de ambiente `GIOCO_DESTINO`, que manda sobre o ficheiro, mas
o Agendador de Tarefas só vê variáveis de sistema novas depois de reiniciar o
PC — por isso o ficheiro é o caminho recomendado.)

## 3. Reiniciar as tarefas

```
ssh POS@100.97.211.74
schtasks /End /TN gioco-ac-bridge
schtasks /Run /TN gioco-ac-bridge
schtasks /End /TN gioco-sonos-bridge
schtasks /Run /TN gioco-sonos-bridge
```

## 4. Confirmar

No POS (ainda na sessão ssh):

```
powershell -Command Get-Content C:\gioco\ac\ac_bridge.log -Tail 15
powershell -Command Get-Content C:\gioco\sonos\sonos_bridge.log -Tail 15
```

A linha de arranque tem de dizer `destino Supabase (…supabase.co)` e não pode
haver `ERROR`. Depois, no Supabase (SQL editor):

```sql
select programa, resultado, detalhe, ultima_execucao from estado_programas where programa like 'ponte_%';
select dispositivo, parte, atualizado_em from dispositivos_estado order by atualizado_em desc limit 5;
```

`ponte_ac`/`ponte_sonos` com `resultado = 'ok'` e `ultima_execucao` de agora, e
as linhas `estado` actualizadas há segundos. Por fim, mexer no volume e na
temperatura na `centro-de-controlo.html` (já em Supabase) e ver o comando
passar a `executado`.

Se o log disser `faltam SUPABASE_URL/SUPABASE_SECRET_KEY`, o ficheiro do passo
2 não está no sítio ou tem um nome errado (tem de ser `supabase.env`, sem
`.txt` no fim). Se disser `401`/`403`, a chave está errada.

## 5. Voltar ao Firebase (se algo correr mal)

No POS, mudar a primeira linha dos dois ficheiros para `GIOCO_DESTINO=firebase`
(ou simplesmente renomear os ficheiros) e reiniciar as tarefas:

```
ren C:\gioco\ac\supabase.env supabase.env.desligado
ren C:\gioco\sonos\supabase.env supabase.env.desligado
schtasks /End /TN gioco-ac-bridge
schtasks /Run /TN gioco-ac-bridge
schtasks /End /TN gioco-sonos-bridge
schtasks /Run /TN gioco-sonos-bridge
```

O log volta a dizer `destino Firebase`. Em modo Firebase o código novo faz
exactamente o mesmo que o antigo; se mesmo assim se quiser o ficheiro antigo,
está em `ac_bridge.py.antes-supabase` / `sonos_bridge.py.antes-supabase`
(copiar por cima e reiniciar a tarefa).

## Depois (passo 4 da mudança)

Hoje as pontes usam a chave secreta (papel `service_role`): pode ler e escrever
em todas as tabelas. Quando houver contas próprias para os programas de fora,
trocar por uma conta dedicada e limitada às três tabelas acima, e retirar a
chave secreta do POS.
