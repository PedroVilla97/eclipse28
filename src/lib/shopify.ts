const domain = import.meta.env.PUBLIC_SHOPIFY_STORE_DOMAIN;
const token = import.meta.env.PUBLIC_SHOPIFY_STOREFRONT_ACCESS_TOKEN;
const version = import.meta.env.PUBLIC_SHOPIFY_API_VERSION;

export async function shopifyRequest(
  query: string,
  variables = {},
  buyerIp?: string
) {

  const privateToken =
    import.meta.env.SHOPIFY_PRIVATE_ACCESS_TOKEN;

  if (!privateToken) {
    throw new Error("Missing Shopify private token");
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Shopify-Storefront-Private-Token': privateToken
  };

  if (buyerIp) {
    headers['Shopify-Storefront-Buyer-IP'] = buyerIp;
  }

  const response = await fetch(
    `https://${domain}/api/${version}/graphql.json`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({ query, variables })
    }
  );

  if (!response.ok) {
    throw new Error(`Shopify HTTP error: ${response.status}`);
  }

  const result = await response.json();

  if (result.errors?.length) {
    throw new Error("Shopify GraphQL request failed");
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

export async function getEclipseProducts() {
  const allProducts = await getProducts();

  return allProducts.filter(
    (product: { handle: string }) => product.handle === 'pokemon-specs'
  );
}

