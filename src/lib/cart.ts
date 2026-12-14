import { shopifyRequest } from './shopify';

export async function getCart(
  cartId: string,
  buyerIp?: string
) {
  const query = `
    query ($cartId: ID!) {
      cart(id: $cartId) {
        id
        totalQuantity

        cost {
          subtotalAmount {
            amount
            currencyCode
          }
        }

        lines(first: 50) {
          nodes {
            id
            quantity

            merchandise {
              ... on ProductVariant {
                id
                title
                product {
                  title
                }
              }
            }

            cost {
              totalAmount {
                amount
                currencyCode
              }
            }
          }
        }
      }
    }
  `;

  const data = await shopifyRequest(
    query, { cartId }, buyerIp
  );

  return data.cart;
}


export async function createCart(
  merchandiseId: string,
  quantity: number,
  buyerIp?: string
) {
  const query = `
    mutation ($lines: [CartLineInput!]!) {
      cartCreate(input: { lines: $lines }) {
        cart {
          id
        }
        userErrors {
          message
        }
        warnings {
          message
        }
      }
    }
  `;

  const data = await shopifyRequest(query, {
    lines: [{ merchandiseId, quantity }]
  }, buyerIp);

  return data.cartCreate;
}


export async function addToCart(
  cartId: string,
  merchandiseId: string,
  quantity: number,
  buyerIp?: string
) {
  const query = `
    mutation ($cartId: ID!, $lines: [CartLineInput!]!) {
      cartLinesAdd(cartId: $cartId, lines: $lines) {
        cart {
          id
        }
        userErrors {
          message
        }
        warnings {
          message
        }
      }
    }
  `;

  const data = await shopifyRequest(query, {
    cartId,
    lines: [{ merchandiseId, quantity }]
  }, buyerIp);

  return data.cartLinesAdd;
}


export async function updateCart(
  cartId: string,
  lineId: string,
  quantity: number,
  buyerIp?: string
) {
  const query = `
    mutation ($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
      cartLinesUpdate(cartId: $cartId, lines: $lines) {
        cart {
          id
        }
        userErrors {
          message
        }
        warnings {
          message
        }
      }
    }
  `;

  const data = await shopifyRequest(query, {
    cartId,
    lines: [{ id: lineId, quantity }]
  }, buyerIp);

  return data.cartLinesUpdate;
}


export async function removeFromCart(
  cartId: string,
  lineId: string,
  buyerIp?: string
) {
  const query = `
    mutation ($cartId: ID!, $lineIds: [ID!]!) {
      cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
        cart {
          id
        }
        userErrors {
          message
        }
        warnings {
          message
        }
      }
    }
  `;

  const data = await shopifyRequest(query, {
    cartId,
    lineIds: [lineId]
  }, buyerIp);

  return data.cartLinesRemove;
}


export async function getCheckoutUrl(
  cartId: string,
  buyerIp?: string
) {
  const data = await shopifyRequest(`
    query ($cartId: ID!) {
      cart(id: $cartId) {
        checkoutUrl
      }
    }
  `, { cartId }, buyerIp);

  return data.cart?.checkoutUrl;
}