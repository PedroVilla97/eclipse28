const domain = import.meta.env.PUBLIC_SHOPIFY_STORE_DOMAIN;
const token = import.meta.env.PUBLIC_SHOPIFY_STOREFRONT_ACCESS_TOKEN;
const version = import.meta.env.PUBLIC_SHOPIFY_API_VERSION;

export async function shopifyRequest(
  query: string,
  variables = {}
) {

  const response = await fetch(
    `https://${domain}/api/${version}/graphql.json`,
    {
      method: 'POST',

      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Storefront-Access-Token': token
      },

      body: JSON.stringify({
        query,
        variables
      })
    }
  );

  if (!response.ok) {
    throw new Error(`Shopify HTTP error: ${response.status}`);
  }

  const result = await response.json();

  if (result.errors) {
    throw new Error(JSON.stringify(result.errors));
  }

  return result.data;
}


export async function getProducts() {

  const query = `
    query {
      products(first: 20) {
        nodes {
          id
          title
          handle
          description
          availableForSale

          featuredImage {
            url
            altText
          }

          priceRange {
            minVariantPrice {
              amount
              currencyCode
            }
          }

          variants(first: 10) {
            nodes {
              id
              title
              availableForSale
              price {
                amount
                currencyCode
              }
            }
          }
        }
      }
    }
  `;

  const data = await shopifyRequest(query);

  return data.products.nodes;
}