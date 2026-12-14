import { requireCapability } from "../../../src/auth/session";
import { SalonSearch } from "../../../src/search/SalonSearch";
import { search } from "../../../src/strings/search";

export default async function Salons() {
  await requireCapability(["salon_search", "salon_review"]);
  return (
    <>
      <h1>{search.salons.title}</h1>
      <SalonSearch />
    </>
  );
}
