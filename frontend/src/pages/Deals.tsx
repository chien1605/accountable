import { useDeals } from "../api/queries";
import { DealsTable } from "../components/DealsTable";
import { Loaded } from "../components/PageState";

export function Deals() {
  return (
    <>
      <h1>Deals</h1>
      <Loaded query={useDeals()}>{(deals) => <DealsTable deals={deals} />}</Loaded>
    </>
  );
}
