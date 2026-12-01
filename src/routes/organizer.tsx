import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { OrganizerAccessGate, OrganizerDarkShell } from "@/components/organizer-dark-shell";
import { useSession } from "@/components/session";
import { ChainDialog, useChainRun } from "@/components/tx-dialog";
import {
  escalatePayout,
  executePayout,
  fetchOrganizer,
  refundEvent,
  uploadPoster,
  withdrawEvent,
} from "@/lib/api";
import { friendlyChainError } from "@/lib/chain-errors";
import type { OrganizerEvent } from "@/lib/types";
import { checkInPct, formatAmount, paySymbol, phaseLabel } from "@/lib/utils";

export const Route = createFileRoute("/organizer")({ component: OrganizerLayout });

function OrganizerLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  if (pathname !== "/organizer") return <Outlet />;
  return <OrganizerShowsPage />;
}

function readBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const raw = String(reader.result || "");
      const i = raw.indexOf(",");
      resolve(i >= 0 ? raw.slice(i + 1) : raw);
    };
    reader.onerror = () => reject(new Error("Could not read that file."));
    reader.readAsDataURL(file);
  });
}

function OrganizerShowsPage() {
  const { me, config, refreshBalance } = useSession();
  const [events, setEvents] = useState<OrganizerEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const chain = useChainRun();
  const symbol = paySymbol(config);
  const explorer = config?.explorerUrl ?? "";

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchOrganizer();
      setEvents(data.events);
    } catch (e) {
      toast.error(friendlyChainError(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (me?.isOrganizer) void reload();
  }, [me?.isOrganizer, reload]);

  if (!me || !me.isOrganizer) {
    return (
      <OrganizerDarkShell>
        <OrganizerAccessGate />
      </OrganizerDarkShell>
    );
  }

  const locked = events.reduce((s, e) => s + e.lockedCents, 0);
  const activeCount = events.filter((e) => e.phase === "active").length;

  return (
    <OrganizerDarkShell>
      <main className="organizer-shell">
        <section className="metrics-top-grid">
          <div className="metric-glass-card">
            <div className="metric-card-top">
              <span className="metric-kicker">VAULT LOCKED</span>
              <div className="metric-icon-wrap mint">
                <svg viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </div>
            </div>
            <div className="metric-big-val">{formatAmount(locked, symbol)}</div>
          </div>

          <div className="metric-glass-card">
            <div className="metric-card-top">
              <span className="metric-kicker">ACTIVE SHOWS</span>
              <div className="metric-icon-wrap amber">
                <svg viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
              </div>
            </div>
            <div className="metric-big-val">{activeCount}</div>
          </div>

          <div className="metric-glass-card">
            <div className="metric-card-top">
              <span className="metric-kicker">SPENDABLE</span>
              <div className="metric-icon-wrap cyan">
                <svg viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
                  <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
                </svg>
              </div>
            </div>
            <div className="metric-big-val">{formatAmount(me.spendableCents, symbol)}</div>
          </div>
        </section>

        <section className="shows-panel-card">
          <div className="shows-panel-header">
            <h2>Shows</h2>
            <span className="shows-count-meta">
              {events.length} {events.length === 1 ? "Event" : "Events"}
            </span>
          </div>

          <div className="shows-rows-list">
            {loading && events.length === 0 ? (
              <div className="empty-list-note">Loading your shows…</div>
            ) : events.length === 0 ? (
              <div className="empty-list-note">
                <span>No shows created yet.</span>
                <Link to="/organizer/mint" className="btn-solid-mint inline-flex items-center no-underline">
                  Mint Show →
                </Link>
              </div>
            ) : (
              events.map((ev) => (
                <OrganizerShowRow
                  key={ev.id}
                  ev={ev}
                  onDone={() => {
                    void reload();
                    void refreshBalance(true);
                  }}
                  runChain={(title, labels, task) =>
                    chain.run({
                      title,
                      labels,
                      task: async (advance) => {
                        await task(advance);
                        return "On-chain transaction confirmed and synced.";
                      },
                    })
                  }
                />
              ))
            )}
          </div>
        </section>

        <ChainDialog {...chain} onClose={chain.close} explorerUrl={explorer} />
      </main>
    </OrganizerDarkShell>
  );
}

