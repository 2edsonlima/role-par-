# Rolê Pará — App de eventos, aparelhagens e DJs do Pará

Projeto com 3 partes:

```
rolepara/
├── backend/   API REST (Node.js + Express + SQLite)
└── mobile/    App (React Native + Expo): App.js e pasta src/
```

## Passo a passo

### 0. O que instalar
- Node.js (versão LTS): https://nodejs.org
- No celular: app **Expo Go** (Play Store / App Store)
- Celular e computador na **mesma rede Wi-Fi**

### 1. Rodar o backend
```bash
cd backend
npm install
npm start
```
O terminal mostra algo como `-> use no app: http://192.168.0.15:3000`. Anote esse endereço.
Teste no navegador do computador: `http://localhost:3000/eventos` (devem aparecer 5 eventos de exemplo).

### 2. Criar o app mobile
Em outra pasta/terminal:
```bash
npx create-expo-app@latest rolepara-app --template blank
cd rolepara-app
npx expo install @react-navigation/native @react-navigation/bottom-tabs @react-navigation/native-stack react-native-screens react-native-safe-area-context expo-location expo-image-picker expo-notifications @react-native-async-storage/async-storage @expo/vector-icons
```

### 3. Copiar os arquivos
Da pasta `mobile/` deste projeto para dentro de `rolepara-app/`:
- substitua o `App.js`
- copie a pasta `src/` inteira

(Se o template criar uma pasta `app/` ou `src/` com exemplos, apague o que não for usado e mantenha `App.js` na raiz.)

### 4. Configurar o IP da API
Abra `src/config.js` e troque pelo endereço do passo 1:
```js
export const API_URL = 'http://192.168.0.15:3000';
```

### 5. Permissões (app.json)
No `app.json` do app, dentro de `"expo": { ... }`, adicione:
```json
"plugins": [
  ["expo-image-picker", {
    "cameraPermission": "O app usa a câmera para fotografar o cartaz do evento.",
    "photosPermission": "O app acessa suas fotos para escolher o cartaz do evento."
  }],
  ["expo-location", {
    "locationWhenInUsePermission": "O app usa sua localização para achar eventos perto de você."
  }],
  "expo-notifications"
]
```

### 6. Rodar
```bash
npx expo start
```
Escaneie o QR code com o Expo Go (Android) ou com a câmera (iPhone).

## Problemas comuns
- **"Sem conexão com o servidor"**: IP errado no `config.js`, backend desligado, ou celular em outra rede.
  Se estiver no Windows, libere a porta 3000 no firewall quando ele perguntar.
- **Notificações não aparecem no Expo Go**: use um aparelho físico e permita as notificações.
  Os lembretes são agendados para 18h da véspera (ou 10h do dia, se a véspera já passou),
  então favorite um evento com data futura.
- **Erro ao instalar o `better-sqlite3`**: atualize o Node para a versão LTS e rode `npm install` de novo.
- **Previsão indisponível**: a API de clima só prevê cerca de 16 dias à frente.

## Onde está cada requisito do trabalho
| Requisito | Onde |
|---|---|
| 3+ telas e navegação | `App.js` (abas + pilha), `src/screens/*` (5 telas) |
| Backend / API | `backend/server.js` |
| Cadastro | `POST /eventos`, `POST /atracoes` |
| Atualização | `PUT /eventos/:id`, `PUT /atracoes/:id` |
| Listagem | `GET /eventos`, `GET /atracoes`, `GET /favoritos` |
| Listagem com filtros | `GET /eventos?cidade=&estilo=&data=&atracao=&q=` |
| Banco de dados | `backend/db.js` (SQLite: eventos, atracoes, evento_atracoes, favoritos) |
| API externa | `src/services.js` (IBGE, Open-Meteo, Nominatim) |
| Geolocalização | `EventosScreen` (perto de mim), `CadastroEventoScreen` (local da festa) |
| Câmera / galeria | `CadastroEventoScreen` (cartaz) |
| Notificações | `src/notifications.js` (lembrete dos favoritos) |
| Armazenamento local | `src/storage.js` (favoritos offline e cache da lista) |

## Roteiro sugerido para a apresentação
1. Mostrar a lista de eventos e usar filtros (cidade, estilo, aparelhagem).
2. Abrir um evento: previsão do tempo (API externa), favoritar, "Como chegar", compartilhar.
3. Cadastrar um evento novo: tirar foto do cartaz, usar a localização, escolher atrações.
4. Editar o evento e mostrar a atualização na lista.
5. Desligar o Wi-Fi do celular e mostrar os favoritos funcionando offline.
