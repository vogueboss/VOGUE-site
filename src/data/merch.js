// MERCH product data. Prices, availability, sizes and purchase links are
// intentionally absent until real data exists; the page renders COMING SOON
// for anything that is not confirmed here.
export const MERCH_CATEGORIES = [
  "APPAREL",
  "RECORDS",
  "LIMITED OBJECTS",
];

// Fixed shipping cost for every order, in roubles. This is the single source
// for delivery totals and shipping labels across the site.
export const SHIPPING_COST = 1000;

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
    cover: "/merch/traumatized-vinyl/traumatized-vinyl.jpeg",
    views: {
      front: "/merch/traumatized-vinyl/front.jpg",
      left: "/merch/traumatized-vinyl/left.jpg",
      back: "/merch/traumatized-vinyl/back.jpg",
      right: "/merch/traumatized-vinyl/right.jpg",
    },
    images: ["/merch/traumatized-vinyl/traumatized-vinyl.jpeg"],
    price: 5000,
    cta: "ADD TO BAG",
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
    cover: "/merch/vogue-cap/vogue-cap.jpeg",
    views: {
      front: "/merch/vogue-cap/front.jpg",
      left: "/merch/vogue-cap/left.jpg",
      back: "/merch/vogue-cap/back.jpg",
      right: "/merch/vogue-cap/right.jpg",
    },
    images: ["/merch/vogue-cap/vogue-cap.jpeg"],
    price: 5000,
    cta: "ADD TO BAG",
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
      { label: "XL", state: "available" },
    ],
    cover: "/merch/vogue-hoodie/vogue-hoodie.jpg",
    views: {
      front: "/merch/vogue-hoodie/front.jpg",
      left: "/merch/vogue-hoodie/left.jpg",
      back: "/merch/vogue-hoodie/back.jpg",
      right: "/merch/vogue-hoodie/right.jpg",
    },
    images: ["/merch/vogue-hoodie/vogue-hoodie.jpg"],
    price: 5000,
    cta: "ADD TO BAG",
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
    cover: "/merch/modern/modern.jpeg",
    views: {
      front: "/merch/modern/front.jpg",
      left: "/merch/modern/left.jpg",
      back: "/merch/modern/back.jpg",
      right: "/merch/modern/right.jpg",
    },
    images: ["/merch/modern/modern.jpeg"],
    price: 5000,
    cta: "ADD TO BAG",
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
    cover: "/merch/bg/bg.png",
    views: {
      front: "/merch/bg/front.jpg",
      left: "/merch/bg/left.jpg",
      back: "/merch/bg/back.jpg",
      right: "/merch/bg/right.jpg",
    },
    images: ["/merch/bg/bg.png"],
    price: 5000,
    cta: "ADD TO BAG",
    description: "Details to be announced.",
    purchase: { status: "coming-soon", label: "COMING SOON" },
  },
];

export function findMerchProduct(slug) {
  if (!slug) return null;
  const normalized = decodeURIComponent(slug).toLowerCase();
  return MERCH_PRODUCTS.find((product) => product.slug.toLowerCase() === normalized) || null;
}