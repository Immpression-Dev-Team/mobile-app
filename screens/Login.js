import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  Pressable,
  Image,
  ImageBackground,
  ScrollView,
  useWindowDimensions,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import Icon from "react-native-vector-icons/FontAwesome";
import SocialSignIn from "../components/SocialSignIn";

const logoImage = require("../assets/Logo_T.png");
const headerImage = require("../assets/headers/Immpression_multi.png");
const backgroundImage = require("../assets/backgrounds/paint_background.png");

// Entry screen for signed-out users. Google/Apple sign in or create the
// account in one step; email login and sign-up open their own screens.
const Login = () => {
  const navigation = useNavigation();
  const [error, setError] = useState("");
  const { height } = useWindowDimensions();
  const compact = height < 700; // e.g. iPhone SE / small Androids

  return (
    <ImageBackground source={backgroundImage} style={styles.bg}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        bounces={false}
      >
        <View style={[styles.header, compact && styles.headerCompact]}>
          <Image source={logoImage} style={[styles.logo, compact && styles.logoCompact]} />
          <Image source={headerImage} style={styles.headerImage} />
        </View>

        <View style={styles.card}>
          <Text style={styles.title}>Welcome to Immpression</Text>
          <Text style={styles.subtitle}>Discover, collect and sell original art.</Text>

          <SocialSignIn onError={setError} />

          {!!error && <Text style={styles.error}>{error}</Text>}

          <View style={styles.dividerRow}>
            <View style={styles.line} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.line} />
          </View>

          <Pressable
            onPress={() => navigation.navigate("EmailLogin")}
            style={({ pressed }) => [styles.emailBtn, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            <Icon name="envelope" size={16} color="#fff" style={styles.btnIcon} />
            <Text style={styles.emailText}>Log In with Email</Text>
          </Pressable>

          <Pressable
            onPress={() => navigation.navigate("RequestOtp")}
            style={styles.linkBtn}
            hitSlop={8}
            accessibilityRole="button"
          >
            <Text style={styles.signUpText}>
              New here? <Text style={styles.signUpLink}>Sign Up</Text>
            </Text>
          </Pressable>

          <Pressable
            onPress={() => navigation.navigate("Home")}
            style={styles.linkBtn}
            hitSlop={8}
            accessibilityRole="button"
          >
            <Text style={styles.guestText}>Continue as Guest</Text>
          </Pressable>

          <Text style={styles.terms}>
            By continuing, you agree to the{" "}
            <Text style={styles.termsLink} onPress={() => navigation.navigate("TermsOfService")}>
              Terms of Service
            </Text>
            .
          </Text>
        </View>
      </ScrollView>
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  bg: { flex: 1, resizeMode: "cover" },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 24,
  },

  header: { alignItems: "center", gap: 8, marginBottom: 16 },
  headerCompact: { gap: 4, marginBottom: 10 },
  logo: { width: 72, height: 72, resizeMode: "contain" },
  logoCompact: { width: 56, height: 56 },
  headerImage: { width: 220, height: 56, resizeMode: "contain" },

  card: {
    backgroundColor: "rgba(255,255,255,0.94)",
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 22,
    width: "100%",
    maxWidth: 420,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 16,
    elevation: 4,
    alignItems: "center",
  },
  title: { fontSize: 22, fontWeight: "800", color: "#1E2A3A", textAlign: "center" },
  subtitle: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
    marginTop: 4,
    marginBottom: 18,
  },

  error: { color: "red", textAlign: "center", marginTop: 10, alignSelf: "stretch" },

  dividerRow: { flexDirection: "row", alignItems: "center", width: "100%", marginVertical: 14 },
  line: { flex: 1, height: 1, backgroundColor: "#D1D5DB" },
  dividerText: { marginHorizontal: 10, color: "#6B7280", fontSize: 13, fontWeight: "600" },

  emailBtn: {
    height: 50,
    borderRadius: 12,
    backgroundColor: "#1E2A3A",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  pressed: { opacity: 0.85 },
  btnIcon: { marginRight: 10 },
  emailText: { color: "#fff", fontSize: 16, fontWeight: "700" },

  linkBtn: { marginTop: 14 },
  signUpText: { color: "#4B5563", fontSize: 15 },
  signUpLink: { color: "#1E2A3A", fontWeight: "700", textDecorationLine: "underline" },
  guestText: { color: "#6B7280", fontSize: 14, fontWeight: "600", textDecorationLine: "underline" },

  terms: { marginTop: 16, fontSize: 12, color: "#6B7280", textAlign: "center" },
  termsLink: { color: "#1E2A3A", fontWeight: "600", textDecorationLine: "underline" },
});

export default Login;
