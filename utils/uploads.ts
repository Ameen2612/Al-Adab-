// Basic checks for images uploaded from the website admin screens.

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024

// Returns an error message, or null when the file is fine.
export function checkImage(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) return 'Only JPG, PNG, WebP or GIF images are allowed.'
  if (file.size > MAX_IMAGE_BYTES) return 'Image must be less than 5MB.'
  return null
}
