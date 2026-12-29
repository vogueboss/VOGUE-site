// MERCH product data. Prices, availability, sizes and purchase links are
// intentionally absent until real data exists; the page renders COMING SOON
// for anything that is not confirmed here.
export const MERCH_CATEGORIES = [
  "APPAREL",
  "RECORDS",
  "LIMITED OBJECTS",
];

export const MERCH_PRODUCTS = [
  {
    id: "vogue-hoodie",
    slug: "vogue-hoodie",
    title: "VOGUE HOODIE",
    category: "APPAREL",
    images: ["/covers/mobile_4_5.webp"],
    description: "Details to be announced.",
    sizes: [],
    purchase: { status: "coming-soon", label: "COMING SOON" },
  },
  {
    id: "vogue-t-shirt",
    slug: "vogue-t-shirt",
    title: "VOGUE T-SHIRT",
    category: "APPAREL",
    images: ["/covers/mobile_9_16.webp"],
    description: "Details to be announced.",
    sizes: [],
    purchase: { status: "coming-soon", label: "COMING SOON" },
  },
  {
    id: "traumatized-vinyl",
    slug: "traumatized-vinyl",
    title: "TRAUMATIZED VINYL",
    category: "RECORDS",
    images: ["/music/2026/albums/TRAUMATIZED/traumatized.jpeg"],
    description: "Details to be announced.",
    sizes: [],
    purchase: { status: "coming-soon", label: "COMING SOON" },
  },
  {
    id: "vogue-cap",
    slug: "vogue-cap",
    title: "VOGUE CAP",
    category: "APPAREL",
    images: ["/covers/av3_mobile.jpg"],
    description: "Details to be announced.",
    sizes: [],
    purchase: { status: "coming-soon", label: "COMING SOON" },
  },
];

export function findMerchProduct(slug) {
  if (!slug) return null;
  const normalized = decodeURIComponent(slug).toLowerCase();
  return MERCH_PRODUCTS.find((product) => product.slug.toLowerCase() === normalized) || null;
}
