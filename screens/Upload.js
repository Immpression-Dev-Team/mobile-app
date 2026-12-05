import React, { useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
  Platform,
  Switch,
  KeyboardAvoidingView,
  Keyboard,
  TouchableWithoutFeedback,
  ScrollView,
  findNodeHandle,
  UIManager,
  Modal,
  Pressable,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import * as FileSystem from "expo-file-system/legacy";
import DropDownPicker from "react-native-dropdown-picker";
import { useAuth } from "../state/AuthProvider";
import { uploadImage } from "../API/API";
import ScreenTemplate from "./Template/ScreenTemplate";
import LoadingSection from "../components/home_sections/SectionTemplate/LoadingSection";
import CropSelector from "../components/CropSelector";

// Build a Cloudinary crop transformation URL from the original upload URL.
// cropData: { originX, originY, width, height } in original image pixels.
function buildCroppedUrl(originalUrl, cropData) {
  if (!cropData || !cropData.width || !cropData.height) return originalUrl;
  const { originX, originY, width, height } = cropData;
  const t = `c_crop,x_${originX},y_${originY},w_${width},h_${height}`;
  return originalUrl.replace("/upload/", `/upload/${t}/`);
}

const Upload = ({ route }) => {
  const { userData } = useAuth();
  const navigation = useNavigation();
  const [step, setStep] = useState(1);

  const [image, setImage] = useState(null);         // full original picker asset
  const [cropData, setCropData] = useState(null);   // { originX, originY, width, height } pixels
  const [showCropSelector, setShowCropSelector] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");

  const [height, setHeight] = useState("");
  const [width, setWidth] = useState("");
  const [length, setLength] = useState("");
  const [weight, setWeight] = useState("");

  const [isSigned, setIsSigned] = useState(false);
  const [isFramed, setIsFramed] = useState(false);
  const [category, setCategory] = useState("");
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([
    { label: "Paintings", value: "paintings" },
    { label: "Photography", value: "photography" },
    { label: "Graphic Design", value: "graphic design" },
    { label: "Illustrations", value: "illustrations" },
    { label: "Sculptures", value: "sculptures" },
    { label: "Woodwork", value: "woodwork" },
    { label: "Graffiti", value: "graffiti" },
    { label: "Stencil", value: "stencil" },
  ]);
  // Chosen on the FulfillmentChoice screen before reaching this flow.
  const [fulfillmentType] = useState(route?.params?.fulfillmentType || null);
  // Portfolio = "Not for Sale": no price, shipping or print details.
  const isPortfolio = fulfillmentType === "portfolio";
  const [isLoading, setIsLoading] = useState(false);
  const [showMeasureHelp, setShowMeasureHelp] = useState(false);

  const scrollRef = useRef(null);
  const titleRef = useRef(null);
  const descRef = useRef(null);
  const heightRef = useRef(null);
  const widthRef = useRef(null);
  const lengthRef = useRef(null);
  const weightRef = useRef(null);
  const priceRef = useRef(null);

  const displayError = (msg) =>
    Platform.OS === "web" ? alert(msg) : Alert.alert("Error", msg);

  const selectImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return alert("Permission required");

    // allowsEditing: false — we handle crop ourselves so the full original is preserved
    const picker = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 1,
    });

    if (!picker.canceled) {
      const selected = picker.assets[0];

      // Convert to JPEG at full resolution — no resize, no crop.
      // Required because iPhones return HEIC by default, which browsers and the
      // admin panel cannot display. Dimensions are unchanged by this step.
      const jpeg = await ImageManipulator.manipulateAsync(
        selected.uri,
        [],
        { compress: 0.95, format: ImageManipulator.SaveFormat.JPEG }
      );

      setImage({ ...selected, uri: jpeg.uri });
      setCropData(null);
      setShowCropSelector(true);
    }
  };

  const handleCropConfirmed = (pixelCrop) => {
    setCropData(pixelCrop);
    setShowCropSelector(false);
  };

  const handleCropCancelled = () => {
    // Keep the image but with no crop (full image)
    setCropData(null);
    setShowCropSelector(false);
  };

  const scrollIntoView = (ref) => {
    if (!ref?.current || !scrollRef?.current) return;
    const node = findNodeHandle(ref.current);
    if (!node) return;
    UIManager.measureLayout(
      node,
      findNodeHandle(scrollRef.current),
      () => {},
      (x, y) => scrollRef.current.scrollTo({ y: Math.max(0, y - 20), animated: true })
    );
  };

  const handleSubmit = async () => {
    const isPOD = fulfillmentType === "print_on_demand";
    const priceVal = parseFloat(price);
    const heightVal = parseFloat(height);
    const widthVal = parseFloat(width);
    const lengthVal = parseFloat(length);
    const weightVal = parseFloat(weight);

    if (!image || !title || !description || !category || !fulfillmentType) {
      return displayError("Please complete all fields");
    }

    if (isPortfolio) {
      // Not for sale: no price or weight; dimensions are optional details.
      const givenDims = [heightVal, widthVal, lengthVal].filter((v) => !Number.isNaN(v));
      if (givenDims.some((v) => v <= 0)) {
        return displayError("Numeric fields must be positive values.");
      }
    } else {
      if (!priceVal) {
        return displayError("Please complete all fields");
      }
      if (!isPOD && (!heightVal || !widthVal || !lengthVal || !weightVal)) {
        return displayError("Please complete all fields");
      }
      if (priceVal <= 0) {
        return displayError("Numeric fields must be positive values.");
      }
      if (!isPOD && (heightVal <= 0 || widthVal <= 0 || lengthVal <= 0 || weightVal <= 0)) {
        return displayError("Numeric fields must be positive values.");
      }
    }

    setIsLoading(true);

    try {
      // 1) Upload the ORIGINAL image to Cloudinary (no crop, no resize).
      // Uses expo-file-system's native uploadAsync instead of fetch+FormData:
      // RN's newer fetch implementation (SDK 57+) doesn't accept the classic
      // { uri, name, type } object shape for a FormData file field, so a
      // plain fetch() upload fails/crashes. uploadAsync encodes the
      // multipart body natively and isn't affected by that.
      const cloudRes = await FileSystem.uploadAsync(
        "https://api.cloudinary.com/v1_1/dttomxwev/image/upload",
        image.uri,
        {
          uploadType: FileSystem.FileSystemUploadType.MULTIPART,
          fieldName: "file",
          mimeType: "image/jpeg", // always JPEG — converted in selectImage
          parameters: {
            upload_preset: "edevre",
            folder: "artwork",
          },
        }
      );
      const result = JSON.parse(cloudRes.body);

      if (!result.secure_url) return displayError("Image upload failed");

      const originalUrl = result.secure_url;

      // 2) Build the display URL — Cloudinary crop transformation applied on-the-fly
      const displayUrl = buildCroppedUrl(originalUrl, cropData);

      // 3) Send metadata to backend
      const payload = {
        userId: userData.user.user._id,
        artistName: userData.user.user.name,
        name: title,
        imageLink: displayUrl,           // cropped view (or full original if no crop)
        originalImageLink: originalUrl,  // always the untouched original
        ...(!isPortfolio && { price: priceVal }),
        description,
        category,
        stage: "review",
        fulfillmentType,
        ...(isPortfolio && {
          ...((height || width || length) && {
            dimensions: {
              ...(height && { height: heightVal }),
              ...(width && { width: widthVal }),
              ...(length && { length: lengthVal }),
            },
          }),
          isSigned,
          isFramed,
        }),
        ...(!isPOD && !isPortfolio && {
          dimensions: { height: heightVal, width: widthVal, length: lengthVal },
          weight: weightVal,
          isSigned,
          isFramed,
        }),
        ...(isPOD && {
          printSourceMeta: {
            width: image.width,
            height: image.height,
            format: "jpeg", // always normalized to JPEG in selectImage()
            imageUrl: displayUrl,
            originalImageUrl: originalUrl,
          },
        }),
      };

      const dbRes = await uploadImage(payload, userData.token);

      if (dbRes.success) {
        Alert.alert("Success", "Artwork submitted for review!");
        setStep(1);
        setImage(null);
        setCropData(null);
        setTitle("");
        setDescription("");
        setCategory("");
        setPrice("");
        setHeight("");
        setWidth("");
        setLength("");
        setWeight("");
        setIsSigned(false);
        setIsFramed(false);
        navigation.navigate("Home");
      } else {
        displayError("Server Error: " + (dbRes.data?.error || ""));
      }
    } catch (e) {
      console.error("Error submitting:", e);
      displayError("An error occurred: " + (e?.message || "Unknown error"));
    } finally {
      setIsLoading(false);
    }
  };

  const isStepOneValid = image && title && description && category && fulfillmentType;
  const isStepTwoValid = isPortfolio
    ? true // nothing required: dimensions/signed/framed are optional
    : fulfillmentType === "print_on_demand"
      ? !!price
      : !!(price && height && width && length && weight);

  return (
    <ScreenTemplate>
      {/* ── Crop selector modal ─────────────────────────────────── */}
      <Modal
        visible={showCropSelector}
        animationType="slide"
        statusBarTranslucent
        onRequestClose={handleCropCancelled}
      >
        {image ? (
          <CropSelector
            imageUri={image.uri}
            imageWidth={image.width}
            imageHeight={image.height}
            onConfirm={handleCropConfirmed}
            onCancel={handleCropCancelled}
          />
        ) : null}
      </Modal>

      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.container}
          keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
        >
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {step === 1 && (
              <View style={styles.card}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                  <Text style={styles.backText}>← Back</Text>
                </TouchableOpacity>

                {/* Image picker box */}
                <TouchableOpacity style={styles.imageBox} onPress={selectImage}>
                  {image ? (
                    <Image source={{ uri: image.uri }} style={styles.imagePreview} />
                  ) : (
                    <Text style={styles.imageText}>Tap to Upload Image</Text>
                  )}
                </TouchableOpacity>

                {/* Crop status + re-crop button */}
                {image && (
                  <View style={styles.cropStatusRow}>
                    <Text style={styles.cropStatusText}>
                      {cropData ? "✂ Crop applied" : "✂ No crop (full image)"}
                    </Text>
                    <TouchableOpacity onPress={() => setShowCropSelector(true)}>
                      <Text style={styles.recropLink}>Adjust crop</Text>
                    </TouchableOpacity>
                  </View>
                )}

                <TextInput
                  ref={titleRef}
                  style={styles.input}
                  placeholder="Title"
                  value={title}
                  onChangeText={setTitle}
                  returnKeyType="next"
                  blurOnSubmit={false}
                  onFocus={() => scrollIntoView(titleRef)}
                  onSubmitEditing={() => descRef.current?.focus()}
                />

                <TextInput
                  ref={descRef}
                  style={styles.inputMultiline}
                  placeholder="Description"
                  value={description}
                  onChangeText={setDescription}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                  returnKeyType="done"
                  onFocus={() => scrollIntoView(descRef)}
                />

                <DropDownPicker
                  open={open}
                  value={category}
                  items={items}
                  setOpen={setOpen}
                  setValue={setCategory}
                  setItems={setItems}
                  placeholder="Category"
                  style={styles.dropdown}
                  dropDownContainerStyle={{ maxHeight: 180 }}
                  listMode="MODAL"
                />

                <TouchableOpacity
                  style={[styles.button, { opacity: isStepOneValid ? 1 : 0.5 }]}
                  onPress={() => isStepOneValid && setStep(2)}
                  disabled={!isStepOneValid}
                >
                  <Text style={styles.buttonText}>Continue</Text>
                </TouchableOpacity>
              </View>
            )}

            {step === 2 && (
              <View style={styles.card}>
                <TouchableOpacity onPress={() => setStep(1)} style={styles.backButton}>
                  <Text style={styles.backText}>← Back</Text>
                </TouchableOpacity>

                {image && <Image source={{ uri: image.uri }} style={styles.imagePreviewTop} />}

                {isPortfolio ? (
                  <>
                    <Text style={styles.podNote}>
                      Portfolio art is shown on your profile and in discovery, marked
                      &quot;Not for Sale&quot;. Add any details you like — all optional.
                    </Text>
                    <View style={styles.dimRow}>
                      <View style={styles.dimItem}>
                        <Text style={styles.dimLabel}>Height (in)</Text>
                        <TextInput
                          ref={heightRef}
                          style={styles.dimInput}
                          placeholder="Optional"
                          value={height}
                          onChangeText={setHeight}
                          keyboardType="numeric"
                          returnKeyType="next"
                          blurOnSubmit={false}
                          onFocus={() => scrollIntoView(heightRef)}
                          onSubmitEditing={() => widthRef.current?.focus()}
                        />
                      </View>
                      <View style={styles.dimItem}>
                        <Text style={styles.dimLabel}>Width (in)</Text>
                        <TextInput
                          ref={widthRef}
                          style={styles.dimInput}
                          placeholder="Optional"
                          value={width}
                          onChangeText={setWidth}
                          keyboardType="numeric"
                          returnKeyType="next"
                          blurOnSubmit={false}
                          onFocus={() => scrollIntoView(widthRef)}
                          onSubmitEditing={() => lengthRef.current?.focus()}
                        />
                      </View>
                      <View style={styles.dimItem}>
                        <Text style={styles.dimLabel}>Length (in)</Text>
                        <TextInput
                          ref={lengthRef}
                          style={styles.dimInput}
                          placeholder="Optional"
                          value={length}
                          onChangeText={setLength}
                          keyboardType="numeric"
                          returnKeyType="done"
                          onFocus={() => scrollIntoView(lengthRef)}
                          onSubmitEditing={Keyboard.dismiss}
                        />
                      </View>
                    </View>

                    <View style={styles.switchRow}>
                      <Text>Signed:</Text>
                      <Switch value={isSigned} onValueChange={setIsSigned} />
                    </View>
                    <View style={styles.switchRow}>
                      <Text>Framed:</Text>
                      <Switch value={isFramed} onValueChange={setIsFramed} />
                    </View>
                  </>
                ) : fulfillmentType === "print_on_demand" ? (
                  <>
                    <Text style={styles.podNote}>
                      Immpression will handle print sizing and packaging for this artwork — you just set the price.
                    </Text>
                    <View style={styles.col}>
                      <Text style={styles.smallLabel}>Price ($)</Text>
                      <TextInput
                        ref={priceRef}
                        style={styles.input}
                        placeholder="e.g. 299.99"
                        value={price}
                        onChangeText={setPrice}
                        keyboardType="numeric"
                        returnKeyType="done"
                        onFocus={() => scrollIntoView(priceRef)}
                        onSubmitEditing={() => {
                          if (isStepTwoValid) handleSubmit();
                          Keyboard.dismiss();
                        }}
                      />
                    </View>
                  </>
                ) : (
                  <>
                    <View style={styles.dimRow}>
                      <View style={styles.dimItem}>
                        <Text style={styles.dimLabel}>Height (in)</Text>
                        <TextInput
                          ref={heightRef}
                          style={styles.dimInput}
                          placeholder="e.g. 24"
                          value={height}
                          onChangeText={setHeight}
                          keyboardType="numeric"
                          returnKeyType="next"
                          blurOnSubmit={false}
                          onFocus={() => scrollIntoView(heightRef)}
                          onSubmitEditing={() => widthRef.current?.focus()}
                        />
                      </View>
                      <View style={styles.dimItem}>
                        <Text style={styles.dimLabel}>Width (in)</Text>
                        <TextInput
                          ref={widthRef}
                          style={styles.dimInput}
                          placeholder="e.g. 36"
                          value={width}
                          onChangeText={setWidth}
                          keyboardType="numeric"
                          returnKeyType="next"
                          blurOnSubmit={false}
                          onFocus={() => scrollIntoView(widthRef)}
                          onSubmitEditing={() => lengthRef.current?.focus()}
                        />
                      </View>
                      <View style={styles.dimItem}>
                        <Text style={styles.dimLabel}>Length (in)</Text>
                        <TextInput
                          ref={lengthRef}
                          style={styles.dimInput}
                          placeholder="e.g. 2"
                          value={length}
                          onChangeText={setLength}
                          keyboardType="numeric"
                          returnKeyType="next"
                          blurOnSubmit={false}
                          onFocus={() => scrollIntoView(lengthRef)}
                          onSubmitEditing={() => weightRef.current?.focus()}
                        />
                      </View>
                    </View>

                    <TouchableOpacity
                      onPress={() => setShowMeasureHelp(true)}
                      style={styles.measureLink}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.measureLinkText}>📏 How to measure</Text>
                    </TouchableOpacity>

                    <View style={styles.switchRow}>
                      <Text>Signed:</Text>
                      <Switch value={isSigned} onValueChange={setIsSigned} />
                    </View>
                    <View style={styles.switchRow}>
                      <Text>Framed:</Text>
                      <Switch value={isFramed} onValueChange={setIsFramed} />
                    </View>

                    <View style={styles.rowTwo}>
                      <View style={styles.col}>
                        <Text style={styles.smallLabel}>Weight (lb)</Text>
                        <TextInput
                          ref={weightRef}
                          style={styles.input}
                          placeholder="e.g. 12.5"
                          value={weight}
                          onChangeText={setWeight}
                          keyboardType="numeric"
                          returnKeyType="next"
                          blurOnSubmit={false}
                          onFocus={() => scrollIntoView(weightRef)}
                          onSubmitEditing={() => priceRef.current?.focus()}
                        />
                      </View>
                      <View style={styles.col}>
                        <Text style={styles.smallLabel}>Price ($)</Text>
                        <TextInput
                          ref={priceRef}
                          style={styles.input}
                          placeholder="e.g. 299.99"
                          value={price}
                          onChangeText={setPrice}
                          keyboardType="numeric"
                          returnKeyType="done"
                          onFocus={() => scrollIntoView(priceRef)}
                          onSubmitEditing={() => {
                            if (isStepTwoValid) handleSubmit();
                            Keyboard.dismiss();
                          }}
                        />
                      </View>
                    </View>
                  </>
                )}

                <TouchableOpacity
                  style={[styles.button, { marginTop: 16, opacity: isStepTwoValid ? 1 : 0.5 }]}
                  onPress={() => isStepTwoValid && handleSubmit()}
                  disabled={!isStepTwoValid}
                >
                  <Text style={styles.buttonText}>Submit</Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>

          {/* Measuring guide modal */}
          <Modal
            visible={showMeasureHelp}
            transparent
            animationType="fade"
            onRequestClose={() => setShowMeasureHelp(false)}
          >
            <Pressable style={styles.modalBackdrop} onPress={() => setShowMeasureHelp(false)}>
              <View style={styles.modalCard} pointerEvents="box-none">
                <Text style={styles.modalTitle}>How to Measure Your Artwork</Text>
                <Text style={styles.modalSub}>Use a tape measure. Enter inches.</Text>

                <View style={styles.diagramWrap}>
                  <View style={styles.canvas}>
                    <View style={styles.rect}>
                      <View style={[styles.arrowH, { top: "100%" }]}>
                        <View style={styles.arrowLine} />
                        <Text style={styles.arrowLabel}>Width</Text>
                        <View style={styles.arrowLine} />
                      </View>
                      <View style={styles.arrowVWrap}>
                        <View style={styles.arrowV}>
                          <View style={styles.arrowLineV} />
                          <Text style={styles.arrowLabel}>Height</Text>
                          <View style={styles.arrowLineV} />
                        </View>
                      </View>
                      <View style={styles.depthBadge}>
                        <Text style={styles.depthText}>Length (Depth)</Text>
                      </View>
                    </View>
                  </View>
                </View>

                <View style={styles.tipList}>
                  <Text style={styles.tip}>• Height: top to bottom.</Text>
                  <Text style={styles.tip}>• Width: left to right.</Text>
                  <Text style={styles.tip}>• Length (depth): thickness of canvas/frame.</Text>
                </View>

                <TouchableOpacity
                  style={styles.closeBtn}
                  onPress={() => setShowMeasureHelp(false)}
                  activeOpacity={0.85}
                >
                  <Text style={styles.closeBtnText}>Got it</Text>
                </TouchableOpacity>
              </View>
            </Pressable>
          </Modal>

          {isLoading && (
            <View style={styles.loadingOverlay}>
              <LoadingSection loadingMsg="Uploading Your Art!" size="large" />
            </View>
          )}
        </KeyboardAvoidingView>
      </TouchableWithoutFeedback>
    </ScreenTemplate>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 40 },
  card: { paddingVertical: 8 },

  input: {
    borderWidth: 1, borderColor: "#ccc", borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 12, marginBottom: 12,
    backgroundColor: "#fff", fontSize: 15,
  },
  inputMultiline: {
    borderWidth: 1, borderColor: "#ccc", borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 12, marginBottom: 12,
    backgroundColor: "#fff", minHeight: 90, fontSize: 15,
  },
  dropdown: { borderColor: "#ccc", backgroundColor: "#fff", marginBottom: 12 },

  podNote: {
    fontSize: 13, color: "#4338CA", backgroundColor: "#EEF2FF",
    borderRadius: 10, padding: 12, marginBottom: 16, lineHeight: 18,
  },

  imageBox: {
    borderWidth: 2, borderColor: "#007bff", borderRadius: 10, padding: 10,
    marginBottom: 8, height: 200, justifyContent: "center", alignItems: "center",
    backgroundColor: "#e6f0ff",
  },
  imageText: { color: "#007bff", fontSize: 16 },
  imagePreview: { width: "100%", height: "100%", borderRadius: 8 },
  imagePreviewTop: { width: "100%", height: 200, borderRadius: 10, marginBottom: 16 },

  cropStatusRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  cropStatusText: { fontSize: 12, color: "#555" },
  recropLink: { fontSize: 12, color: "#007bff", fontWeight: "700" },

  button: {
    backgroundColor: "#007bff", paddingVertical: 14, borderRadius: 10,
    alignItems: "center", shadowColor: "#000", shadowOpacity: 0.08,
    shadowRadius: 8, shadowOffset: { width: 0, height: 2 },
  },
  buttonText: { color: "#fff", fontWeight: "bold", fontSize: 16 },

  dimRow: { flexDirection: "row", gap: 10, marginBottom: 6 },
  dimItem: { flex: 1 },
  dimLabel: { fontSize: 12, color: "#555", marginBottom: 6, fontWeight: "600" },
  dimInput: {
    borderWidth: 1, borderColor: "#ccc", borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 12, backgroundColor: "#fff", fontSize: 15,
  },
  measureLink: { alignSelf: "flex-start", marginBottom: 12, marginTop: 6 },
  measureLinkText: { color: "#007bff", fontWeight: "700" },

  rowTwo: { flexDirection: "row", gap: 10 },
  col: { flex: 1 },
  smallLabel: { fontSize: 12, color: "#555", marginBottom: 6, fontWeight: "600" },
  switchRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  backButton: { marginBottom: 12 },
  backText: { color: "#007bff", fontSize: 16, fontWeight: "500" },

  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.35)", justifyContent: "center", padding: 20 },
  modalCard: {
    backgroundColor: "#fff", borderRadius: 14, padding: 16, borderWidth: 1, borderColor: "#E5E7EB",
    shadowColor: "#000", shadowOpacity: 0.12, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 8,
  },
  modalTitle: { fontSize: 18, fontWeight: "800", color: "#0F172A", textAlign: "center", marginBottom: 6 },
  modalSub: { fontSize: 12, color: "#6B7280", textAlign: "center", marginBottom: 12 },

  diagramWrap: { alignItems: "center", marginBottom: 12 },
  canvas: { width: 260, height: 180, backgroundColor: "#F9FAFB", borderRadius: 10, borderWidth: 1, borderColor: "#E5E7EB", justifyContent: "center", alignItems: "center" },
  rect: { width: 160, height: 100, backgroundColor: "#fff", borderWidth: 2, borderColor: "#9CA3AF", borderRadius: 6, justifyContent: "center", alignItems: "center" },
  arrowH: { position: "absolute", width: 160, height: 16, flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 },
  arrowLine: { flex: 1, height: 2, backgroundColor: "#111827" },
  arrowVWrap: { position: "absolute", left: -28, top: 0, bottom: 0, justifyContent: "center" },
  arrowV: { width: 16, height: 100, alignItems: "center", justifyContent: "space-between" },
  arrowLineV: { width: 2, height: 34, backgroundColor: "#111827" },
  arrowLabel: { fontSize: 11, fontWeight: "700", color: "#111827" },
  depthBadge: { position: "absolute", right: -12, bottom: -14, backgroundColor: "#EEF2FF", borderColor: "#C7D2FE", borderWidth: 1, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  depthText: { fontSize: 11, color: "#4338CA", fontWeight: "700" },
  tipList: { marginTop: 6, marginBottom: 12 },
  tip: { color: "#374151", fontSize: 13, marginBottom: 4 },
  closeBtn: { alignSelf: "center", backgroundColor: "#111827", paddingVertical: 10, paddingHorizontal: 20, borderRadius: 999 },
  closeBtnText: { color: "#fff", fontWeight: "800", letterSpacing: 0.4 },

  loadingOverlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, justifyContent: "center", alignItems: "center", backgroundColor: "rgba(255,255,255,0.7)", zIndex: 999 },
});

export default Upload;
