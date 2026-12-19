import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import * as FileSystem from "expo-file-system/legacy";
import { uploadProfilePicture, deleteProfilePicture } from "../API/API";

// Accounts get their username on the "Set Up Your Profile" screen; until
// then `name` is empty. Accounts that already have one skip the screen.
// Only when the saved account is present and definitely has no name.
export const needsProfileSetup = (userData) => {
  const account = userData?.user?.user;
  return !!account && typeof account === "object" && !account.name;
};

/**
 * Lets the user pick a square photo and resizes it. Resolves to a local uri,
 * or null if they cancelled or denied access.
 */
export async function pickProfilePhoto() {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    const err = new Error("Allow photo access in Settings to add a profile picture.");
    err.code = "PERMISSION";
    throw err;
  }
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 1,
  });
  if (res.canceled) return null;
  const resized = await ImageManipulator.manipulateAsync(
    res.assets[0].uri,
    [{ resize: { width: 512, height: 512 } }],
    { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG }
  );
  return resized.uri;
}

/**
 * Uploads a local photo to Cloudinary and saves it as the user's profile
 * picture (same storage and naming as the profile screen). Returns the URL.
 */
export async function uploadProfilePhoto(uri, userId, token) {
  const publicID = `profile_picture_${userId}`;
  await deleteProfilePicture(publicID);

  const uploadRes = await FileSystem.uploadAsync(
    "https://api.cloudinary.com/v1_1/dttomxwev/image/upload",
    uri,
    {
      uploadType: FileSystem.FileSystemUploadType.MULTIPART,
      fieldName: "file",
      mimeType: "image/jpeg",
      parameters: { upload_preset: "edevre", folder: "artists", public_id: publicID },
    }
  );
  const result = JSON.parse(uploadRes.body);
  if (!result.secure_url) throw new Error(result.error?.message || "Upload failed");

  // uploadProfilePicture returns (not throws) the axios error on failure.
  const saved = await uploadProfilePicture(
    { userId, profilePictureLink: result.secure_url },
    token
  );
  if (saved instanceof Error) throw new Error("Couldn't save your profile picture");
  return result.secure_url;
}
