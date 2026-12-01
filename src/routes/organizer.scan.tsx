import { createFileRoute } from "@tanstack/react-router";
import jsQR from "jsqr";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { OrganizerAccessGate, OrganizerDarkShell } from "@/components/organizer-dark-shell";
import { useSession } from "@/components/session";
import { ChainDialog, useChainRun } from "@/components/tx-dialog";
import { scanCheckIn } from "@/lib/api";
import { friendlyChainError } from "@/lib/chain-errors";

export const Route = createFileRoute("/organizer/scan")({ component: ScanPage });

type CamState = "ready" | "active" | "blocked" | "unavailable";

function ScanPage() {
  const { me, config } = useSession();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const deadRef = useRef<boolean>(false);

  const [camState, setCamState] = useState<CamState>("ready");
  const [manual, setManual] = useState("");
  const [lastScan, setLastScan] = useState<{
    status: "ok" | "deny" | "idle";
    msg: string;
    tokenId?: string;
    event?: string;
    time?: string;
  }>({ status: "idle", msg: "Awaiting visitor gate pass QR..." });
  const [busy, setBusy] = useState(false);
  const chain = useChainRun();
  const lock = useRef(false);
  const { run: runChain } = chain;

  const submit = useCallback(
    async (payload: string) => {
      if (lock.current) return;
      lock.current = true;
      setBusy(true);
      try {
        await runChain({
          title: "Verify & check in ticket",
          labels: ["Decrypt & verify HMAC", "Broadcast on-chain checkIn", "Save admission record"],
          task: async (advance) => {
            advance(1);
            const res = await scanCheckIn({ data: { payload } });
            advance(2);
            setLastScan({
              status: "ok",
              tokenId: String(res.tokenId),
              event: res.eventName,
              msg: `ADMITTED · Token #${res.tokenId} · ${res.eventName}`,
              time: new Date().toLocaleTimeString(),
            });
            setManual("");
            toast.success(`Entry granted: Token #${res.tokenId}`);
            return `Entry confirmed for ticket #${res.tokenId}.`;
          },
          retry: () => void submit(payload),
          onError: (e) => {
            const msg = friendlyChainError(e);
            setLastScan({
              status: "deny",
              msg: `DENIED · ${msg}`,
              time: new Date().toLocaleTimeString(),
            });
            toast.error(msg);
          },
        });
      } finally {
        setBusy(false);
        setTimeout(() => {
          lock.current = false;
        }, 1200);
      }
    },
    [runChain],
  );

  const submitRef = useRef(submit);
  submitRef.current = submit;

  const stopCamera = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCamState("ready");
  }, []);

  const startCamera = useCallback(async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCamState("unavailable");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      if (deadRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) return;
      video.srcObject = stream;
      await video.play();
      setCamState("active");

      const tick = () => {
        if (deadRef.current || !streamRef.current) return;
        const canvas = canvasRef.current;
        if (video && canvas && video.readyState >= 2) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(video, 0, 0);
            const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(img.data, img.width, img.height);
            if (code?.data.startsWith("CT1.")) void submitRef.current(code.data);
          }
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setCamState("blocked");
    }
  }, []);

  useEffect(() => {
    deadRef.current = false;
    if (me?.isOrganizer || me?.isAdmin) {
      void startCamera();
    }
    return () => {
      deadRef.current = true;
      stopCamera();
    };
  }, [me?.isOrganizer, me?.isAdmin, startCamera, stopCamera]);

  if (!me || (!me.isOrganizer && !me.isAdmin)) {
    return (
      <OrganizerDarkShell>
        <OrganizerAccessGate allowAdmin />
      </OrganizerDarkShell>
    );
  }

  const camStatusLabel =
    camState === "active"
      ? "● LIVE OPTICAL STREAM ACTIVE"
      : camState === "blocked"
        ? "● CAMERA BLOCKED · USE MANUAL PAYLOAD"
        : camState === "unavailable"
          ? "● CAMERA UNAVAILABLE · USE FALLBACK"
          : "● OPTICAL SENSOR READY";

  const verdictCardClass =
    lastScan.status === "ok"
      ? "verdict-card granted"
      : lastScan.status === "deny"
        ? "verdict-card denied"
        : "verdict-card";

  return (
    <OrganizerDarkShell>
      <main className="gate-shell">
        <section className="gate-hero-header">
          <h1>Gate Turnstile Scanner</h1>
          <p>
            Camera auto-decodes rotating HMAC-SHA256 entry barcodes and verifies on-chain ownership
            in real-time.
          </p>
        </section>

        <section className="gate-workspace-grid">
          <div className="scanner-viewport-card">
            <video
              ref={videoRef}
              className={`scanner-video-feed${camState === "active" ? " active" : ""}`}
              playsInline
              muted
            />
            <canvas ref={canvasRef} className="hidden" />

            <div className="reticle-frame">
              <div className="reticle-inner-box" />
              <span className="reticle-corner tl" />
              <span className="reticle-corner tr" />
              <span className="reticle-corner bl" />
              <span className="reticle-corner br" />
              <div className="laser-scan-beam" />
            </div>

            <div className="scanner-hud-bottom">
              <span className="cam-status-tag">{camStatusLabel}</span>
              <button
                type="button"
                className="btn-toggle-cam"
                onClick={() => {
                  if (camState === "active") stopCamera();
                  else void startCamera();
                }}
              >
                {camState === "active" ? "Stop Camera" : "Enable Camera"}
              </button>
            </div>
          </div>

          <div className="gate-right-col">
            <div className={verdictCardClass}>
              <div className="verdict-kicker-row">
                <div className="verdict-kicker">VERIFICATION VERDICT</div>
                {lastScan.time ? <span className="verdict-time">{lastScan.time}</span> : null}
              </div>

              <div className="verdict-body-row">
                <div className="verdict-icon-box">
                  {lastScan.status === "ok" ? (
                    <svg viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                  ) : lastScan.status === "deny" ? (
                    <svg viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
                      <circle cx="12" cy="13" r="3" />
                    </svg>
                  )}
                </div>

                <div>
                  <div className="verdict-headline">
                    {lastScan.status === "ok"
                      ? "ACCESS GRANTED"
                      : lastScan.status === "deny"
                        ? "ENTRY DENIED"
                        : "SCANNER STANDBY"}
                  </div>
                  <div className="verdict-subtext">{lastScan.msg}</div>
                </div>
              </div>
            </div>

            <div className="manual-fallback-card">
              <div className="manual-header-row">
                <div className="manual-title-grp">
                  <svg viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
                    <rect width="5" height="5" x="3" y="3" rx="1" />
                    <rect width="5" height="5" x="16" y="3" rx="1" />
                    <rect width="5" height="5" x="3" y="16" rx="1" />
                    <path d="M21 16h-3a2 2 0 0 0-2 2v3" />
                    <path d="M21 21v.01" />
                    <path d="M12 7v3a2 2 0 0 1-2 2H7" />
                    <path d="M3 12h.01" />
                    <path d="M12 3h.01" />
                    <path d="M12 16v.01" />
                    <path d="M16 12h1" />
                    <path d="M21 12v.01" />
                    <path d="M12 21v-1" />
                  </svg>
                  <span>Manual Payload Fallback</span>
                </div>
              </div>

              <p className="manual-desc-text">
                If camera access is blocked in this browser, manually paste the visitor&apos;s
                dynamic payload below:
              </p>

              <form
                className="manual-fallback-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (manual.trim()) void submit(manual.trim());
                }}
              >
                <input
                  className="payload-input"
                  type="text"
                  value={manual}
                  onChange={(e) => setManual(e.target.value)}
                  placeholder="CT1.ticketId.bucket.hmacSignature"
                  autoComplete="off"
                  spellCheck={false}
                />

                <button
                  type="submit"
                  className="btn-checkin-pass"
                  disabled={busy || !manual.trim()}
                >
                  {busy ? "Verifying On-Chain…" : "Check In Pass"}
                </button>
              </form>
            </div>
          </div>
        </section>

        <ChainDialog
          {...chain}
          onClose={chain.close}
          explorerUrl={config?.explorerUrl ?? ""}
        />
      </main>
    </OrganizerDarkShell>
  );
}
