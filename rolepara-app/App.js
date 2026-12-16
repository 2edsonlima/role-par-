import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import EventosScreen from './src/screens/EventosScreen';
import DetalhesScreen from './src/screens/DetalhesScreen';
import FavoritosScreen from './src/screens/FavoritosScreen';
import CadastroEventoScreen from './src/screens/CadastroEventoScreen';
import AparelhagensScreen from './src/screens/AparelhagensScreen';
import { prepararNotificacoes } from './src/notifications';
import { cores } from './src/theme';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const temaNavegacao = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: cores.fundo,
    card: cores.card,
    text: cores.texto,
    primary: cores.primaria,
    border: cores.borda,
  },
};

function Abas() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: cores.card },
        headerTintColor: cores.texto,
        tabBarStyle: { backgroundColor: cores.card, borderTopColor: cores.borda },
        tabBarActiveTintColor: cores.primaria,
        tabBarInactiveTintColor: cores.muted,
        tabBarIcon: ({ color, size }) => {
          const icones = { Eventos: 'calendar', Favoritos: 'heart', 'Aparelhagens e DJs': 'musical-notes' };
          return <Ionicons name={icones[route.name]} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Eventos" component={EventosScreen} options={{ title: 'Rolê Pará' }} />
      <Tab.Screen name="Favoritos" component={FavoritosScreen} />
      <Tab.Screen name="Aparelhagens e DJs" component={AparelhagensScreen} />
    </Tab.Navigator>
  );
}

export default function App() {
  useEffect(() => {
    prepararNotificacoes();
  }, []);

  return (
    <NavigationContainer theme={temaNavegacao}>
      <StatusBar style="light" />
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: cores.card },
          headerTintColor: cores.texto,
        }}
      >
        <Stack.Screen name="Abas" component={Abas} options={{ headerShown: false }} />
        <Stack.Screen name="Detalhes" component={DetalhesScreen} options={{ title: 'Detalhes do evento' }} />
        <Stack.Screen name="CadastroEvento" component={CadastroEventoScreen} options={{ title: 'Evento' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
