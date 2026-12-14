import { requireAdmin } from "../../../src/auth/session";
import { hasAny } from "../../../src/auth/gate";
import { serverClient } from "../../../src/supabase/server";
import { citiesList } from "../../../src/admin-client";
import { CityTools } from "../../../src/ops/CityTools";
import { ops } from "../../../src/strings/ops";

// Any admin role may read; the write controls show for city_manage (ops, super admin) and the database refuses the rest (ADM-11).
export default async function Cities() {
  const me = await requireAdmin();
  const rows = await citiesList(await serverClient());
  const canEdit = hasAny(me.capabilities, ["city_manage"]);
  return (
    <>
      <h1>{ops.cities.title}</h1>
      {!canEdit && <p className="muted">{ops.cities.readOnly}</p>}
      <CityTools rows={rows} canEdit={canEdit} />
    </>
  );
}
