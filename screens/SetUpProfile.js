import React, { useEffect, useRef, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  Pressable,
  Image,
  ImageBackground,
  ActivityIndicator,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  Keyboard,
  TouchableWithoutFeedback,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../state/AuthProvider";
import { checkUsernameAvailable, completeProfileSetup } from "../API/API";
import { pickProfilePhoto, uploadProfilePhoto } from "../utils/profileSetup";

const backgroundImage = require("../assets/backgrounds/paint_background.png");
const defaultAvatar = require("../assets/defaultProfile.jpeg");

const USERNAME_RULE = /^[A-Za-z0-9._]{4,30}$/;
const USERNAME_HINT = "4–30 characters: letters, numbers, periods and underscores.";
// The placeholder picture every account starts with.
const isDefaultPicture = (url) => !url || url.includes("quisplf7viuudtptaund");

/**
 * The only onboarding step for new accounts (email, Google or Apple):
 * an optional profile picture and a required, unique username.
 */
export default function SetUpProfile() {
  const navigation = useNavigation();
  const { userData, login, logout } = useAuth();
  const user = userData?.user?.user;
  const token = userData?.token;

  // Google/Apple sign-ins include a suggestion based on the account name.
  const [username, setUsername] = useState(userData?.suggestedUsername || "");
  // idle | invalid | checking | available | taken | error
  const [status, setStatus] = useState({ state: "idle", message: "" });
  const [photo, setPhoto] = useState(
    isDefaultPicture(user?.profilePictureLink) ? null : user.profilePictureLink
  );
  const [uploading, setUploading] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const checkId = useRef(0);

  // Validate as they type; ask the server once they pause.
  useEffect(() => {
    const value = username.trim();
    if (!value) return setStatus({ state: "idle", message: "" });
    if (!USERNAME_RULE.test(value)) return setStatus({ state: "invalid", message: USERNAME_HINT });

    setStatus({ state: "checking", message: "Checking…" });
    const id = ++checkId.current;
    const t = setTimeout(async () => {
      const res = await checkUsernameAvailable(value, token);
      if (id !== checkId.current) return; // a newer check is running
      if (res?.success && res.available) setStatus({ state: "available", message: "Available" });
      else if (res?.success) setStatus({ state: "taken", message: res.error || "That username is taken." });
      else setStatus({ state: "error", message: "Couldn't check right now. Try again." });
    }, 400);
    return () => clearTimeout(t);
  }, [username, token]);

  const choosePhoto = async () => {
    setPhotoError("");
    try {
      const uri = await pickProfilePhoto();
      if (!uri) return;
      const previous = photo;
      setPhoto(uri); // show it right away
      setUploading(true);
      try {
        const url = await uploadProfilePhoto(uri, user._id, token);
        setPhoto(url);
      } catch (e) {
        setPhoto(previous);
        setPhotoError(e?.message || "Upload failed. You can add a photo later.");
      } finally {
        setUploading(false);
      }
    } catch (e) {
      setPhotoError(e?.message || "Couldn't open your photos.");
    }
  };

  const canContinue = status.state === "available" && !uploading && !saving;

  const handleContinue = async () => {
    if (!canContinue) return;
    Keyboard.dismiss();
    setError("");
    setSaving(true);
    const res = await completeProfileSetup(username.trim(), token);
    if (!res?.success) {
      setSaving(false);
      setError(res?.error || "Couldn't save your profile. Please try again.");
      if (/taken/i.test(res?.error || "")) setStatus({ state: "taken", message: res.error });
      return;
    }
    // Saving the username switches App.js to the full app, starting at Home.
    const { suggestedUsername, isNewUser, ...session } = userData;
    await login({ ...session, user: { ...userData.user, user: res.user } });
  };

  const statusColor = {
    available: "#059669",
    taken: "#DC2626",
    invalid: "#DC2626",
    error: "#DC2626",
  }[status.state] || "#6B7280";

  return (
    <ImageBackground source={backgroundImage} style={styles.bg}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.select({ ios: "padding", android: undefined })}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            bounces={false}
          >
            <View style={styles.card}>
              <Text style={styles.title}>Set Up Your Profile</Text>
              <Text style={styles.subtitle}>Add a photo and pick a username.</Text>

              <Pressable
                onPress={choosePhoto}
                disabled={uploading}
                style={styles.avatarWrap}
                accessibilityRole="button"
                accessibilityLabel="Add profile picture"
              >
                <Image source={photo ? { uri: photo } : defaultAvatar} style={styles.avatar} />
                {uploading && (
                  <View style={styles.avatarOverlay}>
                    <ActivityIndicator color="#fff" />
                  </View>
                )}
                <View style={styles.cameraBadge}>
                  <Ionicons name="camera" size={18} color="#fff" />
                </View>
              </Pressable>
              <Text style={styles.photoHint}>
                {photoError || (photo ? "Tap to change photo" : "Add a photo (optional)")}
              </Text>

              <Text style={styles.label}>Username</Text>
              <View
                style={[
                  styles.inputWrapper,
                  status.state === "available" && styles.inputOk,
                  ["taken", "invalid"].includes(status.state) && styles.inputBad,
                ]}
              >
                <Text style={styles.at}>@</Text>
                <TextInput
                  value={username}
                  onChangeText={(t) => setUsername(t.replace(/\s/g, ""))}
                  placeholder="yourname"
                  placeholderTextColor="#9CA3AF"
                  style={styles.input}
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={30}
                  returnKeyType="done"
                  onSubmitEditing={handleContinue}
                />
                {status.state === "checking" && <ActivityIndicator size="small" color="#6B7280" />}
                {status.state === "available" && (
                  <Ionicons name="checkmark-circle" size={20} color="#059669" />
                )}
                {["taken", "invalid"].includes(status.state) && (
                  <Ionicons name="close-circle" size={20} color="#DC2626" />
                )}
              </View>
              <Text style={[styles.status, { color: statusColor }]}>
                {status.message || " "}
              </Text>

              {!!error && <Text style={styles.error}>{error}</Text>}

              <Pressable
                onPress={handleContinue}
                disabled={!canContinue}
                style={({ pressed }) => [
                  styles.continueBtn,
                  !canContinue && styles.continueDisabled,
                  pressed && canContinue && styles.pressed,
                ]}
                accessibilityRole="button"
              >
                {saving ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.continueText}>Continue</Text>
                )}
              </Pressable>

              <Text style={styles.terms}>
                By continuing, you agree to the{" "}
                <Text style={styles.termsLink} onPress={() => navigation.navigate("TermsOfService")}>
                  Terms of Service
                </Text>
                .
              </Text>

              <Pressable onPress={logout} hitSlop={8} style={styles.switchBtn}>
                <Text style={styles.switchText}>Use a different account</Text>
              </Pressable>
            </View>
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bg: { flex: 1, resizeMode: "cover" },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  card: {
    backgroundColor: "rgba(255,255,255,0.95)",
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 26,
    width: "100%",
    maxWidth: 420,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 16,
    elevation: 4,
  },
  title: { fontSize: 22, fontWeight: "800", color: "#1E2A3A" },
  subtitle: { fontSize: 14, color: "#6B7280", marginTop: 4, marginBottom: 20 },

  avatarWrap: { width: 112, height: 112 },
  avatar: { width: 112, height: 112, borderRadius: 56, backgroundColor: "#E5E7EB" },
  avatarOverlay: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 56,
    backgroundColor: "rgba(0,0,0,0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  cameraBadge: {
    position: "absolute",
    right: 2,
    bottom: 2,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#1E2A3A",
    borderWidth: 2,
    borderColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  photoHint: { fontSize: 13, color: "#6B7280", marginTop: 8, marginBottom: 18, textAlign: "center" },

  label: { alignSelf: "flex-start", fontSize: 14, fontWeight: "700", color: "#1E2A3A", marginBottom: 6 },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F1F2F8",
    borderColor: "#C6C7DE",
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 50,
    width: "100%",
    gap: 8,
  },
  inputOk: { borderColor: "#059669" },
  inputBad: { borderColor: "#DC2626" },
  at: { fontSize: 16, color: "#6B7280", fontWeight: "600" },
  input: { flex: 1, fontSize: 16, color: "#1F2937" },
  status: { alignSelf: "flex-start", fontSize: 13, marginTop: 6 },

  error: { color: "#DC2626", textAlign: "center", marginTop: 8 },

  continueBtn: {
    height: 50,
    borderRadius: 12,
    backgroundColor: "#1E2A3A",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    marginTop: 16,
  },
  continueDisabled: { opacity: 0.45 },
  pressed: { opacity: 0.85 },
  continueText: { color: "#fff", fontSize: 16, fontWeight: "700" },

  terms: { marginTop: 14, fontSize: 12, color: "#6B7280", textAlign: "center" },
  termsLink: { color: "#1E2A3A", fontWeight: "600", textDecorationLine: "underline" },
  switchBtn: { marginTop: 12 },
  switchText: { color: "#6B7280", fontSize: 13, textDecorationLine: "underline" },
});
