export const PHOTO_CATEGORIES = [
  { value: "BEDROOM", label: "Bedroom" },
  { value: "BATHROOM", label: "Bathroom" },
  { value: "KITCHEN", label: "Kitchen or dining" },
  { value: "ENTRANCE", label: "Entrance from the street" },
  { value: "COMMON", label: "Common area" },
  { value: "OTHER", label: "Other" },
] as const;

export type PhotoCategoryValue = (typeof PHOTO_CATEGORIES)[number]["value"];

export const SHARING_PHOTO_LABEL: Record<string, string> = {
  SINGLE: "Single room",
  DOUBLE: "Double sharing",
  TRIPLE: "Triple sharing",
  FOUR: "Four sharing",
};

export type PhotoMeta = {
  url: string;
  category: PhotoCategoryValue;
  sharingType?: "SINGLE" | "DOUBLE" | "TRIPLE" | "FOUR" | null;
};

export function photoCategoryLabel(category: string | null | undefined, sharingType?: string | null) {
  if (category === "BEDROOM" && sharingType && SHARING_PHOTO_LABEL[sharingType]) {
    return SHARING_PHOTO_LABEL[sharingType];
  }
  return PHOTO_CATEGORIES.find((item) => item.value === category)?.label ?? "Other";
}

export function formatPhotoDate(date: Date | string | null | undefined) {
  if (!date) return "Upload date unavailable";
  return `Uploaded ${new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  })}`;
}
