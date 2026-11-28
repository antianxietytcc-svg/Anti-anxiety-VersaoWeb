# Anti-Anxiety Web

Aplicação responsiva em React e Vite para apoiar jovens e adultos em situações de ansiedade e pânico. A autenticação e os contatos de apoio usam Firebase Authentication e Cloud Firestore, no mesmo projeto Firebase do aplicativo Mobile.

## Executar e publicar

Use Node.js 24. Na raiz deste projeto, copie .env.example para .env.local, preencha os valores públicos do aplicativo web do Firebase e execute npm ci e npm run dev. O comando npm run build gera dist.

No Vercel, aponte para este repositório e use a raiz padrão. Cadastre as cinco variáveis EXPO_PUBLIC_FIREBASE_* em Environment Variables. O arquivo vercel.json configura a publicação e o redirecionamento das rotas.

Cadastro de paciente, login, recuperação de senha, conversas, feed, perfil, agenda e contatos usam o Firebase. A interface exibe os recursos da conta profissional conforme o perfil existente no Firestore.

### CRUD compartilhado de contatos

As duas aplicações usam usuarios/{uid}/contatos/{contatoId}. Os contatos locais criados em versões anteriores não aparecem automaticamente na coleção nova. Para o ensaio, cadastre dados fictícios pela interface.

No Firebase Console, em Firestore Database → Rules, acrescente o bloco abaixo dentro de match /databases/{database}/documents, junto das regras que o projeto já usa. Publique a alteração e teste uma segunda conta para verificar o isolamento.

    match /usuarios/{uid}/contatos/{contatoId} {
      allow read, delete: if request.auth != null && request.auth.uid == uid;
      allow create, update: if request.auth != null && request.auth.uid == uid
        && request.resource.data.keys().hasOnly(['nome', 'telefone', 'tipo_relacao'])
        && request.resource.data.keys().hasAll(['nome', 'telefone', 'tipo_relacao'])
        && request.resource.data.nome is string
        && request.resource.data.nome.size() > 0
        && request.resource.data.nome.size() <= 80
        && request.resource.data.telefone is string
        && request.resource.data.telefone.size() >= 10
        && request.resource.data.telefone.size() <= 24
        && request.resource.data.tipo_relacao in ['mãe', 'pai', 'amigo', 'irmão', 'responsável', 'cônjuge', 'outro'];
    }

Roteiro de ensaio: entre com a mesma conta na Web e no Mobile. Cadastre um contato na Web, reabra a tela no Mobile e confira. Altere o telefone pelo Mobile, recarregue a Web e confira. Exclua pela Web, reabra a tela no Mobile e confirme que o contato saiu. Faça as capturas nas duas aplicações em execução para o DOCX de entrega no Teams.



## Preferências do feed e exclusão de publicações

Em Firestore Database → Rules, adicione este bloco dentro de match /databases/{database}/documents, junto aos outros match existentes:

    match /usuarios/{uid}/feed/{postId} {
      allow read: if request.auth != null && request.auth.uid == uid;
      allow create, update: if request.auth != null && request.auth.uid == uid
        && request.resource.data.keys().hasOnly(['salvo', 'oculto'])
        && request.resource.data.get('salvo', false) is bool
        && request.resource.data.get('oculto', false) is bool;
    }

No match /posts/{postId} existente, adicione:

    allow delete: if request.auth != null && resource.data.autorId == request.auth.uid;

No bloco match /comentarios/{comentarioId} dentro dele, mantenha as permissões atuais e acrescente esta condição com && às permissões de leitura e criação já existentes:

    exists(/databases/$(database)/documents/posts/$(postId))

Se a variável do seu match /posts usar outro nome, substitua postId pelo nome existente. O cliente remove o documento da publicação. Os documentos de comentários que o Firestore retém na subcoleção ficam inacessíveis por essa regra e podem ser removidos administrativamente quando necessário. O app não pede Cloud Functions, Storage ou Blaze.


## Modo offline

Abra o site publicado pelo menos uma vez com internet. Após instalar o cache, uma nova navegação sem conexão oferece o som de apoio. O cache cobre arquivos estáticos, e a conta, o feed e as conversas continuam dependendo do Firebase.

## Teste dos dois aplicativos

A Web em Vite e a Mobile em Expo são projetos separados. Configure os mesmos valores EXPO_PUBLIC_FIREBASE_* em ambos. Use contas de teste já autorizadas como paciente e psicólogo. Confira o CRUD de contatos nas duas versões e as permissões do feed. As notas compartilhadas usam notas/{uid}/itens/{notaId}, com acesso apenas para o próprio profissional. Notas antigas salvas no navegador da versão Expo são exibidas ali e passam para o Firestore quando salvas novamente.

### Doações

Para exibir a seção de apoio voluntário no Sobre, configure EXPO_PUBLIC_DOACAO_EMAIL com a chave Pix em formato de e-mail autorizada para publicação. No Vercel, salve a variável e refaça o deploy.

### Edição de textos no feed e no chat

Use as condições a seguir nos blocos existentes. Mantenha as permissões de leitura, criação, exclusão e contagem de comentários que já usa. Revise qualquer permissão de atualização genérica, pois regras allow no mesmo caminho são combinadas com OU.

No match de posts, acrescente:

    allow update: if request.auth != null
      && request.auth.uid == resource.data.autorId
      && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['titulo', 'conteudo'])
      && request.resource.data.titulo is string && request.resource.data.titulo.size() > 0 && request.resource.data.titulo.size() <= 100
      && request.resource.data.conteudo is string && request.resource.data.conteudo.size() > 0 && request.resource.data.conteudo.size() <= 1000;

Em match /chats/{chatId}/mensagens/{mensagemId}, acrescente e adapte chatId ao nome usado no seu match:

    allow update: if request.auth != null
      && request.auth.token.email == resource.data.autorEmail
      && request.auth.token.email in [
        get(/databases/$(database)/documents/chats/$(chatId)).data.pacienteEmail,
        get(/databases/$(database)/documents/chats/$(chatId)).data.psicoEmail
      ]
      && resource.data.get('tipo', 'texto') == 'texto'
      && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['texto'])
      && request.resource.data.texto is string && request.resource.data.texto.size() > 0 && request.resource.data.texto.size() <= 1000;

A edição da mensagem muda seu texto dentro da conversa. A prévia na lista de conversas continua mostrando o texto do último envio.
