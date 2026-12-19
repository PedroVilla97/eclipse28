import type { APIRoute } from 'astro';

import { getProducts } from '../../lib/products';
import type { CartItem } from '../../lib/local-cart';

export const prerender = false;

export const POST: APIRoute = async ({
  request,
  session,
  redirect
}) => {

  if (!session) {
    return new Response('Session unavailable', {
      status: 500
    });
  }

  try {

    const form = await request.formData();

    const action = String(form.get('action') ?? '');

    const productId = Number(form.get('productId'));

    const quantity = Number(form.get('quantity') ?? 1);

    let cart: CartItem[] =
      await session.get('localCart') ?? [];

    if (!Number.isInteger(productId) || productId < 1) {
      return new Response('Invalid product', {
        status: 400
      });
    }

    if (action === 'remove') {

      cart = cart.filter(
        item => item.productId !== productId
      );

    } else if (action === 'add' || action === 'update') {

      if (
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 999
      ) {
        return new Response('Invalid quantity', {
          status: 400
        });
      }

      const products = await getProducts();

      const product = products.find(
        p => p.id === productId
          && p.currency === 'AUD'
      );

      if (!product) {

        session.set(
          'localCartMessage',
          'Product unavailable.'
        );

        return redirect('/cart-local', 303);
      }

      const existing = cart.find(
        item => item.productId === productId
      );

      const newQuantity = action === 'add'
        ? (existing?.quantity ?? 0) + quantity
        : quantity;

      if (
        newQuantity > product.stock ||
        newQuantity > 999
      ) {

        session.set(
          'localCartMessage',
          'Requested quantity is not available.'
        );

        return redirect('/cart-local', 303);
      }

      cart = cart.filter(
        item => item.productId !== productId
      );

      cart.push({
        productId,
        quantity: newQuantity
      });

    } else {

      return new Response('Invalid action', {
        status: 400
      });

    }

    session.set('localCart', cart);

    console.log('[LOCAL CART]', cart);

  } catch (error) {

    console.error('[CART ERROR]', error);

    session.set(
      'localCartMessage',
      'Unable to update your cart.'
    );

  }

  return redirect('/cart-local', 303);

};