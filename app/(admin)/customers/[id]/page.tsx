import { requireCapability } from "../../../../src/auth/session";
import { CustomerView } from "../../../../src/search/CustomerView";
import { search } from "../../../../src/strings/search";

export default async function Customer({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireCapability(["customer_lookup"]); // ops (last four only) cannot open a customer
  const { id } = await params;
  return (
    <>
      <p><a href="/customers">{search.detail.back}</a></p>
      <CustomerView id={id} canReveal={me.capabilities.includes("phone_reveal")} />
    </>
  );
}
