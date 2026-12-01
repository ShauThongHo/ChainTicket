import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { OrganizerAccessGate, OrganizerDarkShell } from "@/components/organizer-dark-shell";
import { useSession } from "@/components/session";
import { fetchOrganizerEventDetail } from "@/lib/api";
import { friendlyChainError } from "@/lib/chain-errors";
import { explorerAddress, explorerTx, resolvePosterUrl } from "@/lib/explorer";
import type { OrganizerShowDetail } from "@/lib/types";
import { formatAmount, paySymbol, phaseLabel, shortAddr } from "@/lib/utils";

export const Route = createFileRoute("/organizer/shows/$eventId")({
  component: OrganizerShowDetailPage,
});

const THEMES = ["emerald", "amber", "crimson", "cyan", "violet"] as const;
const OUTER_CIRC = 2 * Math.PI * 80;
const INNER_CIRC = 2 * Math.PI * 54;

function themeForEvent(id: number) {
  return THEMES[Math.abs(id) % THEMES.length];
}

function formatAxisTick(cents: number, symbol: string) {
  const whole = cents / 100;
  const formatted = Number.isInteger(whole) ? String(whole) : whole.toFixed(1);
  return `${formatted} ${symbol}`;
}

function OrganizerShowDetailPage() {
  const { eventId } = Route.useParams();
  const id = Number(eventId);
  const { me, config } = useSession();

  const [data, setData] = useState<OrganizerShowDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [posterFailed, setPosterFailed] = useState(false);
  const [ringsReady, setRingsReady] = useState(false);

  const symbol = paySymbol(config);
  const explorer = config?.explorerUrl ?? "";

  useEffect(() => {
    setPosterFailed(false);
    setRingsReady(false);
    if (!me?.isOrganizer) return;
    if (!Number.isInteger(id) || id <= 0) {
      setError("Invalid show ID.");
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    void fetchOrganizerEventDetail({ data: { eventId: id } })
      .then((res) => {
        if (!cancelled) {
          setData(res);
          requestAnimationFrame(() => {
            if (!cancelled) setRingsReady(true);
          });
        }
      })
      .catch((e) => {
        if (!cancelled) {
          const msg = friendlyChainError(e);
          setError(msg);
          toast.error(msg);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, me?.isOrganizer]);

  function copyValue(key: string, val: string) {
    if (!val) return;
    navigator.clipboard?.writeText(val).catch(() => undefined);
    setCopiedKey(key);
    toast.success("Copied to clipboard");
    setTimeout(() => {
      setCopiedKey((cur) => (cur === key ? null : cur));
    }, 1100);
  }

  if (!me || !me.isOrganizer) {
    return (
      <OrganizerDarkShell>
        <OrganizerAccessGate />
      </OrganizerDarkShell>
    );
  }

  if (loading) {
    return (
      <OrganizerDarkShell>
        <main className="detail-dashboard-shell">
          <div className="breadcrumb-bar">
            <Link to="/organizer" className="btn-back-shows">
              ← Back to Shows
            </Link>
          </div>
          <div className="empty-list-note">Loading show analytics &amp; vault details…</div>
        </main>
      </OrganizerDarkShell>
    );
  }

  if (error || !data) {
    return (
      <OrganizerDarkShell>
        <main className="detail-dashboard-shell">
          <div className="breadcrumb-bar">
            <Link to="/organizer" className="btn-back-shows">
              ← Back to Shows
            </Link>
          </div>
          <div className="empty-list-note">
            <span>{error || "Show not found."}</span>
            <Link to="/organizer" className="btn-solid-mint inline-flex items-center no-underline">
              Return to Shows
            </Link>
          </div>
        </main>
      </OrganizerDarkShell>
    );
  }

  const { event: ev, category, tiers, ledger } = data;
  const soldPct = ev.supply > 0 ? Math.round((ev.sold / ev.supply) * 100) : 0;
  const checkinPct = ev.sold > 0 ? Math.round((ev.checkedIn / ev.sold) * 100) : 0;
  const outerOffset = ringsReady
    ? (OUTER_CIRC * (1 - checkinPct / 100)).toFixed(2)
    : OUTER_CIRC.toFixed(2);
  const innerOffset = ringsReady
    ? (INNER_CIRC * (1 - soldPct / 100)).toFixed(2)
    : INNER_CIRC.toFixed(2);

  const maxCapCents = tiers.reduce((m, t) => Math.max(m, t.capCents, t.realizedCents), 0);
  const axisMaxCents = maxCapCents > 0 ? Math.ceil(maxCapCents / 500) * 500 : 10000;

  const contractChips = [
    ev.vaultAddress ? { key: "vault", label: "Vault", addr: ev.vaultAddress } : null,
    ev.marketplaceAddress
      ? { key: "market", label: "Market", addr: ev.marketplaceAddress }
      : null,
    ev.collectionAddress
      ? { key: "collection", label: "Collection", addr: ev.collectionAddress }
      : null,
  ].filter((c): c is { key: string; label: string; addr: string } => Boolean(c));

  const minTierFaceCents = tiers.reduce(
    (min, t) => (min === null || t.faceCents < min ? t.faceCents : min),
    null as number | null,
  );
  const hasMultiplePrices =
    tiers.length > 1 && new Set(tiers.map((t) => t.faceCents)).size > 1;
  const posterPriceSub =
    minTierFaceCents === null
      ? `📍 ${ev.venue || "TBA"}`
      : hasMultiplePrices
        ? `📍 ${ev.venue || "TBA"} · From ${formatAmount(minTierFaceCents, symbol)}`
        : `📍 ${ev.venue || "TBA"} · ${formatAmount(minTierFaceCents, symbol)} / Pass`;

  const resolvedPoster = ev.posterUrl
    ? resolvePosterUrl(ev.posterUrl, config?.ipfsGateway)
    : "";

  let vaultUnlockSub = `Withdrawals unlock upon event conclusion: ${new Date(ev.endsAt).toLocaleString()}.`;
  if (ev.withdrawn) {
    vaultUnlockSub = "Vault payout settled and withdrawn to organizer wallet.";
  } else if (ev.cancelled) {
    vaultUnlockSub = "Show cancelled · ticket holder refunds enabled in vault.";
  } else if (ev.proposalDeadline && ev.withdrawRequest === "pending_vote") {
    vaultUnlockSub = `Window Deadline: ${new Date(ev.proposalDeadline).toLocaleString()}`;
  } else if (ev.withdrawRequest === "escalated") {
    vaultUnlockSub = "Dispute escalated · awaiting Platform Admin arbitration.";
  } else if (ev.withdrawRequest === "passed") {
    vaultUnlockSub = "Objection window cleared · ready to execute vault withdrawal.";
  } else if (ev.phase === "ended") {
    vaultUnlockSub = "Event concluded · Ready to open 7-day holder payout vote.";
  }

  return (
    <OrganizerDarkShell>
      <main className="detail-dashboard-shell">
        <div className="breadcrumb-bar">
          <Link to="/organizer" className="btn-back-shows">
            ← Back to Shows
          </Link>
        </div>

        <div className="dashboard-main-grid">
          <div className="left-analytics-col">
            <section className="top-four-slots-grid">
              <div className="merged-show-hero-card">
                <div className="hero-card-top-meta">
                  <div className="status-badges-wrap">
                    <span className={`status-pill ${ev.phase}`}>{phaseLabel(ev.phase)}</span>
                    {ev.frozen ? (
                      <span className="status-pill disputed">Trading Paused</span>
                    ) : null}
                    {ev.withdrawn ? (
                      <span className="status-pill withdrawn">Vault Withdrawn</span>
                    ) : null}
                    {ev.withdrawRequest === "pending_vote" ? (
                      <span className="status-pill window">7-Day Objection Window</span>
                    ) : null}
                    {ev.withdrawRequest === "escalated" ? (
                      <span className="status-pill disputed">Admin Arbitration</span>
                    ) : null}
                    {ev.withdrawRequest === "passed" && !ev.withdrawn ? (
                      <span className="status-pill active">Payout Ready</span>
                    ) : null}
                  </div>
                  <span className="venue-pill-text">📍 {ev.venue || "TBA"}</span>
                </div>

                <h1 className="merged-show-title">{ev.name}</h1>

                {contractChips.length > 0 ? (
                  <div className="contracts-horizontal-row">
                    {contractChips.map((chip) => (
                      <div key={chip.key} className="contract-chip-link">
                        <span className="lbl">{chip.label}</span>
                        <a
                          href={explorerAddress(chip.addr, explorer)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-inherit no-underline hover:underline"
                        >
                          <strong>{shortAddr(chip.addr)} ↗</strong>
                        </a>
                        <button
                          type="button"
                          className={`btn-copy-chip${copiedKey === chip.key ? " copied" : ""}`}
                          title="Copy address"
                          onClick={() => copyValue(chip.key, chip.addr)}
                        >
                          {copiedKey === chip.key ? "✓" : "⧉"}
                        </button>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="vault-balance-slot-card">
                <div className="vault-slot-top">
                  <span className="vault-slot-label">Vault Balance</span>
                  <div className="vault-icon-circle">
                    <svg viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
                      <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
                    </svg>
                  </div>
                </div>

                <div className="vault-slot-value">{formatAmount(ev.lockedCents, symbol)}</div>
                <div className="vault-slot-sub">{vaultUnlockSub}</div>
              </div>
            </section>

            <section className="revenue-chart-card">
              <div className="revenue-chart-header">
                <h2>Ticket Sales Revenue</h2>
                <div className="revenue-legend-row">
                  <span className="legend-dot-item">
                    <i style={{ background: "#6ee7b7" }} />
                    Realized Sales ({symbol})
                  </span>
                  <span className="legend-dot-item">
                    <i style={{ background: "rgba(255,255,255,0.18)" }} />
                    Tier Cap
                  </span>
                </div>
              </div>

              {tiers.length === 0 ? (
                <div className="empty-list-note">No ticket tiers configured for this show.</div>
              ) : (
                <div className="bar-chart-area">
                  <div className="y-axis-labels">
                    {[1, 0.8, 0.6, 0.4, 0.2].map((ratio) => (
                      <span key={ratio}>
                        {formatAxisTick(Math.round(axisMaxCents * ratio), symbol)}
                      </span>
                    ))}
                  </div>

                  <div className="bars-plot-wrap">
                    <div className="horizontal-grid-lines">
                      <span />
                      <span />
                      <span />
                      <span />
                      <span />
                    </div>

                    <div
                      className="bars-columns-row"
                      style={{
                        gridTemplateColumns: `repeat(${tiers.length}, minmax(0, 1fr))`,
                      }}
                    >
                      {tiers.map((tier) => {
                        const capPct =
                          axisMaxCents > 0
                            ? Math.min(100, Math.max(4, (tier.capCents / axisMaxCents) * 100))
                            : 0;
                        const fillPct =
                          tier.capCents > 0
                            ? Math.min(100, (tier.realizedCents / tier.capCents) * 100)
                            : 0;

                        return (
                          <div key={tier.id} className="bar-col-unit">
                            <div className="bar-tooltip">
                              {tier.name}: {formatAmount(tier.realizedCents, symbol)} /{" "}
                              {formatAmount(tier.capCents, symbol)} ({tier.sold}/{tier.supply})
                            </div>
                            <div
                              className="bar-capsule-track"
                              style={{ height: `${capPct.toFixed(1)}%` }}
                            >
                              <div
                                className="bar-capsule-fill"
                                style={{ height: `${fillPct.toFixed(1)}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div
                      className="x-axis-labels"
                      style={{
                        gridTemplateColumns: `repeat(${tiers.length}, minmax(0, 1fr))`,
                      }}
                    >
                      {tiers.map((tier) => (
                        <span key={tier.id} title={tier.name}>
                          {tier.name}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </section>

            <section className="ledger-panel-card">
              <div className="ledger-header-row">
                <svg viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                  <path d="M3 3v5h5" />
                  <path d="M12 7v5l4 2" />
                </svg>
                <span>Financial Activity Ledger ({ledger.length})</span>
              </div>

              <div className="ledger-rows-list">
                {ledger.length === 0 ? (
                  <div className="py-3 font-mono text-xs text-white/45">
                    No financial ledger entries recorded for this show yet.
                  </div>
                ) : (
                  ledger.map((row) => (
                    <div key={row.id} className="ledger-tx-row">
                      <div className="ledger-tx-left">
                        <strong>{row.kind}</strong>{" "}
                        <span>· {new Date(row.createdAt).toLocaleString()}</span>
                      </div>
                      <div className="ledger-tx-right">
                        <span>{formatAmount(row.amountCents, symbol)} ·</span>
                        {row.onChain ? (
                          <>
                            <a
                              className="tx-hash-link"
                              href={explorerTx(row.ref, explorer)}
                              target="_blank"
                              rel="noreferrer"
                            >
                              tx {row.ref.slice(0, 10)}…
                            </a>
                            <button
                              type="button"
                              className={`btn-copy-chip${
                                copiedKey === `tx-${row.id}` ? " copied" : ""
                              }`}
                              title="Copy transaction hash"
                              onClick={() => copyValue(`tx-${row.id}`, row.ref)}
                            >
                              {copiedKey === `tx-${row.id}` ? "✓" : "⧉"}
                            </button>
                          </>
                        ) : (
                          <span>{row.ref.slice(0, 18)}</span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>

          <aside className="right-visual-col">
            <div className="show-poster-card" data-theme={themeForEvent(ev.id)}>
              {resolvedPoster && !posterFailed ? (
                <>
                  <img
                    src={resolvedPoster}
                    alt={ev.name}
                    className="show-poster-img"
                    onError={() => setPosterFailed(true)}
                  />
                  <div className="show-poster-scrim" />
                </>
              ) : null}
              <div className="poster-halftone" />
              <div className="poster-top-bar">
                <span className="poster-brand-tag">
                  CT · EVENT #{String(ev.id).padStart(2, "0")}
                </span>
                <span className="poster-cat-tag">{category}</span>
              </div>
              <div className="poster-bottom-info">
                <div className="poster-event-name">{ev.name}</div>
                <div className="poster-event-sub">{posterPriceSub}</div>
              </div>
            </div>

            <div className="rings-progress-card">
              <div className="rings-card-header">
                <h3>Pass &amp; Gate Progress</h3>
                <span>Total passes {ev.supply}</span>
              </div>

              <div className="concentric-ring-stage">
                <svg className="concentric-svg" viewBox="0 0 200 200">
                  <circle className="ring-track" cx="100" cy="100" r="80" strokeWidth="14" />
                  <circle
                    className="ring-progress-outer"
                    cx="100"
                    cy="100"
                    r="80"
                    strokeWidth="14"
                    strokeDasharray={OUTER_CIRC.toFixed(2)}
                    strokeDashoffset={outerOffset}
                  />

                  <circle className="ring-track" cx="100" cy="100" r="54" strokeWidth="14" />
                  <circle
                    className="ring-progress-inner"
                    cx="100"
                    cy="100"
                    r="54"
                    strokeWidth="14"
                    strokeDasharray={INNER_CIRC.toFixed(2)}
                    strokeDashoffset={innerOffset}
                  />
                </svg>
              </div>

              <div className="ring-stats-below">
                <div className="ring-legend-grid">
                  <div className="ring-legend-box">
                    <div className="ring-legend-title">
                      <i style={{ background: "#a78bfa" }} />
                      <span>Gate Check-in</span>
                    </div>
                    <div className="ring-legend-pct">{checkinPct}%</div>
                  </div>

                  <div className="ring-legend-box">
                    <div className="ring-legend-title">
                      <i style={{ background: "#6ee7b7" }} />
                      <span>Passes Sold</span>
                    </div>
                    <div className="ring-legend-pct">{soldPct}%</div>
                  </div>
                </div>

                <div className="passes-checkin-line">
                  <span>
                    Passes:{" "}
                    <strong>
                      {ev.sold} / {ev.supply}
                    </strong>{" "}
                    sold
                  </span>
                  <span className="passes-checkin-sep">·</span>
                  <span>
                    Gate Checked In:{" "}
                    <strong>
                      {ev.checkedIn} / {ev.sold}
                    </strong>
                  </span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </OrganizerDarkShell>
  );
}
