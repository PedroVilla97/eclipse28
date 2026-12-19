import type { APIRoute } from 'astro';

import {
  createOrder,
  getOrder,
  confirmMockPayment,
  cancelOrder
} from '../../lib/orders';

import type { CartItem } from '../../lib/local-cart';

export const prerender = false;

export const POST: APIRoute = async ({
  request,
  session,
  redirect
}) => {

  // Esta API es exclusivamente para desarrollo local.
  if (
    !import.meta.env.DEV ||
    import.meta.env.ENABLE_MOCK_CHECKOUT !== 'true'
  ) {
    return new Response('Not found', {
      status: 404
    });
  }

  if (!session) {
    return new Response('Session unavailable', {
      status: 500
    });
  }

  try {

    const form = await request.formData();

    const action = String(form.get('action') ?? '');

    const currentOrderId: string | undefined =
      await session.get('localOrderId');

    if (action === 'create') {

      const checkoutId = String(
        form.get('checkoutId') ?? ''
      );

      // Si ya procesamos esta petición, mostramos
      // el mismo pedido.
      if (
        currentOrderId &&
        checkoutId === currentOrderId
      ) {
        return redirect('/order-local', 303);
      }

      const expectedId =
        await session.get('localCheckoutId');

      if (!expectedId || checkoutId !== expectedId) {
        return new Response('Invalid checkout', {
          status: 400
        });
      }

      // No creamos otro pedido si tenemos uno pendiente.
      if (currentOrderId) {

        const currentOrder =
          await getOrder(currentOrderId);

        if (
          currentOrder?.status === 'pending_payment'
        ) {
          return redirect('/order-local', 303);
        }

      }

      const items: CartItem[] =
        await session.get('localCart') ?? [];

      const orderId =
        await createOrder(checkoutId, items);

      session.set('localOrderId', orderId);

      session.delete('localCart');

      session.delete('localCheckoutId');

    } else if (action === 'pay' && currentOrderId) {

      await confirmMockPayment(currentOrderId);

    } else if (action === 'cancel' && currentOrderId) {

      await cancelOrder(currentOrderId);

    } else {

      return new Response('Invalid action', {
        status: 400
      });

    }

    return redirect('/order-local', 303);

  } catch (error) {

    console.error('[ORDER ERROR]', error);

    session.set(
      'localCartMessage',
      'Unable to process the order. Please try again.'
    );

    return redirect('/cart-local', 303);

  }

};