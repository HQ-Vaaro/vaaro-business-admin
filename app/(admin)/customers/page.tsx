import { requireCapability } from "../../../src/auth/session";
import { CustomerSearch } from "../../../src/search/CustomerSearch";
import { search } from "../../../src/strings/search";

export default async function Customers() {
  const me = await requireCapability(["customer_lookup", "customer_lookup_last4"]);
  return (
    <>
      <h1>{search.customers.title}</h1>
      <CustomerSearch last4Only={!me.capabilities.includes("customer_lookup")} />
    </>
  );
}
