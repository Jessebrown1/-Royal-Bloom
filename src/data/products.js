// src/data/products.js — starting catalog. Admin edits are saved on top of this.
import let1 from "../assets/let1.jpg";
import let2 from "../assets/let2.jpg";
import let3 from "../assets/let3.jpg";
import let4 from "../assets/let4.jpg";
import let5 from "../assets/let5.jpg";
import let6 from "../assets/let6.jpg";
import let7 from "../assets/let7.jpg";
import let8 from "../assets/let8.jpg";

// Bundled photos are referenced by key so saved data survives rebuilds.
export const assets = { let1, let2, let3, let4, let5, let6, let7, let8 };

export const categories = [
  { id: "bracelets", label: "Bracelets", single: "Bracelet" },
  { id: "anklets", label: "Anklets", single: "Anklet" },
  { id: "waist-beads", label: "Waist Beads", single: "Waist Beads" },
  { id: "necklaces", label: "Necklaces", single: "Necklace" },
];

export const categoryLabel = (id) =>
  categories.find((c) => c.id === id)?.single || id;

export const resolveImage = (p) =>
  (p.imageKey && assets[p.imageKey]) || p.image || "";

const day = 86400000;
const base = Date.UTC(2026, 10, 1);

export const seedProducts = [
  {
    id: 1,
    name: "Crystal Waist Beads",
    category: "bracelets",
    price: 120,
    imageKey: "let1",
    description: "Premium handmade crystal waist beads with a subtle glow.",
  },
  {
    id: 2,
    name: "Sapphire Charm Bracelet",
    category: "bracelets",
    price: 180,
    imageKey: "let2",
    description: "Delicate bracelet with sapphire-blue accents and gold hardware.",
  },
  {
    id: 3,
    name: "Golden Anklet Strings",
    category: "anklets",
    price: 95,
    imageKey: "let3",
    description: "Minimal anklet set with layered golden tones.",
  },
  {
    id: 4,
    name: "Aurora Pendant Necklace",
    category: "necklaces",
    price: 250,
    imageKey: "let4",
    description: "Statement necklace with shimmering crystals and gold details.",
  },
  {
    id: 5,
    name: "Moonlit Waist Beads",
    category: "waist-beads",
    price: 130,
    imageKey: "let5",
    description: "Handmade waist beads inspired by moonlight reflections.",
  },
  {
    id: 6,
    name: "Elysian Gold Bracelet",
    category: "bracelets",
    price: 210,
    imageKey: "let6",
    description: "Fine gold bracelet with a soft, luxurious sheen.",
  },
  {
    id: 7,
    name: "Aurora Pendant Necklace",
    category: "necklaces",
    price: 250,
    imageKey: "let7",
    description: "Statement necklace with shimmering crystals and gold details.",
  },
  {
    id: 8,
    name: "Sapphire Charm Bracelet",
    category: "bracelets",
    price: 180,
    imageKey: "let8",
    description: "Delicate bracelet with sapphire-blue accents and gold hardware.",
  },
].map((p, i) => ({
  compareAt: null,
  stock: 10,
  badge: "",
  featured: i < 4,
  active: true,
  createdAt: base + i * day,
  ...p,
}));
