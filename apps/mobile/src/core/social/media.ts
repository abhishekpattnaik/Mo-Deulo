import * as ImagePicker from "expo-image-picker";
import { SOCIAL } from "@/config";
import type { PickedImage } from "./state";

const toPicked = (assets: ImagePicker.ImagePickerAsset[]): PickedImage[] =>
  assets.flatMap((a) => (a.base64 ? [{ content_type: "image/jpeg", data_base64: a.base64, uri: a.uri }] : []));

/** Lets the devotee choose one photo from their library, cropped square for an avatar. Null if they cancel or refuse access. */
export async function pickImage(square = false): Promise<PickedImage | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"], base64: true, quality: SOCIAL.imageQuality, allowsEditing: square, ...(square ? { aspect: [1, 1] as [number, number] } : {}),
  });
  return result.canceled ? null : toPicked(result.assets)[0] ?? null;
}

/** Lets the devotee choose up to `limit` photos from their library, in the order they tap them. */
export async function pickImages(limit: number): Promise<PickedImage[]> {
  if (limit <= 0) return [];
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"], base64: true, quality: SOCIAL.imageQuality, allowsMultipleSelection: true, selectionLimit: limit, orderedSelection: true,
  });
  return result.canceled ? [] : toPicked(result.assets).slice(0, limit);
}

/** Takes one photo with the camera. Null if they cancel, refuse access, or the device has no camera. */
export async function takePhoto(): Promise<PickedImage | null> {
  try {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return null;
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], base64: true, quality: SOCIAL.imageQuality });
    return result.canceled ? null : toPicked(result.assets)[0] ?? null;
  } catch {
    return null;
  }
}
