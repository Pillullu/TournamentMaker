# TournamentMaker

Gerenciador de campeonatos em Next.js, React e TypeScript. O visitante usa o IndexedDB do navegador. Ao entrar em uma conta, os campeonatos passam a ser lidos e gravados no PostgreSQL do Supabase.

## 1. Preparar o projeto no Windows

1. Extraia o ZIP em uma pasta nova e abra essa pasta no VS Code. Confira se nela aparecem `package.json`, `src` e `supabase`.
2. Se o servidor antigo ainda estiver aberto, pare com **Ctrl+C**. Use o terminal do PowerShell na pasta nova.
3. Instale as dependências. Use o Node.js 24 LTS, a mesma versão usada no deploy.

```powershell
npm.cmd ci
Copy-Item -LiteralPath .env.example -Destination .env.local
```

O segundo comando cria o arquivo de configuração. Se já tiver um `.env.local` preenchido, edite o que existe. Para testar como visitante, basta rodar `npm.cmd run dev`. As opções de login aparecem ao configurar a URL e a chave pública do passo 4.

## 2. Criar o banco

1. Entre em [supabase.com/dashboard](https://supabase.com/dashboard) e clique em **New project**. Se for a primeira vez, crie a organização que vai conter o projeto.
2. Escolha a organização, dê o nome **TournamentMaker**, gere e guarde a senha do banco, selecione uma região próxima e clique em **Create new project**.
3. No VS Code, abra `supabase/01-tournamentmaker.sql`. Selecione tudo com **Ctrl+A** e copie.
4. No painel do projeto, abra **SQL Editor → New query**, cole o conteúdo e clique em **Run**. O script cria a tabela, as permissões e a função que atualiza a revisão. Pode ser executado novamente.
5. Em uma nova consulta, execute também `supabase/02-perfis-convites.sql` uma única vez para instalar os perfis e as inscrições.
6. Verifique **Table Editor → public → tm_campeonatos**. A tabela começa vazia. Os usuários aparecem em **Authentication → Users**.

## 3. Configurar a autenticação

Em **Authentication → Sign In / Providers**, abra **Email** e confira se o acesso por e-mail e senha e o cadastro de usuários estão habilitados. Com a confirmação de e-mail ativa, o usuário abre o link recebido para concluir o cadastro.

Em **Authentication → URL Configuration**, salve os endereços a seguir. Use a porta em que roda o site.

| Campo | Valor para desenvolvimento |
| --- | --- |
| Site URL | `http://localhost:3000` |
| Redirect URLs | `http://localhost:3000/conta` |
| Redirect URLs se usar a porta 3001 | `http://localhost:3001/conta` |

Se a porta habitual for 3001, use também 3001 na Site URL. Ao publicar, coloque o endereço HTTPS do site na Site URL e adicione o mesmo endereço com `/conta` em Redirect URLs.

## 4. Ligar o site ao Supabase

Abra **Connect** no projeto Supabase. Copie a **Project URL** e a **Publishable key** que começa com `sb_publishable_`. Também é possível consultar a chave em **Settings → API Keys**. No VS Code, complete o arquivo `.env.local` ao lado de `package.json` com seus valores.

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_SUA_CHAVE
NEXT_PUBLIC_GOOGLE_LOGIN=false
```

Variáveis com `NEXT_PUBLIC_` ficam visíveis no navegador. Use somente a chave pública indicada. Mantenha a senha do banco, a chave secreta e a `service_role` fora dessas variáveis. O arquivo `.env.local` é ignorado pelo Git.

Salve e inicie o servidor. Reinicie após cada mudança de variável.

```powershell
npm.cmd run dev
```

Abra o endereço **Local** mostrado no terminal. Para voltar aos dados antigos do navegador, use o mesmo perfil, endereço e porta da versão anterior. Se precisar escolher a porta, use `npm.cmd run dev -- --port 3001` com o servidor parado.

## 5. Fazer o primeiro teste

1. Abra **Minha conta → Cadastrar**. Preencha nome, e-mail e senha com pelo menos oito caracteres. Para testar com o envio padrão, use o e-mail da sua conta Supabase que faz parte da equipe do projeto.
2. Se a confirmação estiver ativa, abra o e-mail com o site rodando e clique no link. Depois, use **Entrar** se necessário.
3. Crie um campeonato e abra **Table Editor → tm_campeonatos**. Atualize a visualização e procure a linha correspondente. O campo `organizador_id` deve coincidir com o ID mostrado em **Authentication → Users**.
4. Em uma janela anônima, entre com a mesma conta e abra **Campeonatos**. Confira o torneio. Uma segunda conta terá a própria lista.
5. Para copiar torneios antigos, entre no navegador e na porta originais, acesse **Minha conta → Importar deste navegador**, marque os torneios e clique em **Copiar selecionados**. As cópias locais continuam independentes. A importação ignora IDs que já existem na conta.
6. Para trazer dados de outro navegador, baixe o JSON em **Configurações → Baixar backup** na origem. Entre na conta desejada e escolha **Restaurar backup** no destino.

### Se algo der errado

| Sintoma | O que conferir |
| --- | --- |
| Só há perfil de visitante | Confira o nome `.env.local`, os valores e a pasta de `package.json`. Pare e reinicie o servidor. |
| Cadastro sem e-mail na caixa de entrada | Confira spam e os registros de Auth no painel. O envio padrão do Supabase restringe os destinatários à equipe do projeto. Para usuários externos, configure [SMTP próprio](https://supabase.com/docs/guides/auth/auth-smtp). |
| O link abre em outra porta | Corrija a Site URL e as Redirect URLs e solicite um novo link. |
| Login funciona, mas a tabela aparece como ausente | Execute o SQL no mesmo projeto da URL do arquivo de configuração. Confira se a Data API está habilitada para o esquema public. |
| Erro ao gravar depois de outra aba editar | Confira o placar atualizado antes de repetir a operação. |

## Login e vínculo com Discord

O Discord usa o mesmo Supabase do login por e-mail. Não execute SQL adicional. Se o projeto já funciona, mantenha a URL e a chave pública de seu arquivo `.env.local`.

1. Abra **Authentication → Sign In / Providers → Discord** no Supabase e copie a **Callback URL**. O formato é `https://SEU-PROJETO.supabase.co/auth/v1/callback`.
2. No [Discord Developer Portal](https://discord.com/developers/applications), crie ou abra o aplicativo TournamentMaker. Em **OAuth2 → Redirects → Add Redirect**, cole a URL do passo 1 e salve. Não é necessário criar um bot ou convidá-lo para um servidor.
3. Em **OAuth2**, copie o **Client ID** e o **Client Secret** para o provedor Discord no Supabase, ative e salve. Guarde o segredo apenas no provedor. Nunca cole o segredo no código, em variáveis públicas ou em prints.
4. Em **Authentication → Sign In / Providers**, ative **Allow manual linking** e salve. Essa opção permite vincular o Discord ao perfil que já está conectado, mesmo se os e-mails forem diferentes.
5. Em **Authentication → URL Configuration → Redirect URLs**, adicione separadamente os endereços usados pelo site, incluindo `http://localhost:3000/conta`, `http://localhost:3001/conta` se necessário e `https://tournament-maker-br.vercel.app/conta` quando publicado nesse domínio. A URL do Discord no passo 2 continua sendo a do Supabase.
6. Abra **Minha conta**. Se já tiver torneios, entre pela forma habitual, clique em **Vincular Discord** e autorize. Confira **Discord vinculado**, saia e use **Entrar com Discord**. Os mesmos campeonatos devem aparecer. Um login direto com outro e-mail sem vínculo anterior pode criar uma conta separada. O vínculo não funde duas contas que já existem.

Se a autorização for cancelada, tente novamente. Se o Discord já estiver associado a outro perfil, entre nesse perfil para conferir os dados. Não apague nenhuma conta para resolver o conflito.

## 6. Google opcional

O cadastro por e-mail já funciona com os passos anteriores. Para habilitar o botão **Entrar com Google**, siga o [guia do provedor Google](https://supabase.com/docs/guides/auth/social-login/auth-google).

1. No Supabase, abra o provedor **Google** e copie a URL de callback exibida lá.
2. No Google Cloud, configure o consentimento e um cliente OAuth do tipo **Aplicativo da Web**. Cadastre a origem do site e cole a URL de callback do Supabase em **Authorized redirect URIs**. Em modo de teste, inclua as contas de teste.
3. No painel do Supabase, preencha o Client ID e o Client Secret, ative o provedor e salve. O segredo fica no painel do Supabase.
4. Em `.env.local`, altere `NEXT_PUBLIC_GOOGLE_LOGIN` para `true` e reinicie o servidor.

## 7. Publicar na Vercel

1. Envie o projeto a um repositório do GitHub. Mantenha o `.env.local` fora do Git e deixe o `.env.example` com os campos vazios.
2. Na [Vercel](https://vercel.com/new), importe o repositório. Selecione o preset **Next.js** e a raiz que contém o `package.json`. O projeto usa Node.js 24 e o comando padrão de build `npm run build`.
3. Em **Environment Variables**, configure `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` para **Production**. Preencha `NEXT_PUBLIC_GOOGLE_LOGIN=true` apenas se já configurou o provedor. Faça um novo deploy sempre que alterar essas variáveis.
4. No Supabase, use o domínio HTTPS definitivo da Vercel como **Site URL** e adicione a URL completa com `/conta` às **Redirect URLs**. Aplique o SQL do passo 2 se a tabela ainda não existir.
5. Para enviar a confirmação de cadastro e recuperação a usuários fora da equipe do projeto, configure [SMTP próprio no Supabase](https://supabase.com/docs/guides/auth/auth-smtp). Teste o fluxo com um e-mail externo e confirme que o link abre no domínio publicado.
6. Crie um campeonato autenticado, abra-o em outro navegador com a mesma conta e confirme que aparece lá. Para levar campeonatos de visitante do localhost para o endereço publicado, baixe um backup no localhost e restaure-o no novo endereço.

## Como os dados se relacionam

O Supabase Auth cuida dos usuários, da autenticação e da recuperação de senha. O nome fica nos metadados da conta. O SDK no navegador mantém a sessão e envia o token ao banco pela API. As regras de acesso são executadas pelo PostgreSQL.

| Campo de tm_campeonatos | Função |
| --- | --- |
| organizador_id | Chave estrangeira para o ID do usuário em auth.users |
| id | Identificador do torneio. Junto com o organizador, forma a chave primária |
| dados | JSONB com regras, participantes, imagens, elencos, confrontos e jogos do torneio |
| revisao | Identifica a versão do registro. Evita que um placar antigo sobrescreva uma alteração mais recente |
| atualizado_em | Data e hora da última gravação no servidor |

A política de segurança por linha (RLS) compara `auth.uid()` com `organizador_id`. Na prática, cada organizador só consulta e altera suas linhas. O painel administrativo do Supabase pode mostrar todas as contas. Teste a separação pelo site.

## Escudos e partidas

Ao cadastrar, use **Adicionar escudo** ou **Adicionar foto**. A imagem é opcional e é reduzida para 192 × 192 pixels. Para alterar depois do início, abra **Equipes e escudos** ou **Jogadores e fotos** e clique em **Editar**. O elenco continua disponível nessa área.

Nas ligas e nos grupos, use o seletor de rodada abaixo da classificação quando houver várias rodadas. Expanda **Registrar placar**, preencha os dois números e, se quiser, a data. Clique em **Salvar placar**.

Em MD3, MD5 e MD7, registre um jogo por vez. A série termina com 2, 3 ou 4 vitórias, respectivamente. O número grande mostra as vitórias e cada linha de baixo mostra os pontos de um jogo. A classificação conta uma série concluída como um confronto. Em ida e volta aparece o agregado. A fase de grupos pode ter uma regra diferente da fase eliminatória.

## Arquivos principais

| Assunto | Arquivo |
| --- | --- |
| Conexão e sessão | `src/lib/supabase.ts` e `src/components/AccountProvider.tsx` |
| Cadastro, login e recuperação | `src/components/AccountForms.tsx` |
| Perfil, saída e importação | `src/app/conta/page.tsx` |
| Banco da conta | `src/lib/cloud.ts` e `supabase/01-tournamentmaker.sql` |
| Banco do visitante | `src/lib/tournament-storage.ts` |
| Campos para cadastrar a imagem | `src/components/ParticipantEditor.tsx` |
| Visual dos confrontos | `src/components/Scoreboard.tsx` e `src/app/scoreboard.css` |
| Regras e classificação | `src/lib/engines/competition.ts` |

Para conferir o projeto no terminal, rode `npm.cmd test`, `npm.cmd run lint` e `npm.cmd run build`.

Documentação do Supabase sobre [chaves de API](https://supabase.com/docs/guides/getting-started/api-keys), [acesso por senha](https://supabase.com/docs/guides/auth/passwords), [URLs de redirecionamento](https://supabase.com/docs/guides/auth/redirect-urls) e [segurança por linha](https://supabase.com/docs/guides/database/postgres/row-level-security).


## Perfis e convites

- No cadastro com confirmação de e-mail, a foto fica pendente por até 24 horas no navegador de origem. Entre nele para sincronizá-la. A opção **Minha conta → Editar perfil** permite trocar o nome e a foto a qualquer momento.
- Quem cria um torneio com a conta conectada pode copiar o código na tela do campeonato. Torneios locais podem ser importados em **Minha conta**. O backup não leva o código nem os vínculos com outras contas.
- Em **Geral → Entrar por código**, confira o torneio e confirme a inscrição. A ficha individual vem preenchida com o perfil. A ficha de equipe aceita escudo e elenco. Os dados são copiados para o torneio no momento da inscrição.
- Os inscritos podem acompanhar o campeonato em **Participações**. Só o organizador altera a lista e registra placares. A remoção da ficha revoga o acesso. As inscrições encerram ao iniciar ou atingir 32 vagas.
- Para verificar as permissões em um ambiente de teste com o esquema instalado, execute `tests/convites.sql`. Ele usa contas temporárias dentro de uma transação com rollback.
