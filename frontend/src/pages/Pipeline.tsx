import { useState } from "react";
import { useDeals, useMoveDeal } from "../api/queries";
import { Board } from "../board/Board";
import { DealForm } from "../components/DealForm";
import { Figure } from "../components/Figure";
import { Loaded } from "../components/PageState";
import { openTotals } from "../lib/board";
import type { Stage } from "../lib/stages";

export function Pipeline() {
  const deals = useDeals();
  const { move, error } = useMoveDeal();
  const [adding, setAdding] = useState<Stage | null>(null);
  const open = openTotals(deals.data ?? []);

  return (
    <div className="pipeline">
      <header className="page-head">
        <h1>Pipeline</h1>
        {deals.data && (
          <dl className="sums push">
            <div>
              <dt>Open deals</dt>
              <dd className="num">
                <Figure value={open.value} />
              </dd>
            </div>
            <div>
              <dt>Expected revenue</dt>
              <dd className="num">
                <Figure value={open.expected} />
              </dd>
            </div>
          </dl>
        )}
      </header>
      {error && (
        <p className="panel error" role="alert">
          The move was not saved, so the card has been put back. {error.message}
        </p>
      )}
      <Loaded query={deals}>{(all) => <Board deals={all} onMove={move} onAdd={setAdding} />}</Loaded>
      {adding && <DealForm defaults={{ stage: adding }} onClose={() => setAdding(null)} />}
    </div>
  );
}
