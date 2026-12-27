import { useOrganizations } from "../api/queries";
import { OrganizationsTable } from "../components/OrganizationsTable";
import { Loaded } from "../components/PageState";

export function Organizations() {
  return (
    <>
      <h1>Organizations</h1>
      <Loaded query={useOrganizations()}>
        {(organizations) => <OrganizationsTable organizations={organizations} />}
      </Loaded>
    </>
  );
}
