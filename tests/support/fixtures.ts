import { Category } from "@/interfaces/category";
import { Faq } from "@/interfaces/faq";

// Made-up products, so that editing the real menu or its prices never breaks these tests.
// They cover each way a product can be priced and both kinds of category banner.
export const testCategories: Array<Category> = [
  {
    name: "Special Releases",
    items: [
      {
        name: "Test Special Cake",
        prices: [["", 70]],
        image: "/fixture-special.jpg",
        image2: "/fixture-special-2.jpg",
        description: "A limited release.",
      },
    ],
  },
  {
    name: "Cakes",
    items: [
      {
        name: "Test Layer Cake",
        prices: [["2 layers", 60], ["3 layers", 75]],
        image: "/fixture-layer.jpg",
        image2: "/fixture-layer-2.jpg",
        description: "8\" 2 or 3 layer cake.\r\nTopped with ganache.",
      },
      {
        name: "Test Plain Cake",
        prices: [["", 45], ["Dark Ganache", 50], ["Milk Ganache", 50]],
        image: "/fixture-plain.jpg",
        image2: "/fixture-plain-2.jpg",
        description: "Plain, or with a choice of ganache.",
      },
    ],
  },
  {
    name: "Biscuits",
    items: [
      {
        name: "Test Biscuits",
        prices: [["15pk", 30]],
        image: "/fixture-biscuits.jpg",
        image2: "/fixture-biscuits-2.jpg",
        description: "Fifteen biscuits.",
      },
    ],
  },
];

export const testFaqs: Array<Faq> = [
  { question: "Can you deliver?", answer: "Yes, inside the city boundary." },
  { question: "Can I mix biscuits?", answer: "Yes!\r\nPut your request in the message box." },
];
