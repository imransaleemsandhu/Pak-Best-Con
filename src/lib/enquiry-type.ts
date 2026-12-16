/** Admin label for an enquiry type ("PRODUCT_IDEA" → "Product idea"). Shared by server pages and client controls. */
export function enquiryTypeLabel(type: string): string {
  const s = type.toLowerCase().replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}
