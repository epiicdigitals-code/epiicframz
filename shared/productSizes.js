export const productSizes = [
  { id: '6x12', label: '6" × 12"', widthInches: 6, heightInches: 12, priceInPaise: 49900 },
  { id: '12x18', label: '12" × 18"', widthInches: 12, heightInches: 18, priceInPaise: 99900 },
];

export function getProductSize(sizeId) {
  return productSizes.find((size) => size.id === sizeId) || null;
}
