import { File, Paths } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import { MANDIR } from "@/config";

/**
 * Lets the devotee choose a photo and copies it into the app's own storage,
 * so the frame keeps working after the picker's temporary file is cleared.
 * Returns null if they cancel. The photo never leaves the device.
 */
export async function pickPhoto(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: [...MANDIR.photoAspect],
    quality: MANDIR.photoQuality,
  });
  const asset = result.canceled ? null : result.assets[0];
  if (!asset) return null;
  const extension = asset.uri.split(".").pop()?.split("?")[0] || "jpg";
  const destination = new File(Paths.document, `${MANDIR.photoFilePrefix}${Date.now()}.${extension}`);
  new File(asset.uri).copy(destination);
  return destination.uri;
}

/** Best-effort clean-up of a stored photo that is no longer on any shelf. */
export function deletePhoto(uri?: string) {
  if (!uri) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // a leftover file is harmless
  }
}
