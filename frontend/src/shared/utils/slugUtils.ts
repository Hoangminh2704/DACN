/**
 * Slug Utility Functions
 * Convert product names to URL-friendly slugs for SEO
 */

/**
 * Convert Vietnamese text to slug (URL-friendly format)
 * Example: "Áo Thun Cotton Nam" → "ao-thun-cotton-nam"
 */
export const createSlug = (text: string): string => {
  // Remove accents from Vietnamese characters
  const from =
    "àáãảạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệđùúủũụưừứửữựòóỏõọôồốổỗộơờớởỡợìíỉĩịäëïîöüûñçýỳỹỵỷ";
  const to =
    "aaaaaaaaaaaaaaaaaeeeeeeeeeeeduuuuuuuuuuuoooooooooooooooooiiiiiaeiiouuncyyyyy";

  let slug = text.toLowerCase();

  // Replace Vietnamese characters
  for (let i = 0; i < from.length; i++) {
    slug = slug.replace(new RegExp(from[i], "gi"), to[i]);
  }

  slug = slug
    .toLowerCase() // Convert to lowercase
    .trim() // Remove leading/trailing spaces
    .replace(/[^a-z0-9\s-]/g, "") // Remove special characters except spaces and hyphens
    .replace(/\s+/g, "-") // Replace spaces with hyphens
    .replace(/-+/g, "-") // Replace multiple hyphens with single hyphen
    .replace(/^-+|-+$/g, ""); // Remove leading/trailing hyphens

  return slug;
};

/**
 * Create unique slug with product ID to avoid duplicates
 * Example: "Áo Thun Cotton Nam" (ID: 267) → "ao-thun-cotton-nam-267"
 */
export const createUniqueSlug = (
  productName: string,
  productId: number
): string => {
  const slug = createSlug(productName);
  return `${slug}-${productId}`;
};

/**
 * Extract product ID from slug
 * Example: "ao-thun-cotton-nam-267" → 267
 */
export const extractIdFromSlug = (slug: string): number | null => {
  const matches = slug.match(/-(\d+)$/);
  return matches ? parseInt(matches[1], 10) : null;
};

/**
 * Extract product name slug from full slug (without ID)
 * Example: "ao-thun-cotton-nam-267" → "ao-thun-cotton-nam"
 */
export const extractNameFromSlug = (slug: string): string => {
  return slug.replace(/-\d+$/, "");
};
