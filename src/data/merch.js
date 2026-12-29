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
    id: "traumatized-vinyl",
    slug: "traumatized-vinyl",
    title: "TRAUMATIZED VINYL",
    category: "RECORDS",
    images: ["/merch/traumatized-vinyl.jpeg"],
    description: "Details to be announced.",
    sizes: [],
    purchase: { status: "coming-soon", label: "COMING SOON" },
  },
  {
    id: "vogue-cap",
    slug: "vogue-cap",
    title: "VOGUE CAP",
    category: "APPAREL",
    images: ["/merch/vogue-cap.jpeg"],
    description: "Details to be announced.",
    sizes: [],
    purchase: { status: "coming-soon", label: "COMING SOON" },
  },
  {
    id: "vogue-hoodie",
    slug: "vogue-hoodie",
    title: "VOGUE HOODIE",
    category: "APPAREL",
    images: ["/merch/vogue-hoodie.jpg"],
    description: "Details to be announced.",
    sizes: [],
    purchase: { status: "coming-soon", label: "COMING SOON" },
  },
  {
    id: "modern",
    slug: "modern",
    title: "MODERN",
    category: "APPAREL",
    images: ["/merch/modern.jpeg"],
    description: "Details to be announced.",
    sizes: [],
    purchase: { status: "coming-soon", label: "COMING SOON" },
  },
  {
    id: "bg",
    slug: "bg",
    title: "BG",
    category: "APPAREL",
    images: ["/merch/bg.png"],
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
