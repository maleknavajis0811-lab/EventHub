
const PREFIX = "eventhub_event_image_";

// Convert and compress uploaded image
export function compressImage(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) {
      reject(new Error("Please select a valid image"));
      return;
    }

    const reader = new FileReader();

    reader.onload = (event) => {
      const img = new Image();

      img.onload = () => {
        const canvas = document.createElement("canvas");

        const maxWidth = 1000;
        const scale = Math.min(1, maxWidth / img.width);

        canvas.width = img.width * scale;
        canvas.height = img.height * scale;

        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        resolve(canvas.toDataURL("image/jpeg", 0.75));
      };

      img.onerror = () => reject(new Error("Image loading failed"));
      img.src = event.target.result;
    };

    reader.onerror = () => reject(new Error("File reading failed"));
    reader.readAsDataURL(file);
  });
}

// Save image
export function saveEventImage(id, image) {
  if (!id || !image) return;

  try {
    localStorage.setItem(PREFIX + id, image);
  } catch (error) {
    throw new Error("Storage full. Please use a smaller image.");
  }
}

// Get image
export function getEventImage(id) {
  if (!id) return null;

  return localStorage.getItem(PREFIX + id);
}

// Remove image
export function removeEventImage(id) {
  if (!id) return;

  localStorage.removeItem(PREFIX + id);
}
