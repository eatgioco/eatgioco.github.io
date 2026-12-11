# Site "Backhouse OS" no SharePoint (documentos das pessoas)

Decisão do Manel (11/12/2026): um único site do SharePoint, **Backhouse OS**, com tudo o
que é do OS lá dentro:

- **People** — documentos das pessoas (o OS arruma uma pasta por pessoa);
- **Invoices** — quando fizermos as faturas;
- **Project** — o nosso material de trabalho (cópia da pasta do OneDrive "Backhouse OS › Project").

O programa do OS chama-se **Backhouse OS Files** e só tem acesso a este site, a mais nada
(o mesmo modelo das cópias de segurança no site "GIOCO Copias").

**Feito a 11/12/2026** (passos 1 a 4): site `/sites/BackhouseOS` (English, fuso de Lisboa) com as pastas People, Invoices e Project (cópia da pasta do OneDrive; a original ficou); programa `Backhouse OS Files` registado, só com `Sites.Selected` (consentida; `User.Read` tirada) e com acesso de escrita (`write`) só a este site. **Falta o passo 5** (o segredo do programa): sem ele o programa não consegue fazer nada; faz-se quando ligarmos os documentos.

Faz-se uma vez, com a conta de administrador da Microsoft 365. Os nomes dos botões estão
em inglês e, entre parênteses, em português.

---

## 1. Criar o site

1. **https://admin.microsoft.com** → menu da esquerda **Show all (Mostrar tudo)** → **SharePoint**.
2. **Sites** → **Active sites (Sites ativos)** → **+ Create (+ Criar)**.
3. **Communication site (Site de comunicação)**.
4. Preenche:
   - **Site name (Nome do site):** `Backhouse OS`
   - **Site address (Endereço do site):** confirma que fica `.../sites/BackhouseOS`
   - **Site owner (Proprietário):** tu
   - **Language (Idioma):** English
5. **Finish (Concluir)**. Espera um minuto até aparecer na lista.
6. Abre o site → **Documents (Documentos)** → **+ New (+ Novo)** → **Folder (Pasta)**, três
   vezes: `People`, `Invoices`, `Project`.

## 2. Registar o programa

1. **https://entra.microsoft.com** → **Applications (Aplicações)** → **App registrations
   (Registos de aplicações)** → **+ New registration (+ Novo registo)**.
2. **Name (Nome):** `Backhouse OS Files`
3. **Supported account types:** *Accounts in this organizational directory only (Single tenant)*.
4. **Redirect URI:** em branco → **Register (Registar)**.
5. Anota (não no chat) o **Application (client) ID** e o **Directory (tenant) ID**.

## 3. Dar só a permissão `Sites.Selected`

1. No programa: **API permissions (Permissões de API)** → **+ Add a permission** →
   **Microsoft Graph** → **Application permissions (Permissões de aplicação)**.
2. Pesquisa `Sites.Selected`, marca → **Add permissions**.
3. Se aparecer `User.Read`: **…** → **Remove permission**.
4. **Grant admin consent for GIOCO (Conceder consentimento de administrador)** → **Yes**.

Sozinha, esta permissão não abre site nenhum. O passo 4 abre só este.

## 4. Abrir ao programa só o site "Backhouse OS"

1. **https://developer.microsoft.com/graph/graph-explorer** → **Sign in** com a conta de administrador.
2. **Modify permissions (Modificar permissões)** → `Sites.FullControl.All` → **Consent**.
   (É só a tua conta, nesta sessão.)
3. **GET** `https://graph.microsoft.com/v1.0/sites/giocohq.sharepoint.com:/sites/BackhouseOS`
   → **Run query** → copia o valor de `"id"`.
4. **POST** `https://graph.microsoft.com/v1.0/sites/<id do passo 3>/permissions` com o
   **Request body**:
   ```json
   {
     "roles": ["write"],
     "grantedToIdentities": [
       { "application": { "id": "<Application (client) ID>", "displayName": "Backhouse OS Files" } }
     ]
   }
   ```
   → **Run query** → tem de responder **201 Created**.
5. No fim, tira a `Sites.FullControl.All` que deste a ti próprio.

## 5. Criar o segredo do programa

1. No programa: **Certificates & secrets** → **Client secrets** → **+ New client secret**.
2. **Description:** `Backhouse OS` · **Expires:** 24 meses → **Add**.
3. Copia já a coluna **Value (Valor)** (só aparece uma vez; não é o "Secret ID").

## 6. Entregar os três valores ao OS

Só depois de dizeres que sim: eu ponho no ar o Worker `backhouse-os-files` e digo-te onde
colar, no painel da Cloudflare (**Workers & Pages** → `backhouse-os-files` → **Settings** →
**Variables and Secrets** → **+ Add** → tipo **Secret**), o tenant ID, o client ID e o
segredo. Nunca vão para o chat nem para o repositório.
