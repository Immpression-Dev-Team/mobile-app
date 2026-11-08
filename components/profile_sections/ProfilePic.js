import React, { useState, useEffect } from 'react';
import { View, TouchableOpacity, Image, StyleSheet, Alert, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system/legacy';
import { useAuth } from '../../state/AuthProvider';
import { uploadProfilePicture, fetchProfilePicture, deleteProfilePicture, updateProfilePicture } from '../../API/API';

const ProfilePic = ({ source, name }) => {
  const { userData } = useAuth();
  const [image, setImage] = useState(null);

  const loadProfilePicture = async () => {
    try {
      const response = await fetchProfilePicture(userData.user.user._id);
      if (response?.profilePictureLink) {
        setImage({ uri: response.profilePictureLink });
      }
    } catch (error) {
      console.error('Error fetching profile picture:', error);
    }
  };

  useEffect(() => {
    const isOwnProfile = name === userData.user.user.name;

    if (source?.uri && !isOwnProfile) {
      setImage(source); // another user's profile
    } else if (isOwnProfile) {
      loadProfilePicture(); // your own profile
    } else {
      setImage(null); // fallback
    }
  }, [source, name]);

  const selectImage = async () => {
    const result = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!result.granted) {
      alert('Permission to access camera roll is required!');
      return;
    }

    const pickerResult = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
      base64: false,
    });

    if (!pickerResult.canceled) {
      const selectedImage = pickerResult.assets[0];
      const resizedImage = await ImageManipulator.manipulateAsync(
        selectedImage.uri,
        [{ resize: { width: 512, height: 512 } }],
        { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG }
      );
      setImage({ uri: resizedImage.uri });
      handleUpload(resizedImage.uri);
    }
  };

  const handleUpload = async (uri) => {
    const userId = userData.user.user._id;
    const publicID = `profile_picture_${userId}`;
    const params = { upload_preset: 'edevre', folder: 'artists', public_id: publicID };

    try {
      await deleteProfilePicture(publicID);

      let result;
      if (Platform.OS === 'web') {
        const data = new FormData();
        const base64String = uri.split(',')[1];
        data.append('file', base64ToBlob(base64String, 'image/jpeg'), 'profile_picture.jpg');
        Object.entries(params).forEach(([key, value]) => data.append(key, value));

        const response = await fetch('https://api.cloudinary.com/v1_1/dttomxwev/image/upload', {
          method: 'POST',
          body: data,
        });
        result = await response.json();
      } else {
        // Native: expo-file-system's uploadAsync instead of fetch+FormData —
        // RN's newer fetch implementation doesn't accept the classic
        // { uri, name, type } object shape for a FormData file field.
        const uploadRes = await FileSystem.uploadAsync(
          'https://api.cloudinary.com/v1_1/dttomxwev/image/upload',
          uri,
          {
            uploadType: FileSystem.FileSystemUploadType.MULTIPART,
            fieldName: 'file',
            mimeType: 'image/jpeg',
            parameters: params,
          }
        );
        result = JSON.parse(uploadRes.body);
      }

      if (!result.secure_url) throw new Error(result.error?.message || 'Upload failed');

      // uploadProfilePicture returns (not throws) the axios error on failure
      const saved = await uploadProfilePicture({ userId, profilePictureLink: result.secure_url }, userData.token);
      if (saved instanceof Error) throw new Error('Could not save your new profile picture');

      Alert.alert('Success', 'Profile picture updated successfully!');
    } catch (error) {
      console.error('Upload Error:', error);
      Alert.alert('Error', error.message || 'Upload failed');
      loadProfilePicture(); // revert the preview to the saved picture
    }
  };

  const base64ToBlob = (base64Data, contentType = 'image/jpeg') => {
    const byteCharacters = atob(base64Data);
    const byteArrays = [];
    for (let offset = 0; offset < byteCharacters.length; offset += 512) {
      const slice = byteCharacters.slice(offset, offset + 512);
      const byteNumbers = new Array(slice.length);
      for (let i = 0; i < slice.length; i++) {
        byteNumbers[i] = slice.charCodeAt(i);
      }
      byteArrays.push(new Uint8Array(byteNumbers));
    }
    return new Blob(byteArrays, { type: contentType });
  };

  return (
    <View>
      <TouchableOpacity onPress={selectImage}>
        <Image
          source={image ? { uri: image.uri } : require('../../assets/defaultProfile.jpeg')}
          style={styles.profilePicture}
        />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  profilePicture: {
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 3,
    borderColor: 'white',
  },
});

export default ProfilePic;