function OrganizerShowRow({
  ev,
  onDone,
  runChain,
}: {
  ev: OrganizerEvent;
  onDone: () => void;
  runChain: (
    title: string,
    labels: string[],
    task: (tick: (n: number) => void) => Promise<void>,
  ) => Promise<void>;
}) {
  const navigate = useNavigate();
  const [materials, setMaterials] = useState("");
  const [file, setFile] = useState<File | null>(null);

  const gov = ev.engineVersion >= 3;
  const opposition = ev.engineVersion >= 4;
  const open =
    ev.withdrawRequest === "pending" ||
    ev.withdrawRequest === "pending_vote" ||
    ev.withdrawRequest === "passed" ||
    ev.withdrawRequest === "escalated";
  const deadlinePassed = ev.proposalDeadline
    ? Date.now() >= new Date(ev.proposalDeadline).getTime()
    : false;
  const ended = Date.now() >= new Date(ev.endsAt).getTime();
  const need = opposition
    ? Math.ceil(ev.proposalSold / 3)
    : Math.ceil((ev.proposalSold * 2) / 3);

  const canExecuteWithdraw =
    (ev.withdrawRequest === "passed" ||
      (opposition &&
        ev.withdrawRequest === "pending_vote" &&
        deadlinePassed &&
        (ev.proposalSold === 0 || ev.proposalYes * 3 < ev.proposalSold))) &&
    !ev.withdrawn;

  const arbitrationInputsDisabled =
    !deadlinePassed || (opposition && ev.proposalSold > 0 && ev.proposalYes * 3 < ev.proposalSold);
  const escalateDisabled =
    !deadlinePassed ||
    ev.frozen ||
    (opposition && (ev.proposalSold === 0 || ev.proposalYes * 3 < ev.proposalSold)) ||
    (!file && !materials.trim());

  async function handleCancelAndRefund() {
    const labels = [
      "Confirm cancellation intent",
      "Refund ticket holders on-chain",
      "Mark event cancelled in database",
    ];
    try {
      await runChain("Cancel event & refund all holders", labels, async (tick) => {
        tick(1);
        await refundEvent({ data: { eventId: ev.id } });
        tick(3);
        toast.success("Full refund successfully broadcast to ticket holders.");
        onDone();
      });
    } catch (e) {
      toast.error(friendlyChainError(e));
    }
  }

  async function requestWithdraw() {
    const labels = gov
      ? ["Open holder vote", "Wait for block receipt", "Index proposal in ledger"]
      : ["Submit request", "Wait for admin"];
    try {
      await runChain("Request vault payout", labels, async (tick) => {
        tick(0);
        const res = await withdrawEvent({ data: { eventId: ev.id } });
        tick(labels.length);
        const status =
          res.ref && typeof res.ref === "object" && "status" in res.ref
            ? String(res.ref.status)
            : "";
        if (status === "passed") toast.success("Vote passed. Payout ready for execution.");
        else if (gov) toast.success("7-Day ticket holder objection window opened.");
        else toast.success("Payout request submitted for audit.");
        onDone();
      });
    } catch (e) {
      toast.error(friendlyChainError(e));
    }
  }

  async function execute() {
    const labels = ["Execute withdraw", "Wait for block receipt", "Sync vault ledger"];
    try {
      await runChain("Withdraw event funds", labels, async (tick) => {
        tick(1);
        await executePayout({ data: { eventId: ev.id } });
        tick(3);
        toast.success("Vault funds successfully transferred to your wallet.");
        onDone();
      });
    } catch (e) {
      toast.error(friendlyChainError(e));
    }
  }

  async function escalate() {
    const labels = ["Pin evidence to IPFS", "Escalate on-chain", "Sync review status"];
    try {
      await runChain("Escalate payout to Admin review", labels, async (tick) => {
        let uri = materials.trim();
        if (file) {
          const base64 = await readBase64(file);
          const pinned = await uploadPoster({
            data: {
              filename: file.name,
              contentType: file.type || "application/octet-stream",
              base64,
            },
          });
          uri = pinned.uri;
        }
        if (!uri) throw new Error("Please attach or enter IPFS proof document.");
        tick(1);
        await escalatePayout({ data: { eventId: ev.id, materialsUri: uri } });
        tick(3);
        toast.success("Sent to Platform Administrator review queue.");
        setFile(null);
        setMaterials("");
        onDone();
      });
    } catch (e) {
      toast.error(friendlyChainError(e));
    }
  }

  return (
    <article
      className="show-row-item"
      onClick={() =>
        void navigate({ to: "/organizer/shows/$eventId", params: { eventId: String(ev.id) } })
      }
    >
      <div className="show-row-main-bar">
        <div className="show-row-left">
          <div className="show-badges-line">
            <span className={`s-badge ${ev.phase}`}>{phaseLabel(ev.phase)}</span>
            {ev.frozen ? <span className="s-badge disputed">Trading Paused</span> : null}
            {ev.withdrawn ? <span className="s-badge withdrawn">Vault Withdrawn</span> : null}
            {ev.withdrawRequest === "pending" ? (
              <span className="s-badge window">Admin Review</span>
            ) : null}
            {ev.withdrawRequest === "pending_vote" ? (
              <span className="s-badge window">7-Day Objection Window</span>
            ) : null}
            {ev.withdrawRequest === "passed" ? (
              <span className="s-badge active">
                {opposition ? "Objection Window Passed" : "2/3 Quorum Reached"}
              </span>
            ) : null}
            {ev.withdrawRequest === "escalated" ? (
              <span className="s-badge disputed">Admin Arbitration</span>
            ) : null}
            <span className="s-badge checkin">{checkInPct(ev.checkInRate)} checked in</span>
          </div>

          <Link
            to="/organizer/shows/$eventId"
            params={{ eventId: String(ev.id) }}
            className="show-title-text no-underline hover:text-[#86efac] transition-colors w-fit"
            onClick={(e) => e.stopPropagation()}
          >
            {ev.name}
          </Link>
        </div>

        <div className="show-row-actions" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="btn-cancel-refund"
            disabled={ended || ev.cancelled}
            onClick={() => void handleCancelAndRefund()}
          >
            Cancel &amp; Refund
          </button>

          {!open && !ev.withdrawn ? (
            <button
              type="button"
              className="btn-holder-vote"
              disabled={!ended || ev.frozen || (gov && !ev.collectionAddress)}
              onClick={() => void requestWithdraw()}
            >
              {gov ? "Open Holder Vote" : "Request Withdraw"}
            </button>
          ) : null}

          {canExecuteWithdraw ? (
            <button
              type="button"
              className="btn-execute-withdraw"
              disabled={ev.frozen}
              onClick={() => void execute()}
            >
              Execute Withdraw
            </button>
          ) : null}
        </div>
      </div>

      {gov && ev.withdrawRequest === "pending_vote" ? (
        <div className="arbitration-inline-box" onClick={(e) => e.stopPropagation()}>
          <div className="arbitration-tally-meta">
            <span>{opposition ? "Objection Tally" : "Support Tally"}: </span>
            <strong>
              {ev.proposalYes} / {ev.proposalSold}
            </strong>
            {ev.proposalSold > 0
              ? opposition
                ? ` · Escalation threshold: ${need}+ objections`
                : ` · Quorum required: ${need}`
              : " · No passes sold"}
            {ev.proposalDeadline
              ? ` · Window Deadline: ${new Date(ev.proposalDeadline).toLocaleString()}`
              : ""}
          </div>

          <p className="arbitration-hint-text">
            {deadlinePassed
              ? opposition
                ? ev.proposalSold > 0 && ev.proposalYes * 3 >= ev.proposalSold
                  ? "The 7-day objection window ended with 1/3 or more opposed. Upload evidence or paste an IPFS CID to escalate to Platform Admin arbitration."
                  : "The 7-day objection window ended below threshold. You may now execute payout."
                : "The vote missed quorum threshold. Upload documentation for Admin review."
              : opposition
                ? "Ticket holders may file objections for 7 days. At 1/3 opposition, dispute triggers Admin arbitration."
                : "Voting window is open. Escalation unlocks after deadline."}
          </p>

          <div className="arbitration-controls-grid">
            <label
              className={`file-picker-box${arbitrationInputsDisabled ? " is-disabled" : ""}`}
            >
              <input
                type="file"
                accept="image/*,.pdf,.txt"
                disabled={arbitrationInputsDisabled}
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
              <span className="file-picker-btn">Choose File</span>
              <span className={`file-picker-name${file ? " has-file" : ""}`}>
                {file ? file.name : "No file chosen"}
              </span>
            </label>

            <input
              type="text"
              className="cid-input-box"
              placeholder="or paste ipfs://... evidence CID"
              value={materials}
              disabled={arbitrationInputsDisabled}
              onChange={(e) => setMaterials(e.target.value)}
            />

            <button
              type="button"
              className="btn-escalate-admin"
              disabled={escalateDisabled}
              onClick={() => void escalate()}
            >
              Escalate to Admin
            </button>
          </div>
        </div>
      ) : null}

      {!ended && !ev.withdrawn ? (
        <p className="unlock-hint-line">
          Withdrawals unlock upon event conclusion: {new Date(ev.endsAt).toLocaleString()}.
        </p>
      ) : null}
    </article>
  );
}
