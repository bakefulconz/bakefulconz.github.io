import { Category } from "@/interfaces/category";

export async function getProducts() {
  const response = await fetch("/products.json");
  if (!response.ok) {
    throw new Error(`Failed to load products (${response.status}).`);
  }
  return await response.json() as Array<Category>;
}