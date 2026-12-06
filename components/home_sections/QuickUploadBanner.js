import React from "react";
import { Pressable, Image, StyleSheet } from "react-native";
import useSellFlow from "../../hooks/useSellFlow";

const banner = require("../../assets/quickupload.png");
const { width, height } = Image.resolveAssetSource(banner);

// Home screen shortcut into the Sell flow (same entry as the footer Sell button).
export default function QuickUploadBanner() {
  const { startSell, checkingStripe, stripeModal } = useSellFlow();

  return (
    <>
      {stripeModal}
      <Pressable
        onPress={startSell}
        disabled={checkingStripe}
        accessibilityRole="button"
        accessibilityLabel="Upload artwork"
        style={({ pressed }) => [styles.wrap, pressed && styles.pressed]}
      >
        <Image source={banner} style={styles.image} resizeMode="contain" />
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginHorizontal: 16,
    marginTop: 4,
    marginBottom: 8,
  },
  pressed: { opacity: 0.85 },
  image: {
    width: "100%",
    height: undefined,
    aspectRatio: width / height,
  },
});
