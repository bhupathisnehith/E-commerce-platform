import { pool } from "./pool.js";

const PRODUCTS = [
  {
    title: "Vintage Denim Trucker Jacket",
    brand: "Levi's",
    category: "Jackets",
    description:
      "Classic 90s trucker jacket in faded indigo wash. Soft, broken-in denim with subtle whiskering at the seams.",
    condition_grade: "Very Good",
    condition_score: 78,
    size: "M",
    color: "Indigo",
    price_cents: 4800,
    original_price_cents: 9800,
    image_url: "/products/denim-jacket.jpg",
    tags: ["denim", "jacket", "vintage", "casual"],
  },
  {
    title: "Wool Blend Overcoat",
    brand: "Aritzia",
    category: "Coats",
    description:
      "Long camel wool-blend coat with structured shoulders and double-breasted closure. Warm and elegant for cold weather.",
    condition_grade: "Excellent",
    condition_score: 90,
    size: "S",
    color: "Camel",
    price_cents: 8900,
    original_price_cents: 22000,
    image_url: "/products/wool-coat.jpg",
    tags: ["coat", "wool", "winter", "outerwear"],
  },
  {
    title: "Chunky Cable Knit Sweater",
    brand: "J.Crew",
    category: "Knitwear",
    description:
      "Oversized cream cable-knit sweater, perfect for layering. Minor pilling but otherwise great condition.",
    condition_grade: "Good",
    condition_score: 70,
    size: "L",
    color: "Cream",
    price_cents: 3200,
    original_price_cents: 7900,
    image_url: "/products/knit-sweater.jpg",
    tags: ["sweater", "knitwear", "cozy", "winter"],
  },
  {
    title: "Plaid Flannel Button-Up",
    brand: "Uniqlo",
    category: "Shirts",
    description:
      "Soft brushed flannel in red and black plaid. Great as a layering piece or worn open over a tee.",
    condition_grade: "Like New",
    condition_score: 95,
    size: "M",
    color: "Red Plaid",
    price_cents: 2400,
    original_price_cents: 4900,
    image_url: "/products/flannel-shirt.jpg",
    tags: ["flannel", "shirt", "casual", "plaid"],
  },
  {
    title: "Floral Midi Wrap Dress",
    brand: "& Other Stories",
    category: "Dresses",
    description:
      "Flowy midi dress with a vibrant floral print and tie waist. Lightweight fabric, great for spring and summer.",
    condition_grade: "Excellent",
    condition_score: 88,
    size: "S",
    color: "Floral",
    price_cents: 4200,
    original_price_cents: 9500,
    image_url: "/products/floral-dress.jpg",
    tags: ["dress", "floral", "summer", "midi"],
  },
  {
    title: "High-Rise Straight Leg Jeans",
    brand: "Madewell",
    category: "Denim",
    description:
      "Medium wash high-rise jeans with a relaxed straight leg. Minimal wear, true to size.",
    condition_grade: "Very Good",
    condition_score: 82,
    size: "28",
    color: "Medium Wash",
    price_cents: 3800,
    original_price_cents: 12800,
    image_url: "/products/jeans.jpg",
    tags: ["jeans", "denim", "high-rise"],
  },
  {
    title: "Leather Chelsea Boots",
    brand: "Dr. Martens",
    category: "Shoes",
    description:
      "Black leather Chelsea boots with elastic side panels. Some scuffing on the toe but structurally sound.",
    condition_grade: "Good",
    condition_score: 68,
    size: "9",
    color: "Black",
    price_cents: 6500,
    original_price_cents: 17000,
    image_url: "/products/boots.jpg",
    tags: ["boots", "leather", "shoes", "chelsea"],
  },
  {
    title: "Canvas Tote Crossbody Bag",
    brand: "Baggu",
    category: "Bags",
    description:
      "Durable canvas crossbody with leather strap. Roomy main compartment, perfect for everyday use.",
    condition_grade: "Like New",
    condition_score: 96,
    size: "One Size",
    color: "Olive",
    price_cents: 2200,
    original_price_cents: 4800,
    image_url: "/products/leather-bag.jpg",
    tags: ["bag", "tote", "crossbody", "canvas"],
  },
  {
    title: "Graphic Print Cotton Tee",
    brand: "Urban Outfitters",
    category: "Shirts",
    description:
      "Soft cotton tee with a retro graphic print. Slightly faded for a vintage look.",
    condition_grade: "Good",
    condition_score: 72,
    size: "M",
    color: "White",
    price_cents: 1400,
    original_price_cents: 3500,
    image_url: "/products/graphic-tee.jpg",
    tags: ["tee", "graphic", "casual", "cotton"],
  },
  {
    title: "Linen Blend Blazer",
    brand: "Zara",
    category: "Jackets",
    description:
      "Lightweight tailored blazer in a linen blend, perfect for summer office wear or smart-casual outfits.",
    condition_grade: "Excellent",
    condition_score: 91,
    size: "M",
    color: "Beige",
    price_cents: 4500,
    original_price_cents: 9900,
    image_url: "/products/linen-blazer.jpg",
    tags: ["blazer", "linen", "tailored", "summer"],
  },
  {
    title: "Classic White Leather Sneakers",
    brand: "Common Projects",
    category: "Shoes",
    description:
      "Minimalist white leather sneakers with subtle creasing. Cleaned and ready to wear.",
    condition_grade: "Very Good",
    condition_score: 80,
    size: "10",
    color: "White",
    price_cents: 7200,
    original_price_cents: 41000,
    image_url: "/products/sneakers.jpg",
    tags: ["sneakers", "leather", "minimalist", "shoes"],
  },
  {
    title: "Belted Trench Coat",
    brand: "COS",
    category: "Coats",
    description:
      "Timeless beige trench coat with a tie belt and storm flap. Lightly worn, dry-cleaned.",
    condition_grade: "Excellent",
    condition_score: 89,
    size: "M",
    color: "Beige",
    price_cents: 7800,
    original_price_cents: 19000,
    image_url: "/products/trench-coat.jpg",
    tags: ["trench", "coat", "classic", "outerwear"],
  },
];

async function seed() {
  console.log("Seeding products...");

  const { rows } = await pool.query("SELECT COUNT(*) FROM products");
  if (Number(rows[0].count) > 0) {
    console.log(`Database already has ${rows[0].count} products — skipping seed.`);
    console.log("(Delete rows from the products table first if you want to re-seed.)");
    await pool.end();
    return;
  }

  for (const p of PRODUCTS) {
    await pool.query(
      `INSERT INTO products (
         seller_name, title, brand, category, description, condition_grade,
         condition_score, size, color, price_cents, original_price_cents,
         image_url, tags, ai_generated, status
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,false,'active')`,
      [
        "Loop Curated",
        p.title,
        p.brand,
        p.category,
        p.description,
        p.condition_grade,
        p.condition_score,
        p.size,
        p.color,
        p.price_cents,
        p.original_price_cents,
        p.image_url,
        p.tags,
      ],
    );
  }

  console.log(`Seeded ${PRODUCTS.length} products ✓`);
  await pool.end();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
