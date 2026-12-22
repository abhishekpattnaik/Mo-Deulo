"use client";

import { API } from "@/config";

/**
 * Shrinks a photo in the browser and returns it as base64 JPEG. Phone photos
 * are several megabytes; nobody needs more than a clear view on a phone screen.
 */
export async function toJpegBase64(file: File): Promise<string> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, API.proofMaxEdge / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", API.proofQuality).split(",")[1] ?? "";
}
