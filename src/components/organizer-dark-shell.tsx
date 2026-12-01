import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { getAddress } from "viem";
import { ActiveChainStatus, WalletConnectModal } from "@/components/dark-shell-shared";
import { portalFor, useSession } from "@/components/session";
import { TopoCanvas } from "@/components/topo-canvas";
import { useAnimatedCents } from "@/lib/use-animated-cents";
import { formatAmount, paySymbol, shortAddr } from "@/lib/utils";
import "@/styles/public-dark.css";
import "@/styles/organizer-dark.css";

const ORGANIZER_NAV_ITEMS = [
  { key: "shows", to: "/organizer", label: "Shows" },
  { key: "gate", to: "/organizer/scan", label: "Gate" },
  { key: "new-show", to: "/organizer/mint", label: "New Show" },
] as const;

const EXACT_ACTIVE_OPTIONS = { exact: true, includeSearch: false } as const;
const NO_ACTIVE_PROPS = {} as const;

export function OrganizerDarkShell({ children }: { children: ReactNode }) {
  const { me, config, disconnect, requestConnect } = useSession();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [mobileOpen, setMobileOpen] = useState(false);
  const lastIdentity = useRef<string | null>(null);

  const displayCents = useAnimatedCents(me?.address, me?.spendableCents);
  const symbol = paySymbol(config);
  const networkLabel = config?.chainName || "Gnosis Chiado";

  useEffect(() => {
    const identity = me ? `${me.address.toLowerCase()}:${me.role}` : null;
    const previous = lastIdentity.current;
    lastIdentity.current = identity;
    if (previous && identity && previous !== identity) {
      void navigate({ to: portalFor(me!) });
    } else if (previous && !identity && pathname.startsWith("/organizer")) {
      void navigate({ to: "/marketplace" });
    }
  }, [me, navigate, pathname]);

  async function signOut() {
    disconnect();
    setMobileOpen(false);
    await navigate({ to: "/marketplace" });
  }

  function isNavActive(key: (typeof ORGANIZER_NAV_ITEMS)[number]["key"]) {
    if (key === "shows") {
      return pathname === "/organizer" || pathname.startsWith("/organizer/shows");
    }
    if (key === "gate") return pathname === "/organizer/scan";
    return pathname === "/organizer/mint";
  }

  function renderNavLinks() {
    return ORGANIZER_NAV_ITEMS.map((item) => (
      <Link
        key={item.key}
        to={item.to}
        activeOptions={EXACT_ACTIVE_OPTIONS}
        activeProps={NO_ACTIVE_PROPS}
        className={isNavActive(item.key) ? "active" : undefined}
        onClick={() => setMobileOpen(false)}
      >
        {item.label}
      </Link>
    ));
  }

  return (
    <div className="ct-dark-theme ct-organizer-theme">
      <div className="bg-stage" />
      <div className="grid-overlay" />
      <TopoCanvas />

      <header className="navbar">
        <div className="nav-left">
          <Link to="/" className="brand">
            <div className="brand-logo">CT</div>
            ChainTicket
          </Link>
          <nav className="nav-pills" aria-label="Organizer">
            {renderNavLinks()}
          </nav>
        </div>

        <div className="nav-right">
          <div className="network-chip" title={`Chain ID ${config?.chainId ?? 10200}`}>
            <span className="status-dot" />
            {networkLabel}
          </div>

          {me ? (
            <div className="organizer-wallet-pill">
              <div className="wallet-balance-grp">
                <svg viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
                  <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
                </svg>
                <span>{formatAmount(displayCents, symbol)}</span>
              </div>
              <span className="pill-divider" />
              <span className="wallet-addr">{shortAddr(getAddress(me.address))}</span>
              <span className="role-badge-org">
                {me.isOrganizer ? "ORGANIZER" : me.role.toUpperCase()}
              </span>
              <button
                type="button"
                className="btn-sign-out"
                onClick={() => void signOut()}
              >
                Sign out
              </button>
            </div>
          ) : (
            <button type="button" className="btn-connect" onClick={requestConnect}>
              Connect Wallet →
            </button>
          )}

          <button
            type="button"
            className="mobile-menu-btn"
            aria-label="Toggle menu"
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </header>

      {mobileOpen ? (
        <div className="mobile-nav-drawer md:hidden">
          {renderNavLinks()}
          {me ? (
            <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-3 font-mono text-xs text-white/75">
              <span>
                {shortAddr(getAddress(me.address))} · {formatAmount(displayCents, symbol)}
              </span>
              <button
                type="button"
                className="text-rose-300"
                onClick={() => void signOut()}
              >
                Sign out
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {children}

      <WalletConnectModal
        onConnected={async (dest) => {
          if (dest !== pathname) await navigate({ to: dest });
        }}
      />

      <ActiveChainStatus
        explorerUrl={config?.explorerUrl || "https://gnosis-chiado.blockscout.com"}
      />
    </div>
  );
}

/** Shared organizer auth & role guard rendered inside OrganizerDarkShell. */
export function OrganizerAccessGate({
  allowAdmin = false,
}: {
  allowAdmin?: boolean;
}) {
  const { me, requestConnect } = useSession();

  if (!me) {
    return (
      <main className="organizer-gate-shell">
        <section className="organizer-gate-card">
          <div className="kicker-pill mb-4">
            Restricted Portal · <span>Approved Organizers</span>
          </div>
          <h1 className="gate-heading mb-3">Connect Organizer Wallet</h1>
          <p className="text-sm leading-relaxed text-white/65 mb-6">
            Connect your wallet with authorized organizer credentials to manage shows, deploy ticket
            collections, verify gate entry passes, and oversee vault payouts.
          </p>
          <button type="button" className="btn-solid-mint" onClick={requestConnect}>
            Connect Wallet →
          </button>
        </section>
      </main>
    );
  }

  if (me.isOrganizer || (allowAdmin && me.isAdmin)) {
    return null;
  }

  return (
    <main className="organizer-gate-shell">
      <section className="organizer-gate-card is-restricted">
        <div className="kicker-pill mb-4">
          Access Restricted · <span>Organizer License Required</span>
        </div>
        <h1 className="gate-heading mb-3">Organizer License Required</h1>
        <p className="text-sm leading-relaxed text-white/70 mb-2">
          Wallet address{" "}
          <code className="font-mono text-white bg-white/10 px-1.5 py-0.5 rounded text-xs">
            {me.address}
          </code>{" "}
          is not currently on the platform approved organizer whitelist.
        </p>
        <p className="text-xs text-white/55 mb-6">
          Contact the platform governance administrator to grant organizer publishing privileges.
        </p>
        <Link to="/marketplace" className="btn-outline-glass inline-flex items-center no-underline">
          Browse Marketplace
        </Link>
      </section>
    </main>
  );
}
