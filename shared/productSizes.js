export const productSizes = [
  { id: '6x12', label: '6" × 12"', widthInches: 6, heightInches: 12, priceInPaise: 34900 },
];

export function getProductSize(sizeId) {
  return productSizes.find((size) => size.id === sizeId) || null;
}
