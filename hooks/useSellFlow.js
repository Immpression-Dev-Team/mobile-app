import React, { useCallback, useState } from "react";
import { Alert } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useAuth } from "../state/AuthProvider";
import { checkStripeStatus as checkStripeStatusApi } from "../API/API";
import StripeOptionalModal from "../components/StripeOptionalModal";

// Module-level flag: once the user acknowledges the Stripe-optional prompt during
// a session, subsequent Sell taps go straight to the listing flow.
let stripePromptShownThisSession = false;

/**
 * Entry point into the Sell flow (login check -> optional Stripe prompt ->
 * FulfillmentChoice). Shared by the footer Sell button and the home screen
 * Quick Upload banner. Render `stripeModal` somewhere in the caller's tree.
 */
export default function useSellFlow() {
  const navigation = useNavigation();
  const { token } = useAuth();
  const [checkingStripe, setCheckingStripe] = useState(false);
  const [showStripeModal, setShowStripeModal] = useState(false);

  const go = useCallback((screen) => navigation.navigate(screen), [navigation]);

  const startSell = useCallback(async () => {
    if (!token) {
      Alert.alert("Login Required", "Please log in to sell artwork.", [
        { text: "Cancel", style: "cancel" },
        { text: "Go to Login", onPress: () => go("Login") },
      ]);
      return;
    }
    try {
      setCheckingStripe(true);
      const res = await checkStripeStatusApi(token);
      const isOnboarded = !!res?.data?.onboarding_completed;
      if (isOnboarded || stripePromptShownThisSession) {
        go("FulfillmentChoice");
      } else {
        setShowStripeModal(true);
      }
    } catch (e) {
      console.error("Stripe status check failed:", e?.response?.data || e);
      if (stripePromptShownThisSession) {
        go("FulfillmentChoice");
      } else {
        setShowStripeModal(true);
      }
    } finally {
      setCheckingStripe(false);
    }
  }, [token, go]);

  const handleConnectStripe = useCallback(() => {
    setShowStripeModal(false);
    navigation.navigate("StripeGate", { next: "FulfillmentChoice" });
  }, [navigation]);

  const handleContinueWithoutStripe = useCallback(() => {
    stripePromptShownThisSession = true;
    setShowStripeModal(false);
    go("FulfillmentChoice");
  }, [go]);

  const stripeModal = (
    <StripeOptionalModal
      visible={showStripeModal}
      onConnectStripe={handleConnectStripe}
      onContinueWithout={handleContinueWithoutStripe}
    />
  );

  return { startSell, checkingStripe, stripeModal };
}
