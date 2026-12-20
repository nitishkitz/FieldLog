import { Platform } from "react-native";
import * as Picker from "expo-image-picker";
import { File, Paths } from "expo-file-system";

export async function choosePhoto(camera) {
  if (
    camera &&
    Platform.OS !== "web" &&
    !(await Picker.requestCameraPermissionsAsync()).granted
  )
    throw Error("Allow camera access or choose an existing photo.");
  const pick = camera
    ? Picker.launchCameraAsync
    : Picker.launchImageLibraryAsync;
  const result = await pick({ mediaTypes: ["images"], quality: 0.72 });
  if (result.canceled) return null;
  const uri = result.assets[0].uri;
  if (Platform.OS !== "web") return uri;
  // Limit the browser demo's storage use. Native photos live outside the queue.
  const image = new window.Image();
  image.src = uri;
  await image.decode();
  const scale = Math.min(1, 960 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = image.width * scale;
  canvas.height = image.height * scale;
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.7);
}

export async function persistVisit(queue, fields, uri) {
  let file;
  try {
    if (uri && Platform.OS !== "web") {
      const source = new File(uri);
      file = new File(Paths.document, "shop-" + Date.now() + source.extension);
      source.copy(file);
    }
    await queue.add({ ...fields, photo: file?.uri || uri });
  } catch (error) {
    if (file?.exists) file.delete();
    throw error;
  }
}
