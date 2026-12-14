import { requireCapability } from "../../../src/auth/session";
import { shell } from "../../../src/strings/shell";

export default async function Salons() {
  await requireCapability(["salon_search", "salon_review"]);
  return (
    <>
      <h1>{shell.salons.title}</h1>
      <p>{shell.salons.soon}</p>
    </>
  );
}
