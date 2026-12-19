import { getProducts } from './products';

export type CartItem = {
  productId: number;
  quantity: number;
};

export async function getCartLines(items: CartItem[]) {

  const products = await getProducts();

  return items.map(item => {

    const product = products.find(
      p => p.id === item.productId
        && p.currency === 'AUD'
    ) ?? null;

    return {
      ...item,
      product,
      available: product !== null
        && product.stock >= item.quantity,
      totalCents: product
        ? product.priceCents * item.quantity
        : 0
    };

  });

}