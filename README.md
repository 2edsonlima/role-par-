Rolê Pará

Aplicativo de celular que criei para ajudar as pessoas a descobrir eventos no Pará: festas, shows, aparelhagens e outros rolês. Também dá para cadastrar o seu próprio evento e salvar os favoritos.


Por que fiz esse app?

Muitos eventos daqui são divulgados de forma espalhada, em grupos e stories. Quis juntar tudo em um só lugar, de um jeito simples de usar.

O que o app faz

- Mostra a lista de eventos e permite filtrar
- Mostra os detalhes de cada evento
- Permite marcar eventos como favoritos
- Permite cadastrar um novo evento
- Tem uma tela com as aparelhagens
- Envia notificações de lembrete
- Usa uma API externa
Tecnologias que usei

| Parte | Tecnologia |
|-------|-----------|
| App (frontend) | React Native + Expo |
| Navegação entre telas | React Navigation |
| Ícones | Expo Vector Icons |
| Notificações | Expo Notifications |
| Servidor  |
| Banco de dados |
Recursos nativos do celular

1. Notificações
2. localização
3. compartilhar

Como o projeto está organizado

rolepara/
├── rolepara-app/      → o aplicativo 
│   ├── App.js         → arquivo principal, define as telas e a navegação
│   └── src/
│       ├── screens/       → as telas de Eventos, Detalhes, Favoritos, Cadastro e Aparelhagens
│       ├── components/    → peças reutilizáveis de cadastro de evento, chips e seletor de cidade
│       ├── api.js         → comunicação com o servidor
│       ├── config.js      → configurações 
│       ├── storage.js     → guarda os favoritos no celular
│       ├── notifications.js → notificações
│       └── theme.js       → cores e estilo
└── backend/           → o servidor


---

Como rodar o projeto
O que precisa ter instalado

- [Node.js](https://nodejs.org/) (versão LTS)
- [Git](https://git-scm.com/)
- O app Expo Go no celular
- Celular e computador conectados no mesmo Wi-Fi

Passo 1: baixar o projeto

bash
git clone https://github.com/2edsonlima/role-par-.git
cd role-par-


Passo 2: ligar o servidor (backend)

bash
cd backend
npm install
npm start


Se tudo deu certo, o servidor fica rodando em `http://localhost:3000`

Passo 3: configurar o endereço do servidor no app

O celular não entende `localhost`, então é preciso usar o IP do computador.

1. No terminal do Windows, digite `ipconfig` e anote o Endereço IPv4 (ex.: `192.168.1.45`)
2. Abra o arquivo `rolepara-app/src/config.js`
3. Troque o endereço pelo seu IP:

js
export const API_URL = 'http://192.168.1.45:3000';


Passo 4: rodar o app

Abra outro terminal e rode:

bash
cd rolepara-app
npm install
npx expo start -c


Vai aparecer um QR code no terminal. Abra o Expo Go no celular e escaneie.

Pronto! O app abre no celular.

Autor

Feito por Edson Oliveira de Lima
GitHub: [@2edsonlima](https://github.com/2edsonlima)
