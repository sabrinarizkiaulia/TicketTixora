
import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";

import { useAuth } from "../auth";
import { C } from "../theme";
import { Loading } from "../components/UI";

import LandingScreen from "../screens/LandingScreen";
import LoginScreen from "../screens/LoginScreen";
import RegisterScreen from "../screens/RegisterScreen";

import HomeScreen from "../screens/HomeScreen";
import EventsScreen from "../screens/EventsScreen";
import EventDetailScreen from "../screens/EventDetailScreen";
import BookingScreen from "../screens/BookingScreen";
import PaymentScreen from "../screens/PaymentScreen";
import PaymentSuccessScreen from "../screens/PaymentSuccessScreen";
import OrdersScreen from "../screens/OrdersScreen";
import OrderDetailScreen from "../screens/OrderDetailScreen";
import TicketsScreen from "../screens/TicketsScreen";
import FavoritesScreen from "../screens/FavoritesScreen";
import ProfileScreen from "../screens/ProfileScreen";
import SettingsScreen from "../screens/SettingsScreen";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const tabIcons = {
  Beranda: {
    outline: "home-outline",
    filled: "home",
  },
  Konser: {
    outline: "musical-notes-outline",
    filled: "musical-notes",
  },
  Favorit: {
    outline: "heart-outline",
    filled: "heart",
  },
  Pesanan: {
    outline: "receipt-outline",
    filled: "receipt",
  },
  Akun: {
    outline: "person-outline",
    filled: "person",
  },
};

function Tabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,

        tabBarActiveTintColor: C.primary,
        tabBarInactiveTintColor: "#A49BAE",

        tabBarShowLabel: true,
        tabBarHideOnKeyboard: true,

        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: "600",
          marginTop: 3,
          marginBottom: 0,
        },

        tabBarIconStyle: {
          marginTop: 0,
        },

        tabBarIcon: ({ focused, color }) => {
          const icon = tabIcons[route.name];

          return (
            <Ionicons
              name={focused ? icon.filled : icon.outline}
              size={22}
              color={color}
            />
          );
        },

        tabBarItemStyle: {
          paddingVertical: 2,
        },

        tabBarStyle: {
          height: 62,
          paddingTop: 5,
          paddingBottom: 5,
          paddingHorizontal: 4,
          backgroundColor: "#FFFFFF",
          borderTopColor: "#EEE7F3",
          borderTopWidth: 1,
          elevation: 8,
        },
      })}
    >
      <Tab.Screen name="Beranda" component={HomeScreen} />
      <Tab.Screen name="Konser" component={EventsScreen} />
      <Tab.Screen name="Favorit" component={FavoritesScreen} />
      <Tab.Screen name="Pesanan" component={OrdersScreen} />
      <Tab.Screen name="Akun" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

const headerOptions = {
  headerTintColor: "#241332",
  headerTitleStyle: {
    fontWeight: "800",
  },
  headerStyle: {
    backgroundColor: "#FFFFFF",
  },
  headerShadowVisible: false,
};

export default function RootNavigator() {
  const { user, ready } = useAuth();

  if (!ready) {
    return <Loading />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={headerOptions}>
        {!user ? (
          <>
            <Stack.Screen
              name="Landing"
              component={LandingScreen}
              options={{
                headerShown: false,
              }}
            />

            <Stack.Screen
              name="Login"
              component={LoginScreen}
              options={{
                headerShown: false,
              }}
            />

            <Stack.Screen
              name="Register"
              component={RegisterScreen}
              options={{
                headerShown: false,
              }}
            />
          </>
        ) : (
          <>
            <Stack.Screen
              name="Tabs"
              component={Tabs}
              options={{
                headerShown: false,
              }}
            />

            <Stack.Screen
              name="EventDetail"
              component={EventDetailScreen}
              options={{
                title: "Detail Konser",
              }}
            />

            <Stack.Screen
              name="Booking"
              component={BookingScreen}
              options={{
                title: "Konfirmasi Pesanan",
              }}
            />

            <Stack.Screen
              name="Payment"
              component={PaymentScreen}
              options={{
                title: "Pembayaran",
              }}
            />

            <Stack.Screen
              name="PaymentSuccess"
              component={PaymentSuccessScreen}
              options={{
                headerShown: false,
              }}
            />

            <Stack.Screen
              name="OrderDetail"
              component={OrderDetailScreen}
              options={{
                title: "Detail Pesanan",
              }}
            />

            <Stack.Screen
              name="Tickets"
              component={TicketsScreen}
              options={{
                title: "E-Tiket Saya",
              }}
            />

            <Stack.Screen
              name="Settings"
              component={SettingsScreen}
              options={{
                title: "Pengaturan",
              }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
