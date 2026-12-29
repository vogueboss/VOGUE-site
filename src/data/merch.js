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
    number: "—",
    category: "RECORDS",
    season: "—",
    specs: [],
    sizes: [],
    views: [{ label: "FRONT", src: "/merch/traumatized-vinyl.jpeg" }],
    cta: "COMING SOON",
    images: ["/merch/traumatized-vinyl.jpeg"],
    description: "Details to be announced.",
    purchase: { status: "coming-soon", label: "COMING SOON" },
  },
  {
    id: "vogue-cap",
    slug: "vogue-cap",
    title: "VOGUE CAP",
    number: "—",
    category: "APPAREL",
    season: "—",
    specs: [],
    sizes: [],
    views: [{ label: "FRONT", src: "/merch/vogue-cap.jpeg" }],
    cta: "COMING SOON",
    images: ["/merch/vogue-cap.jpeg"],
    description: "Details to be announced.",
    purchase: { status: "coming-soon", label: "COMING SOON" },
  },
  {
    id: "vogue-hoodie",
    slug: "vogue-hoodie",
    title: "VOGUE HOODIE",
    number: "003",
    category: "APPAREL",
    season: "FW—26",
    specs: [
      { label: "Material", value: "100% cotton · 480 gsm" },
      { label: "Fit", value: "Oversized" },
      { label: "Colour", value: "Black / crimson" },
      { label: "Detail", value: "Embroidered cross, chest + back" },
      { label: "Edition", value: "— / 300" },
    ],
    sizes: [
      { label: "S", state: "available" },
      { label: "M", state: "selected" },
      { label: "L", state: "available" },
      { label: "XL", state: "out" },
    ],
    views: [{ label: "FRONT", src: "/merch/vogue-hoodie.jpg" }],
    cta: "COMING SOON",
    images: ["/merch/vogue-hoodie.jpg"],
    description: "Details to be announced.",
    purchase: { status: "coming-soon", label: "COMING SOON" },
  },
  {
    id: "modern",
    slug: "modern",
    title: "MODERN",
    number: "—",
    category: "APPAREL",
    season: "—",
    specs: [],
    sizes: [],
    views: [{ label: "FRONT", src: "/merch/modern.jpeg" }],
    cta: "COMING SOON",
    images: ["/merch/modern.jpeg"],
    description: "Details to be announced.",
    purchase: { status: "coming-soon", label: "COMING SOON" },
  },
  {
    id: "bg",
    slug: "bg",
    title: "BG",
    number: "—",
    category: "APPAREL",
    season: "—",
    specs: [],
    sizes: [],
    views: [{ label: "FRONT", src: "/merch/bg.png" }],
    cta: "COMING SOON",
    images: ["/merch/bg.png"],
    description: "Details to be announced.",
    purchase: { status: "coming-soon", label: "COMING SOON" },
  },
];

export function findMerchProduct(slug) {
  if (!slug) return null;
  const normalized = decodeURIComponent(slug).toLowerCase();
  return MERCH_PRODUCTS.find((product) => product.slug.toLowerCase() === normalized) || null;
}