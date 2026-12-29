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
    views: [
      { label: "FRONT", src: "/merch/traumatized-vinyl/front.jpg" },
      { label: "RIGHT", src: "/merch/traumatized-vinyl/right.jpg" },
      { label: "BACK", src: "/merch/traumatized-vinyl/back.jpg" },
      { label: "LEFT", src: "/merch/traumatized-vinyl/left.jpg" },
    ],
    cta: "COMING SOON",
    images: [
      "/merch/traumatized-vinyl/front.jpg",
      "/merch/traumatized-vinyl/right.jpg",
      "/merch/traumatized-vinyl/back.jpg",
      "/merch/traumatized-vinyl/left.jpg",
    ],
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
    views: [
      { label: "FRONT", src: "/merch/vogue-cap/front.jpg" },
      { label: "RIGHT", src: "/merch/vogue-cap/right.jpg" },
      { label: "BACK", src: "/merch/vogue-cap/back.jpg" },
      { label: "LEFT", src: "/merch/vogue-cap/left.jpg" },
    ],
    cta: "COMING SOON",
    images: [
      "/merch/vogue-cap/front.jpg",
      "/merch/vogue-cap/right.jpg",
      "/merch/vogue-cap/back.jpg",
      "/merch/vogue-cap/left.jpg",
    ],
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
    views: [
      { label: "FRONT", src: "/merch/vogue-hoodie/front.jpg" },
      { label: "RIGHT", src: "/merch/vogue-hoodie/right.jpg" },
      { label: "BACK", src: "/merch/vogue-hoodie/back.jpg" },
      { label: "LEFT", src: "/merch/vogue-hoodie/left.jpg" },
    ],
    cta: "COMING SOON",
    images: [
      "/merch/vogue-hoodie/front.jpg",
      "/merch/vogue-hoodie/right.jpg",
      "/merch/vogue-hoodie/back.jpg",
      "/merch/vogue-hoodie/left.jpg",
    ],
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
    views: [
      { label: "FRONT", src: "/merch/modern/front.jpg" },
      { label: "RIGHT", src: "/merch/modern/right.jpg" },
      { label: "BACK", src: "/merch/modern/back.jpg" },
      { label: "LEFT", src: "/merch/modern/left.jpg" },
    ],
    cta: "COMING SOON",
    images: [
      "/merch/modern/front.jpg",
      "/merch/modern/right.jpg",
      "/merch/modern/back.jpg",
      "/merch/modern/left.jpg",
    ],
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
    views: [
      { label: "FRONT", src: "/merch/bg/front.jpg" },
      { label: "RIGHT", src: "/merch/bg/right.jpg" },
      { label: "BACK", src: "/merch/bg/back.jpg" },
      { label: "LEFT", src: "/merch/bg/left.jpg" },
    ],
    cta: "COMING SOON",
    images: [
      "/merch/bg/front.jpg",
      "/merch/bg/right.jpg",
      "/merch/bg/back.jpg",
      "/merch/bg/left.jpg",
    ],
    description: "Details to be announced.",
    purchase: { status: "coming-soon", label: "COMING SOON" },
  },
];

export function findMerchProduct(slug) {
  if (!slug) return null;
  const normalized = decodeURIComponent(slug).toLowerCase();
  return MERCH_PRODUCTS.find((product) => product.slug.toLowerCase() === normalized) || null;
}