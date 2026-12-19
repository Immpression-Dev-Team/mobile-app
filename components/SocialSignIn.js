import React, { useEffect, useState } from "react";
import { View, Text, Pressable, StyleSheet, Platform, ActivityIndicator } from "react-native";
import { useNavigation } from "@react-navigation/native";
import axios from "axios";
import Icon from "react-native-vector-icons/FontAwesome";
import * as AppleAuthentication from "expo-apple-authentication";
import {
  GoogleSignin,
  statusCodes,
  isSuccessResponse,
  isErrorWithCode,
} from "@react-native-google-signin/google-signin";
import { API_URL } from "../API_URL";
import { useAuth } from "../state/AuthProvider";
import { needsProfileSetup } from "../utils/profileSetup";

// ID tokens are issued for the web client on both platforms; the backend
// verifies that audience.
GoogleSignin.configure({
  webClientId: process.env.EXPO_PUBLIC_WEB_CLIENT_ID,
  iosClientId: process.env.EXPO_PUBLIC_IOS_CLIENT_ID,
});

/**
 * "Continue with Google" (both platforms) and "Continue with Apple" (iOS).
 * Works for sign in and sign up: accounts without a username continue to
 * "Set Up Your Profile"; everyone else goes to Home.
 */
export default function SocialSignIn({ onError }) {
  const navigation = useNavigation();
  const { login } = useAuth();
  const [busy, setBusy] = useState(null); // "google" | "apple" | null
  const [appleAvailable, setAppleAvailable] = useState(false);

  useEffect(() => {
    if (Platform.OS !== "ios") return;
    AppleAuthentication.isAvailableAsync().then(setAppleAvailable).catch(() => {});
  }, []);

  const finish = async (data) => {
    await login(data);
    // Accounts without a username: App.js switches to the setup screens on
    // its own. Returning accounts: go to Home explicitly (Home also exists
    // for guests, so the navigator could otherwise stay where it was).
    if (!needsProfileSetup(data)) {
      navigation.reset({ index: 0, routes: [{ name: "Home" }] });
    }
  };

  const fail = (provider, err) => {
    console.error(`${provider} sign-in error:`, err?.response?.data || err?.message || err);
    onError?.(err?.response?.data?.error || `Couldn't sign in with ${provider}. Please try again.`);
  };

  const signInWithGoogle = async () => {
    onError?.("");
    setBusy("google");
    try {
      if (Platform.OS === "android") {
        await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      }
      const res = await GoogleSignin.signIn();
      if (!isSuccessResponse(res)) return; // user closed the sheet
      const idToken = res.data?.idToken;
      if (!idToken) throw new Error("Google didn't return an ID token");
      const { data } = await axios.post(`${API_URL}/google-login`, { token: idToken });
      await finish(data);
    } catch (err) {
      if (isErrorWithCode(err) && err.code === statusCodes.IN_PROGRESS) return;
      fail("Google", err);
    } finally {
      setBusy(null);
    }
  };

  const signInWithApple = async () => {
    onError?.("");
    setBusy("apple");
    try {
      const cred = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });
      // Apple only shares the name the first time someone signs in.
      const fullName = [cred.fullName?.givenName, cred.fullName?.familyName]
        .filter(Boolean)
        .join(" ");
      const { data } = await axios.post(`${API_URL}/apple-login`, {
        identityToken: cred.identityToken,
        fullName,
      });
      await finish(data);
    } catch (err) {
      if (err?.code === "ERR_REQUEST_CANCELED") return;
      fail("Apple", err);
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={signInWithGoogle}
        disabled={!!busy}
        style={({ pressed }) => [styles.googleBtn, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel="Continue with Google"
      >
        {busy === "google" ? (
          <ActivityIndicator color="#1F1F1F" />
        ) : (
          <>
            <Icon name="google" size={18} color="#4285F4" style={styles.icon} />
            <Text style={styles.googleText}>Continue with Google</Text>
          </>
        )}
      </Pressable>

      {appleAvailable && (
        <AppleAuthentication.AppleAuthenticationButton
          buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
          buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
          cornerRadius={12}
          style={styles.appleBtn}
          onPress={busy ? () => {} : signInWithApple}
        />
      )}

    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: "100%", gap: 10 },
  googleBtn: {
    height: 50,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: "#C6C7DE",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  pressed: { opacity: 0.8 },
  icon: { marginRight: 10 },
  googleText: { color: "#1F1F1F", fontSize: 16, fontWeight: "600" },
  appleBtn: { width: "100%", height: 50 },
});
