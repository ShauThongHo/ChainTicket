import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { OrganizerAccessGate, OrganizerDarkShell } from "@/components/organizer-dark-shell";
import { useSession } from "@/components/session";
import { ChainDialog, useChainRun } from "@/components/tx-dialog";
import { createEvent, fetchLatestMintJob, fetchMintProgress, uploadPoster } from "@/lib/api";
import { friendlyChainError } from "@/lib/chain-errors";
import { explorerAddress, gatewayUrl, resolvePosterUrl } from "@/lib/explorer";
import { paySymbol, shortAddr } from "@/lib/utils";

export const Route = createFileRoute("/organizer/mint")({ component: MintPage });

type TierDraft = { name: string; face: string; supply: string };

const CATEGORY_OPTIONS = ["Concert", "Festival", "Club"] as const;

function localInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function toBase64(buf: ArrayBuffer) {
  const bytes = new Uint8Array(buf);
  const chunk = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function MintPage() {
  const { me, config } = useSession();
  const navigate = useNavigate();
  const startDefault = useMemo(() => localInput(new Date(Date.now() + 90 * 60 * 1000)), []);
  const endDefault = useMemo(() => localInput(new Date(Date.now() + 6 * 60 * 60 * 1000)), []);
  const [name, setName] = useState("");
  const [venue, setVenue] = useState("");
  const [category, setCategory] = useState("Concert");
  const [posterUrl, setPosterUrl] = useState("");
  const [posterCid, setPosterCid] = useState("");
  const [posterFileName, setPosterFileName] = useState("");
  const [localPreviewUrl, setLocalPreviewUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [description, setDescription] = useState("");
  const [startsAt, setStartsAt] = useState(startDefault);
  const [endsAt, setEndsAt] = useState(endDefault);
  const [tiers, setTiers] = useState<TierDraft[]>([
    { name: "General Admission", face: "40.00", supply: "12" },
  ]);
  const [busy, setBusy] = useState(false);
  const [latestJob, setLatestJob] = useState<Awaited<ReturnType<typeof fetchLatestMintJob>>>(null);
  const resumedJob = useRef<string | null>(null);
  const [mintReceipt, setMintReceipt] = useState<{
    collection: string;
    metadata: { tierName: string; tokenUri: string; tokenId: number }[];
  } | null>(null);
  const chain = useChainRun();
  const symbol = paySymbol(config);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    };
  }, [localPreviewUrl]);

  async function watchMintJob(
    jobId: string,
    labels: string[],
    advance: (index: number) => void,
  ) {
    while (true) {
      let progress: Awaited<ReturnType<typeof fetchMintProgress>>;
      try {
        progress = await fetchMintProgress({ data: { jobId } });
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        continue;
      }
      setLatestJob({
        jobId,
        currentStep: progress.currentStep,
        status: progress.status,
        error: progress.error,
        eventId: progress.eventId,
        collectionAddress: progress.collectionAddress,
        eventName: progress.eventName,
        steps: progress.steps,
        updatedAt: new Date().toISOString(),
      });
      advance(Math.min(progress.currentStep, labels.length));
      if (progress.status === "failed") {
        throw new Error(progress.error || "Event creation failed.");
      }
      if (progress.status === "success") {
        if (!progress.collectionAddress) {
          throw new Error("Creation is marked successful but the collection address is missing.");
        }
        setMintReceipt({ collection: progress.collectionAddress, metadata: [] });
        advance(labels.length);
        return `Your event is ready. Ticket collection ${shortAddr(progress.collectionAddress)}.`;
      }
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }

  useEffect(() => {
    let cancelled = false;
    if (!me?.isOrganizer) return;
    const refresh = async () => {
      try {
        const job = await fetchLatestMintJob();
        if (cancelled || !job) return;
        setLatestJob(job);
        if (job.status !== "pending" && job.status !== "running") return;
        if (resumedJob.current === job.jobId) return;
        resumedJob.current = job.jobId;
        setBusy(true);
        const labels = job.steps.length ? job.steps : ["Waiting for event creation"];
        void chain
          .run({
            title: `Creating ${job.eventName || "your event"}`,
            labels,
            doneLabel: "Back to workspace",
            onDone: () => navigate({ to: "/organizer" }),
            task: (advance) => watchMintJob(job.jobId, labels, advance),
          })
          .finally(() => setBusy(false));
      } catch {
        // Keep checking; a temporary disconnect does not change the persisted job state.
      }
    };
    void refresh();
    const interval = setInterval(() => void refresh(), 1500);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me?.isOrganizer]);

  async function onPoster(file: File) {
    const objectUrl = URL.createObjectURL(file);
    setLocalPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return objectUrl;
    });
    setPosterFileName(file.name);
    setUploading(true);
    try {
      const base64 = toBase64(await file.arrayBuffer());
      const res = await uploadPoster({
        data: { filename: file.name, contentType: file.type || "image/jpeg", base64 },
      });
      setPosterUrl(res.url);
      setPosterCid(res.cid);
      toast.success("Poster pinned to IPFS");
    } catch (err) {
      toast.error(err instanceof Error ? friendlyChainError(err) : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      document.getElementById("showNameInput")?.focus();
      toast.error("Please enter a show name.");
      return;
    }
    if (!venue.trim()) {
      document.getElementById("venueInput")?.focus();
      toast.error("Please enter a venue.");
      return;
    }
    if (
      tiers.some(
        (t) =>
          !t.name.trim() ||
          !Number.isFinite(Number(t.face)) ||
          Number(t.face) < 0 ||
          !Number.isFinite(Number(t.supply)) ||
          Number(t.supply) < 1,
      )
    ) {
      toast.error("Please enter a valid tier name, price, and supply (min 1).");
      return;
    }

    setBusy(true);
    const labels = [
      "Pin ticket artwork and details",
      "Create the event vault",
      "Create the ticket marketplace",
      "Link the vault and marketplace",
      "Create the ticket collection",
      "Link the collection",
      ...(config?.devMode && config.demoBank ? ["Register test coins"] : []),
      ...tiers.flatMap((tier) => [
        `Write ${tier.name || "ticket"} metadata`,
        `Mint ${tier.name || "ticket"} supply`,
      ]),
      "Save event and ticket inventory",
    ];
    try {
      const jobId = crypto.randomUUID();
      resumedJob.current = jobId;
      setMintReceipt(null);
      setLatestJob({
        jobId,
        currentStep: 0,
        status: "pending",
        error: null,
        eventId: null,
        collectionAddress: null,
        eventName: name,
        steps: labels,
        updatedAt: new Date().toISOString(),
      });
      void createEvent({
        data: {
          jobId,
          steps: labels,
          name: name.trim(),
          venue: venue.trim(),
          category,
          posterUrl: posterUrl.trim(),
          description,
          startsAt: new Date(startsAt).toISOString(),
          endsAt: new Date(endsAt).toISOString(),
          tiers: tiers.map((t) => ({
            name: t.name,
            faceCents: Math.round(Number(t.face) * 100),
            supply: Number(t.supply),
          })),
        },
      }).catch(() => undefined);
      await chain.run({
        title: "Creating your event",
        labels,
        doneLabel: "Back to workspace",
        onDone: () => navigate({ to: "/organizer" }),
        task: (advance) => watchMintJob(jobId, labels, advance),
      });
    } catch (err) {
      toast.error(friendlyChainError(err));
    } finally {
      setBusy(false);
    }
  }

  if (!me || !me.isOrganizer) {
    return (
      <OrganizerDarkShell>
        <OrganizerAccessGate />
      </OrganizerDarkShell>
    );
  }

  const resolvedPreviewSrc = posterUrl.trim()
    ? resolvePosterUrl(posterUrl, config?.ipfsGateway)
    : localPreviewUrl;

  const isSingleTier = tiers.length === 1;

  return (
    <OrganizerDarkShell>
      <main className="create-event-shell">
        <section className="create-hero-header">
          <h1>Create an event</h1>
          <p>Add the show and the tickets you want to sell.</p>
        </section>

        {latestJob ? (
          <section className="mint-job-banner">
            <div className="mint-job-top">
              <div>
                <div className="mint-job-kicker">Latest event creation</div>
                <div className="mint-job-name">{latestJob.eventName || "Event creation"}</div>
              </div>
              <span
                className={`s-badge ${
                  latestJob.status === "success" || latestJob.status === "done"
                    ? "active"
                    : latestJob.status === "failed"
                      ? "disputed"
                      : "window"
                }`}
              >
                {latestJob.status === "success" || latestJob.status === "done"
                  ? "Success"
                  : latestJob.status === "failed"
                    ? "Failed"
                    : "In progress"}
              </span>
            </div>

            {latestJob.status === "failed" && latestJob.error ? (
              <p className="text-xs text-rose-300 font-mono">{latestJob.error}</p>
            ) : null}

            {latestJob.collectionAddress ? (
              <a
                className="text-xs font-mono text-[#86efac] underline w-fit"
                href={explorerAddress(latestJob.collectionAddress, config?.explorerUrl ?? "")}
                target="_blank"
                rel="noreferrer"
              >
                Collection {shortAddr(latestJob.collectionAddress)} ↗
              </a>
            ) : null}

            {latestJob.status === "pending" || latestJob.status === "running" ? (
              <p className="text-xs text-white/55">
                This task is saved. Reopen this page any time to continue watching its result.
              </p>
            ) : null}
          </section>
        ) : null}

        <form className="create-form-card" onSubmit={(e) => void submit(e)} noValidate>
          <div className="f-group">
            <label className="f-label" htmlFor="showNameInput">
              Show name
            </label>
            <input
              className="f-input"
              id="showNameInput"
              type="text"
              placeholder="e.g. Nebula Synth Live"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="form-grid-2">
            <div className="f-group">
              <label className="f-label" htmlFor="venueInput">
                Venue
              </label>
              <input
                className="f-input"
                id="venueInput"
                type="text"
                placeholder="e.g. Arena 04 · Tokyo"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                required
              />
            </div>

            <div className="f-group">
              <label className="f-label" htmlFor="categorySelect">
                Category
              </label>
              <select
                className="f-select"
                id="categorySelect"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="f-group">
            <div className="f-label-row">
              <label className="f-label" htmlFor="posterUrlInput">
                Poster
              </label>
              <span
                className="help-tip-icon"
                title="Use a public image link or upload artwork. It will appear on the ticket and event page."
              >
                ?
              </span>
            </div>

            <label className={`poster-file-box${uploading ? " is-disabled" : ""}`}>
              <input
                type="file"
                accept="image/*"
                disabled={uploading}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void onPoster(file);
                }}
              />
              <span className="btn-choose-file">Choose File</span>
              <span className={`poster-file-status${posterFileName ? " selected" : ""}`}>
                {uploading ? "Uploading to IPFS…" : posterFileName || "No file chosen"}
              </span>
            </label>

            <span className="f-sub-hint">
              {posterUrl
                ? `${posterCid ? `cid ${posterCid} · ` : ""}${posterUrl}`
                : config?.pinataReady
                  ? "Choose an image or paste a poster link."
                  : "Paste a poster link, or ask an admin to enable uploads."}
            </span>

            <input
              className="f-input"
              id="posterUrlInput"
              type="url"
              value={posterUrl}
              onChange={(e) => setPosterUrl(e.target.value)}
              placeholder="https://... (optional if you already uploaded)"
            />

            {resolvedPreviewSrc ? (
              <div className="poster-preview-strip">
                <img src={resolvedPreviewSrc} alt="Poster Preview" />
                <span className="poster-preview-meta">
                  {posterCid
                    ? `${posterFileName || "Poster"} · Pinned to IPFS (${shortAddr(posterCid)})`
                    : posterFileName
                      ? `${posterFileName} · Uploading to IPFS…`
                      : "External poster URL linked"}
                </span>
              </div>
            ) : null}
          </div>

          <div className="form-grid-2">
            <div className="f-group">
              <label className="f-label" htmlFor="startsAtInput">
                Starts
              </label>
              <input
                className="f-input"
                id="startsAtInput"
                type="datetime-local"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                required
              />
            </div>

            <div className="f-group">
              <label className="f-label" htmlFor="endsAtInput">
                Ends
              </label>
              <input
                className="f-input"
                id="endsAtInput"
                type="datetime-local"
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="f-group">
            <label className="f-label" htmlFor="descriptionInput">
              Description
            </label>
            <textarea
              className="f-textarea"
              id="descriptionInput"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your show, doors open schedule, and admission notes..."
            />
          </div>

          <div className="ticket-types-section">
            <div className="ticket-types-header">
              <label className="f-label">Ticket types</label>
              <button
                type="button"
                className="btn-add-tier"
                onClick={() =>
                  setTiers((t) => [
                    ...t,
                    {
                      name: t.length === 1 ? "VIP Pass" : `Tier #${t.length + 1}`,
                      face: "80.00",
                      supply: "10",
                    },
                  ])
                }
              >
                Add tier
              </button>
            </div>

            <div className="tiers-container">
              {tiers.map((tier, idx) => (
                <div
                  key={idx}
                  className={`tier-row-card${isSingleTier ? " single-tier" : ""}`}
                >
                  <div className="tier-input-wrap">
                    <input
                      className="f-input"
                      type="text"
                      value={tier.name}
                      onChange={(e) =>
                        setTiers((rows) =>
                          rows.map((r, i) => (i === idx ? { ...r, name: e.target.value } : r)),
                        )
                      }
                      placeholder="Tier name"
                    />
                  </div>

                  <div className="tier-input-wrap mono">
                    <input
                      className="f-input"
                      type="number"
                      step="0.01"
                      min="0"
                      value={tier.face}
                      onChange={(e) =>
                        setTiers((rows) =>
                          rows.map((r, i) => (i === idx ? { ...r, face: e.target.value } : r)),
                        )
                      }
                      placeholder="0.00"
                    />
                    <span className="tier-unit-suffix">{symbol}</span>
                  </div>

                  <div className="tier-input-wrap mono">
                    <input
                      className="f-input"
                      type="number"
                      step="1"
                      min="1"
                      value={tier.supply}
                      onChange={(e) =>
                        setTiers((rows) =>
                          rows.map((r, i) => (i === idx ? { ...r, supply: e.target.value } : r)),
                        )
                      }
                      placeholder="Qty"
                    />
                    <span className="tier-unit-suffix">passes</span>
                  </div>

                  {isSingleTier ? null : (
                    <button
                      type="button"
                      className="btn-remove-tier"
                      title="Remove tier"
                      onClick={() =>
                        setTiers((rows) => rows.filter((_, i) => i !== idx))
                      }
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="btn-create-event"
            disabled={busy || uploading}
          >
            {busy ? "Creating event…" : uploading ? "Uploading poster…" : "Create event"}
          </button>
        </form>

        <ChainDialog
          {...chain}
          onClose={chain.close}
          explorerUrl={config?.explorerUrl ?? ""}
          successDetails={
            mintReceipt ? (
              <div className="mt-3 grid gap-1 text-xs text-white/65">
                <a
                  className="text-[#86efac] underline"
                  href={explorerAddress(mintReceipt.collection, config?.explorerUrl ?? "")}
                  target="_blank"
                  rel="noreferrer"
                >
                  Collection {shortAddr(mintReceipt.collection)}
                </a>
                {mintReceipt.metadata[0] ? (
                  <a
                    className="text-[#86efac] underline"
                    href={gatewayUrl(mintReceipt.metadata[0].tokenUri, config?.ipfsGateway)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open ticket details · token #{mintReceipt.metadata[0].tokenId}
                  </a>
                ) : null}
                <span>
                  Explorer images can take time to appear. Open the details to check the JSON and
                  image.
                </span>
              </div>
            ) : null
          }
        />
      </main>
    </OrganizerDarkShell>
  );
}
