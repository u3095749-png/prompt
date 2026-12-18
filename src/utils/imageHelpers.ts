import JSZip from "jszip";

export const ALLOWED_IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_FUNCTION_IMAGE_BYTES = 3 * 1024 * 1024; // Keep base64 JSON requests below Vercel's default 4.5 MB limit

export function validateImageFile(file: File): string | null {
  const mime = file.type.toLowerCase();
  const hasValidExt = /\.(jpe?g|png|webp)$/i.test(file.name);

  if (!ALLOWED_IMAGE_MIME_TYPES.includes(mime as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]) && !hasValidExt) {
    return "Unsupported format. Please upload a JPG, JPEG, PNG, or WEBP image.";
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `File is too large (${formatFileSize(file.size)}). Maximum allowed size is 10 MB.`;
  }

  if (file.size === 0) {
    return "The selected file appears to be empty.";
  }

  return null;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Could not read image file."));
    };
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.readAsDataURL(blob);
  });
}

function dataUrlByteLength(dataUrl: string): number {
  const base64 = dataUrl.split(",")[1] || "";
  return Math.ceil((base64.length * 3) / 4);
}

export function getDataUrlMimeType(dataUrl: string, fallback = "image/jpeg"): string {
  return /^data:(image\/[a-z0-9.+-]+);base64,/i.exec(dataUrl)?.[1]?.toLowerCase() || fallback;
}

export async function fileToDataUrl(file: Blob): Promise<string> {
  if (file.size <= MAX_FUNCTION_IMAGE_BYTES) return readBlobAsDataUrl(file);

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = objectUrl;
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("Could not decode this image for upload."));
    });

    let scale = Math.min(1, 2048 / Math.max(image.naturalWidth, image.naturalHeight));
    let quality = 0.84;
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) return readBlobAsDataUrl(file);

    for (let attempt = 0; attempt < 14; attempt += 1) {
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);

      let dataUrl = canvas.toDataURL("image/webp", quality);
      if (!dataUrl.startsWith("data:image/webp")) {
        dataUrl = canvas.toDataURL("image/jpeg", quality);
      }
      if (dataUrlByteLength(dataUrl) <= MAX_FUNCTION_IMAGE_BYTES) return dataUrl;

      if (quality > 0.6) {
        quality = Math.max(0.58, quality - 0.08);
      } else {
        scale *= 0.82;
        quality = 0.78;
      }
    }

    const finalDataUrl = canvas.toDataURL("image/jpeg", 0.5);
    if (dataUrlByteLength(finalDataUrl) > MAX_FUNCTION_IMAGE_BYTES) {
      throw new Error("Image could not be compressed enough for secure upload. Please choose a smaller image.");
    }
    return finalDataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function urlToImagePayload(
  url: string,
): Promise<{ dataUrl: string; base64: string; mimeType: string; sizeBytes: number }> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Could not load sample image.");
  }
  const blob = await response.blob();
  const fallbackMime = blob.type && blob.type.startsWith("image/") ? blob.type : "image/jpeg";
  const dataUrl = await fileToDataUrl(blob);
  const mimeType = getDataUrlMimeType(dataUrl, fallbackMime);
  const base64 = dataUrl.split(",")[1] || "";
  return {
    dataUrl,
    base64,
    mimeType,
    sizeBytes: dataUrlByteLength(dataUrl),
  };
}

export function createThumbnailDataUrl(sourceDataUrl: string, maxDim = 220): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const ratio = Math.min(maxDim / img.width, maxDim / img.height, 1);
      const w = Math.max(1, Math.round(img.width * ratio));
      const h = Math.max(1, Math.round(img.height * ratio));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(sourceDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL("image/jpeg", 0.78));
    };
    img.onerror = () => resolve(sourceDataUrl);
    img.src = sourceDataUrl;
  });
}

export function downloadTextFile(filename: string, content: string, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export async function downloadZipArchive(
  zipFilename: string,
  files: Array<{ name: string; content: string | Blob | Uint8Array }>
) {
  const ZipConstructor = (JSZip as any).default || JSZip;
  const zip = new ZipConstructor();
  for (const file of files) {
    zip.file(file.name, file.content);
  }
  const blob = await zip.generateAsync({ type: "blob" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = zipFilename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

