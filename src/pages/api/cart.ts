import type { APIRoute } from 'astro';

import {
  createCart,
  addToCart,
  getCart,
  updateCart,
  removeFromCart,
  getCheckoutUrl
} from '../../lib/cart';

export const prerender = false;

export const POST: APIRoute = async (context) => {

  const { request, session, redirect } = context;

  if (!session) {
    return new Response("Session unavailable", {
      status: 500
    });
  }

  try {
    const form = await request.formData();

    const action = String(form.get('action') || '');
    const variantId = String(form.get('variantId') || '');
    const lineId = String(form.get('lineId') || '');
    const quantity = Number(form.get('quantity') || 1);

    const buyerIp = import.meta.env.DEV
      ? undefined
      : context.clientAddress;

    let cartId = await session.get('cartId');

    if (
      ['add', 'update'].includes(action) &&
      (!Number.isInteger(quantity) ||
       quantity < 1 ||
       quantity > 999)
    ) {
      throw new Error("Invalid quantity");
    }

    let result;

    if (action === 'add') {

      if (!variantId.startsWith('gid://shopify/ProductVariant/')) {
        throw new Error("Invalid variant");
      }

      const existingCart = cartId
        ? await getCart(cartId, buyerIp)
        : null;

      result = existingCart
        ? await addToCart(
            cartId, variantId, quantity, buyerIp
          )
        : await createCart(
            variantId, quantity, buyerIp
          );

    } else if (action === 'update' && cartId && lineId) {

      result = await updateCart(
        cartId, lineId, quantity, buyerIp
      );

    } else if (action === 'remove' && cartId && lineId) {

      result = await removeFromCart(
        cartId, lineId, buyerIp
      );

    } else if (action === 'checkout' && cartId) {

      const url = await getCheckoutUrl(cartId, buyerIp);

      if (!url) {
        throw new Error("Checkout unavailable");
      }

      return redirect(url, 303);

    } else {
      throw new Error("Invalid cart action");
    }

    if (result?.userErrors?.length || !result?.cart) {
      throw new Error("Shopify rejected the cart operation");
    }

    session.set('cartId', result.cart.id);

    if (result.warnings?.length) {
      session.set(
        'cartMessage',
        'Your cart was adjusted. Please check the quantities.'
      );
    }

  } catch {
    session.set(
      'cartMessage',
      'Unable to update your cart. Please try again.'
    );
  }

  return redirect('/cart', 303);
};