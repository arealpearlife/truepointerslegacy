import { PRODUCT_HANDLE, STOREFRONT_API_VERSION } from "../store";
import { VOUCHER_AMOUNT, WAITLIST_TAG, type VoucherStore } from "../waitlist";

/**
 * Shopify Admin API access for the waiting list. Server only: never import this from a client
 * component. The app needs read_customers, write_customers,
 * read_discounts, write_discounts, and read_products.
 */
export type AdminConfig = {
  domain: string;
  clientId: string;
  clientSecret: string;
  apiVersion?: string;
  fetchImpl?: typeof fetch;
  now?: () => number;
};

export type WaitlistAdmin = VoucherStore & {
  /** Saves the address as a subscribed, tagged Shopify customer and returns the numeric id. */
  saveMember(email: string): Promise<string>;
  /** The pendant necklace's Shopify id, or null until the product exists. A draft counts. */
  findNecklace(): Promise<string | null>;
};

type UserError = { message: string; code?: string | null };
type CustomerRef = { id: string } | null;

const SUBSCRIBED = { marketingState: "SUBSCRIBED", marketingOptInLevel: "SINGLE_OPT_IN" };

export function createWaitlistAdmin(config: AdminConfig): WaitlistAdmin {
  const fetchImpl = config.fetchImpl ?? fetch;
  const now = config.now ?? Date.now;
  const version = config.apiVersion ?? STOREFRONT_API_VERSION;
  let token: { value: string; expiresAt: number } | null = null;
  let necklaceId: string | null = null;

  if (!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(config.domain)) {
    throw new Error("Invalid Shopify domain.");
  }

  async function accessToken(): Promise<string> {
    if (token && token.expiresAt > now()) return token.value;
    const response = await fetchImpl(`https://${config.domain}/admin/oauth/access_token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: config.clientId,
        client_secret: config.clientSecret,
      }).toString(),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`Shopify Admin sign-in failed (${response.status}).`);
    const body = (await response.json()) as { access_token?: unknown; expires_in?: unknown };
    if (typeof body.access_token !== "string") throw new Error("Shopify Admin sent no token.");
    const seconds = typeof body.expires_in === "number" ? body.expires_in : 3600;
    // Renewed five minutes early so a request never starts with a token about to lapse.
    token = { value: body.access_token, expiresAt: now() + (seconds - 300) * 1000 };
    return token.value;
  }

  async function request<T>(query: string, variables: Record<string, unknown>): Promise<T> {
    const response = await fetchImpl(`https://${config.domain}/admin/api/${version}/graphql.json`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Access-Token": await accessToken(),
      },
      body: JSON.stringify({ query, variables }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (response.status === 401) token = null;
    if (!response.ok) throw new Error(`Shopify Admin request failed (${response.status}).`);
    const body = (await response.json()) as { data?: T; errors?: unknown };
    // Shopify's message can repeat the submitted address, so it is not passed on or logged.
    if (body.errors || !body.data) throw new Error("Shopify Admin rejected the request.");
    return body.data;
  }

  async function findNecklace(): Promise<string | null> {
    if (necklaceId) return necklaceId;
    const data = await request<{ productByIdentifier: { id: string } | null }>(
      `query WaitlistNecklace($identifier: ProductIdentifierInput!) {
        productByIdentifier(identifier: $identifier) { id }
      }`,
      { identifier: { handle: PRODUCT_HANDLE } },
    );
    necklaceId = data.productByIdentifier?.id ?? null;
    return necklaceId;
  }

  return {
    findNecklace,

    async saveMember(email) {
      const created = await request<{ customerCreate: { customer: CustomerRef } }>(
        `mutation WaitlistJoin($input: CustomerInput!) {
          customerCreate(input: $input) { customer { id } userErrors { field message } }
        }`,
        { input: { email, tags: [WAITLIST_TAG], emailMarketingConsent: SUBSCRIBED } },
      );
      if (created.customerCreate.customer) return numericId(created.customerCreate.customer.id);

      // Creation fails when the address already belongs to a customer.
      const found = await request<{ customerByIdentifier: CustomerRef }>(
        `query WaitlistMember($identifier: CustomerIdentifierInput!) {
          customerByIdentifier(identifier: $identifier) { id }
        }`,
        { identifier: { emailAddress: email } },
      );
      if (!found.customerByIdentifier) throw new Error("Shopify could not save the member.");
      const { id } = found.customerByIdentifier;
      const updated = await request<{
        tagsAdd: { userErrors: UserError[] };
        customerEmailMarketingConsentUpdate: { userErrors: UserError[] };
      }>(
        `mutation WaitlistRejoin($id: ID!, $tags: [String!]!, $input: CustomerEmailMarketingConsentUpdateInput!) {
          tagsAdd(id: $id, tags: $tags) { userErrors { field message } }
          customerEmailMarketingConsentUpdate(input: $input) { userErrors { field message } }
        }`,
        {
          id,
          tags: [WAITLIST_TAG],
          input: { customerId: id, emailMarketingConsent: SUBSCRIBED },
        },
      );
      if (
        updated.tagsAdd.userErrors.length > 0 ||
        updated.customerEmailMarketingConsentUpdate.userErrors.length > 0
      ) {
        throw new Error("Shopify could not update the member.");
      }
      return numericId(id);
    },

    async readVouchers(codes) {
      const parameters = codes.map((_, index) => `$c${index}: String!`).join(", ");
      const fields = codes
        .map(
          (_, index) =>
            `v${index}: codeDiscountNodeByCode(code: $c${index}) { codeDiscount { ... on DiscountCodeBasic { title } } }`,
        )
        .join("\n");
      const data = await request<Record<string, { codeDiscount: { title?: string } } | null>>(
        `query WaitlistVouchers(${parameters}) { ${fields} }`,
        Object.fromEntries(codes.map((code, index) => [`c${index}`, code])),
      );
      return codes.map((_, index) => {
        const node = data[`v${index}`];
        return node ? (node.codeDiscount.title ?? "") : null;
      });
    },

    async createVoucher({ code, title }) {
      // Chains are also for sale by direct link, so the voucher names the one product it is for.
      const necklace = await findNecklace();
      if (!necklace) throw new Error("The necklace is not in Shopify yet.");
      const data = await request<{ discountCodeBasicCreate: { userErrors: UserError[] } }>(
        `mutation WaitlistVoucher($discount: DiscountCodeBasicInput!) {
          discountCodeBasicCreate(basicCodeDiscount: $discount) { userErrors { field message code } }
        }`,
        {
          discount: {
            title,
            code,
            startsAt: new Date(now()).toISOString(),
            usageLimit: 1,
            appliesOncePerCustomer: true,
            context: { all: "ALL" },
            combinesWith: {
              productDiscounts: false,
              orderDiscounts: false,
              shippingDiscounts: true,
            },
            customerGets: {
              value: { discountAmount: { amount: VOUCHER_AMOUNT, appliesOnEachItem: false } },
              items: { products: { productsToAdd: [necklace] } },
            },
          },
        },
      );
      const { userErrors } = data.discountCodeBasicCreate;
      if (userErrors.length === 0) return true;
      if (userErrors.some((error) => error.code === "TAKEN" || error.code === "DUPLICATE")) {
        return false;
      }
      throw new Error("Shopify could not create the voucher.");
    },
  };
}

function numericId(gid: string): string {
  const id = /^gid:\/\/shopify\/Customer\/(\d+)$/.exec(gid)?.[1];
  if (!id) throw new Error("Shopify sent an unexpected customer id.");
  return id;
}
