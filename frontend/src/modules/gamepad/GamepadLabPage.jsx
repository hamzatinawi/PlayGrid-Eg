import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Award,
  CheckCircle2,
  Cpu,
  Gamepad2,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Vibrate,
  AlertTriangle,
} from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import DualSenseSVG from './DualSenseSVG';
import StickRadarPlot from './StickRadarPlot';
import CertificateModal from './CertificateModal';
import StatusBadge from '../../components/StatusBadge';

const BUTTON_LABELS = [
  'Cross (✕)',
  'Circle (◯)',
  'Square (▢)',
  'Triangle (△)',
  'L1',
  'R1',
  'L2',
  'R2',
  'Create',
  'Options',
  'L3',
  'R3',
  'D-Up',
  'D-Down',
  'D-Left',
  'D-Right',
];

export default function GamepadLabPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  // Hardware / Simulation State
  const [simMode, setSimMode] = useState(false);
  const [simPreset, setSimPreset] = useState('healthy'); // 'healthy' | 'faulty'
  const [connectedPadName, setConnectedPadName] = useState('');
  const [pollingHz, setPollingHz] = useState(0);
  const [axes, setAxes] = useState([0, 0, 0, 0]);
  const [buttons, setButtons] = useState(Array(18).fill({ pressed: false, value: 0 }));
  const [testedSet, setTestedSet] = useState(new Set());
  const [l2Peak, setL2Peak] = useState(0);
  const [r2Peak, setR2Peak] = useState(0);
  const [rumbling, setRumbling] = useState(false);

  // 3-Second Stick Drift Calibration State
  const [driftTesting, setDriftTesting] = useState(false);
  const [driftProgress, setDriftProgress] = useState(0);
  const [leftDriftResult, setLeftDriftResult] = useState(null);
  const [rightDriftResult, setRightDriftResult] = useState(null);

  // Vault linking + Certificate Issuance
  const [myDevices, setMyDevices] = useState([]);
  const [linkedSerial, setLinkedSerial] = useState('');
  const [issuing, setIssuing] = useState(false);
  const [issuedCert, setIssuedCert] = useState(null);
  const [myCerts, setMyCerts] = useState([]);

  const driftSamplesRef = useRef({ left: [], right: [], active: false });
  const frameTimesRef = useRef([]);

  // Fetch user's vault devices & past certificates
  useEffect(() => {
    if (!user) return;
    api
      .get('/vault/my-devices')
      .then((res) => setMyDevices(res.data || []))
      .catch(() => {});
    api
      .get('/gamepad/my-certificates')
      .then((res) => setMyCerts(res.data || []))
      .catch(() => {});
  }, [user]);

  // Real Web Gamepad API & Simulation Loop
  useEffect(() => {
    let rafId;

    const handleConnect = (e) => {
      setConnectedPadName(e.gamepad.id);
      showToast(`Controller connected: ${e.gamepad.id}`, 'success');
    };
    const handleDisconnect = () => {
      setConnectedPadName('');
      showToast('Physical controller disconnected.', 'warning');
    };

    window.addEventListener('gamepadconnected', handleConnect);
    window.addEventListener('gamepaddisconnected', handleDisconnect);

    const startTime = performance.now();

    const tick = (now) => {
      // Calculate polling FPS/Hz
      frameTimesRef.current.push(now);
      while (frameTimesRef.current.length > 0 && now - frameTimesRef.current[0] > 1000) {
        frameTimesRef.current.shift();
      }
      if (frameTimesRef.current.length > 1) {
        setPollingHz(frameTimesRef.current.length);
      }

      if (simMode) {
        const t = (now - startTime) / 1000;
        const simName =
          simPreset === 'healthy'
            ? 'DualSense Wireless Controller [SIM: Grade A]'
            : 'DualSense Wireless Controller [SIM: Severe Drift]';
        setConnectedPadName(simName);

        // Simulated stick vectors
        const lx =
          simPreset === 'healthy'
            ? Math.sin(t * 2.1) * 0.011
            : Math.sin(t * 3.0) * 0.018;
        const ly =
          simPreset === 'healthy'
            ? Math.cos(t * 1.7) * 0.009
            : Math.cos(t * 2.6) * 0.015;
        const rx =
          simPreset === 'healthy'
            ? Math.cos(t * 2.3) * 0.014
            : 0.125 + Math.sin(t * 4.5) * 0.025;
        const ry =
          simPreset === 'healthy'
            ? Math.sin(t * 1.9) * 0.012
            : -0.075 + Math.cos(t * 4.2) * 0.02;

        const nextAxes = [lx, ly, rx, ry];
        setAxes(nextAxes);

        // Sweep simulated buttons & triggers smoothly
        const activeBtnIndex = Math.floor(t * 5) % 16;
        const l2Val = Math.abs(Math.sin(t * 1.6));
        const r2MaxScale = simPreset === 'healthy' ? 1.0 : 0.68;
        const r2Val = Math.abs(Math.cos(t * 1.6)) * r2MaxScale;

        const simButtons = Array.from({ length: 18 }, (_, i) => {
          if (i === 6) return { pressed: l2Val > 0.2, value: l2Val };
          if (i === 7) return { pressed: r2Val > 0.2, value: r2Val };
          return { pressed: i === activeBtnIndex, value: i === activeBtnIndex ? 1 : 0 };
        });
        setButtons(simButtons);
        setTestedSet((prev) => {
          if (prev.size === 16) return prev;
          const next = new Set(prev);
          next.add(activeBtnIndex);
          return next;
        });
        setL2Peak((p) => Math.max(p, Math.round(l2Val * 100)));
        setR2Peak((p) => Math.max(p, Math.round(r2Val * 100)));

        if (driftSamplesRef.current.active) {
          driftSamplesRef.current.left.push(Math.sqrt(lx * lx + ly * ly) * 100);
          driftSamplesRef.current.right.push(Math.sqrt(rx * rx + ry * ry) * 100);
        }
      } else {
        const pads = navigator.getGamepads ? navigator.getGamepads() : [];
        const pad = Array.from(pads).find((p) => p && p.connected);
        if (pad) {
          setConnectedPadName(pad.id);
          const nextAxes = [
            pad.axes[0] || 0,
            pad.axes[1] || 0,
            pad.axes[2] || 0,
            pad.axes[3] || 0,
          ];
          setAxes(nextAxes);
          const mappedButtons = pad.buttons.map((b) => ({ pressed: b.pressed, value: b.value }));
          setButtons(mappedButtons);

          const newlyPressed = [];
          for (let i = 0; i < Math.min(16, mappedButtons.length); i++) {
            if (mappedButtons[i].pressed || mappedButtons[i].value > 0.25) {
              newlyPressed.push(i);
            }
          }
          if (newlyPressed.length > 0) {
            setTestedSet((prev) => {
              let changed = false;
              const next = new Set(prev);
              for (const idx of newlyPressed) {
                if (!next.has(idx)) {
                  next.add(idx);
                  changed = true;
                }
              }
              return changed ? next : prev;
            });
          }

          const l2 = Math.round((mappedButtons[6]?.value || 0) * 100);
          const r2 = Math.round((mappedButtons[7]?.value || 0) * 100);
          setL2Peak((p) => Math.max(p, l2));
          setR2Peak((p) => Math.max(p, r2));

          if (driftSamplesRef.current.active) {
            const [lx, ly, rx, ry] = nextAxes;
            driftSamplesRef.current.left.push(Math.sqrt(lx * lx + ly * ly) * 100);
            driftSamplesRef.current.right.push(Math.sqrt(rx * rx + ry * ry) * 100);
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('gamepadconnected', handleConnect);
      window.removeEventListener('gamepaddisconnected', handleDisconnect);
    };
  }, [simMode, simPreset, showToast]);

  const runDriftTest = () => {
    if (!connectedPadName && !simMode) {
      showToast('Connect a physical controller or enable Simulation Mode first.', 'warning');
      return;
    }
    driftSamplesRef.current = { left: [], right: [], active: true };
    setDriftTesting(true);
    setDriftProgress(0);

    const start = Date.now();
    const duration = 3000;
    const interval = setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setDriftProgress(pct);
      if (elapsed >= duration) {
        clearInterval(interval);
        driftSamplesRef.current.active = false;
        setDriftTesting(false);
        const lSamples = driftSamplesRef.current.left;
        const rSamples = driftSamplesRef.current.right;
        const avgL = lSamples.length
          ? lSamples.reduce((a, b) => a + b, 0) / lSamples.length
          : 0;
        const avgR = rSamples.length
          ? rSamples.reduce((a, b) => a + b, 0) / rSamples.length
          : 0;
        setLeftDriftResult(Number(avgL.toFixed(2)));
        setRightDriftResult(Number(avgR.toFixed(2)));
        showToast(
          `Calibration complete! L: ${avgL.toFixed(2)}% | R: ${avgR.toFixed(2)}%`,
          Math.max(avgL, avgR) > 10 ? 'error' : 'success'
        );
      }
    }, 60);
  };

  const triggerRumble = async () => {
    setRumbling(true);
    setTimeout(() => setRumbling(false), 450);

    if (simMode) {
      showToast('Dual-Rumble haptic pulse simulated (Strong: 80%, Weak: 50%).', 'info');
      return;
    }

    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = Array.from(pads).find((p) => p && p.connected);
    if (pad?.vibrationActuator?.playEffect) {
      try {
        await pad.vibrationActuator.playEffect('dual-rumble', {
          startDelay: 0,
          duration: 400,
          strongMagnitude: 0.8,
          weakMagnitude: 0.5,
        });
        showToast('Dual-rumble vibration actuator triggered!', 'success');
      } catch {
        showToast('Vibration effect unsupported by this browser/driver.', 'warning');
      }
    } else {
      showToast('No hardware vibration actuator detected on current controller.', 'warning');
    }
  };

  const resetSession = () => {
    setTestedSet(new Set());
    setL2Peak(0);
    setR2Peak(0);
    setLeftDriftResult(null);
    setRightDriftResult(null);
  };

  const handleIssueCertificate = async () => {
    if (!user) {
      showToast('Please sign in first to issue and persist an official certificate.', 'warning');
      return;
    }
    if (!connectedPadName && !simMode) {
      showToast('Connect a controller or turn on Simulation Mode first.', 'warning');
      return;
    }

    const effectiveLeftDrift =
      leftDriftResult !== null
        ? leftDriftResult
        : Number((Math.sqrt(axes[0] ** 2 + axes[1] ** 2) * 100).toFixed(2));
    const effectiveRightDrift =
      rightDriftResult !== null
        ? rightDriftResult
        : Number((Math.sqrt(axes[2] ** 2 + axes[3] ** 2) * 100).toFixed(2));

    setIssuing(true);
    try {
      const { data } = await api.post('/gamepad/certificates', {
        controller_name: connectedPadName || 'DualSense Wireless Controller',
        connection_type: simMode ? 'PlayGrid Simulation Engine' : 'Web Gamepad API',
        left_drift_pct: effectiveLeftDrift,
        right_drift_pct: effectiveRightDrift,
        l2_max_pressure: l2Peak,
        r2_max_pressure: r2Peak,
        buttons_tested_count: testedSet.size,
        total_buttons_count: 16,
        polling_rate_hz: pollingHz || 60,
        is_simulated: simMode,
        linked_serial_number: linkedSerial || null,
        telemetry_json: {
          tested_buttons: Array.from(testedSet).map((i) => BUTTON_LABELS[i]),
          preset: simMode ? simPreset : 'physical',
        },
      });
      setIssuedCert(data);
      setMyCerts((prev) => [data, ...prev]);
      showToast(`Certificate ${data.cert_code} issued (Grade ${data.health_grade})!`, 'success');
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to issue certificate.', 'error');
    } finally {
      setIssuing(false);
    }
  };

  const l2Current = Math.round((buttons[6]?.value || 0) * 100);
  const r2Current = Math.round((buttons[7]?.value || 0) * 100);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header + Simulation Toggle */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-6 rounded-2xl bg-[#111827]/90 border border-slate-800 shadow-xl">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-semibold mb-2">
            <Cpu className="w-3.5 h-3.5" />
            Web Gamepad API · 60Hz+ Real-Time Telemetry
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Live Gamepad Hardware Diagnostics Lab
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Inspect analog stick drift, trigger pressure, button actuation, and issue QR-verifiable certificates linked to your Serial Vault.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              const next = !simMode;
              setSimMode(next);
              resetSession();
              if (!next) setConnectedPadName('');
            }}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
              simMode
                ? 'bg-violet-500/20 border-violet-400 text-violet-200 shadow-[0_0_20px_rgba(139,92,246,0.25)]'
                : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-cyan-500/50'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Simulation Mode: {simMode ? 'ON' : 'OFF'}
          </button>

          {simMode && (
            <div className="inline-flex rounded-xl bg-slate-900 p-1 border border-slate-700">
              <button
                type="button"
                onClick={() => {
                  setSimPreset('healthy');
                  resetSession();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  simPreset === 'healthy'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Healthy DualSense (A)
              </button>
              <button
                type="button"
                onClick={() => {
                  setSimPreset('faulty');
                  resetSession();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  simPreset === 'faulty'
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Severe Stick Drift (FAIL)
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Status Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-[#111827] border border-slate-800">
          <p className="text-xs text-slate-400">Device Connection</p>
          <p className="text-sm font-semibold text-white mt-1 truncate">
            {connectedPadName || 'Waiting for USB / Bluetooth gamepad…'}
          </p>
        </div>
        <div className="p-4 rounded-xl bg-[#111827] border border-slate-800">
          <p className="text-xs text-slate-400">Sampling Rate</p>
          <p className="text-lg font-mono font-bold text-cyan-300 mt-1">{pollingHz} Hz</p>
        </div>
        <div className="p-4 rounded-xl bg-[#111827] border border-slate-800">
          <p className="text-xs text-slate-400">Buttons Verified</p>
          <p className="text-lg font-mono font-bold text-emerald-300 mt-1">
            {testedSet.size} / 16
          </p>
        </div>
        <div className="p-4 rounded-xl bg-[#111827] border border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400">Haptic Motors</p>
            <p className="text-sm font-semibold text-slate-200 mt-1">Dual-Rumble Test</p>
          </div>
          <button
            type="button"
            onClick={triggerRumble}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/25 text-xs font-semibold"
          >
            <Vibrate className="w-4 h-4" />
            Rumble
          </button>
        </div>
      </div>

      {/* Main Diagnostics Grid */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left Column: DualSense SVG + Trigger Pressure */}
        <div className="lg:col-span-7 space-y-6">
          <div className="p-6 rounded-2xl bg-[#111827]/95 border border-slate-800">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Gamepad2 className="w-5 h-5 text-cyan-400" />
                Interactive Controller Telemetry
              </h2>
              <button
                type="button"
                onClick={resetSession}
                className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Session
              </button>
            </div>

            {!connectedPadName && !simMode && (
              <div className="mb-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
                Plug in a PS5/PS4/Xbox controller and press any button, or click <strong>Simulation Mode</strong> above to test live presets immediately.
              </div>
            )}

            <DualSenseSVG buttons={buttons} axes={axes} rumbling={rumbling} />

            {/* L2 / R2 Analog Trigger Pressure Meters */}
            <div className="mt-6 grid sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl bg-[#090d16] border border-slate-800">
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="font-semibold text-slate-300">L2 Analog Trigger</span>
                  <span className="font-mono text-cyan-300">
                    {l2Current}% (Peak {l2Peak}%)
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-500 to-cyan-300 transition-all duration-75"
                    style={{ width: `${l2Current}%` }}
                  />
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#090d16] border border-slate-800">
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="font-semibold text-slate-300">R2 Analog Trigger</span>
                  <span className="font-mono text-violet-300">
                    {r2Current}% (Peak {r2Peak}%)
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-violet-500 to-fuchsia-400 transition-all duration-75"
                    style={{ width: `${r2Current}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 16-Button Verification Checklist */}
          <div className="p-5 rounded-2xl bg-[#111827]/95 border border-slate-800">
            <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Button Actuation Matrix ({testedSet.size}/16 Verified)
            </h3>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {BUTTON_LABELS.map((label, idx) => {
                const tested = testedSet.has(idx);
                return (
                  <div
                    key={label}
                    className={`px-2 py-2 rounded-lg border text-center text-[11px] font-medium transition-all ${
                      tested
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                        : 'bg-[#090d16] border-slate-800 text-slate-500'
                    }`}
                  >
                    {label}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Stick Drift Radar + Calibration + Certificate Issuance */}
        <div className="lg:col-span-5 space-y-6">
          <div className="p-6 rounded-2xl bg-[#111827]/95 border border-slate-800 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Activity className="w-5 h-5 text-violet-400" />
                Stick Drift Radar &amp; Calibration
              </h2>
              <span className="text-[11px] font-mono text-slate-400">&le;5% SAFE · &gt;10% FAIL</span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <StickRadarPlot
                label="Left Stick"
                x={axes[0]}
                y={axes[1]}
                measuredDriftPct={leftDriftResult}
              />
              <StickRadarPlot
                label="Right Stick"
                x={axes[2]}
                y={axes[3]}
                measuredDriftPct={rightDriftResult}
              />
            </div>

            <button
              type="button"
              onClick={runDriftTest}
              disabled={driftTesting}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-cyan-500/40 text-sm font-semibold text-cyan-200 transition-all disabled:opacity-60"
            >
              <Play className="w-4 h-4" />
              {driftTesting
                ? `Sampling Resting Vectors… ${driftProgress}%`
                : 'Run 3-Second Stick Drift Test'}
            </button>

            {driftTesting && (
              <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-violet-500 transition-all duration-75"
                  style={{ width: `${driftProgress}%` }}
                />
              </div>
            )}
          </div>

          {/* Issue Official Hardware Certificate Card */}
          <div className="p-6 rounded-2xl bg-gradient-to-br from-[#111827] to-[#0f172a] border border-cyan-500/30 space-y-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-cyan-400" />
              Issue Official Hardware Certificate
            </h2>
            <p className="text-xs text-slate-400">
              Generates a SHA-256 signed diagnostic report with a public QR verification link. Optionally link it directly to your Console Serial Vault device.
            </p>

            {user ? (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Link to Owned Serial Vault Device (Optional)
                  </label>
                  <select
                    value={linkedSerial}
                    onChange={(e) => setLinkedSerial(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#090d16] border border-slate-700 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                  >
                    <option value="">Standalone Controller Certificate (No Vault Link)</option>
                    {myDevices.map((d) => (
                      <option key={d.id} value={d.serial_number}>
                        {d.serial_number} — {d.model_name}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleIssueCertificate}
                  disabled={issuing}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-white text-sm font-bold shadow-lg transition-all disabled:opacity-60"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {issuing ? 'Signing & Issuing Certificate…' : 'Issue Official Hardware Certificate'}
                </button>
              </>
            ) : (
              <div className="p-4 rounded-xl bg-[#090d16] border border-slate-800 text-xs text-slate-300 flex items-center justify-between gap-3">
                <span>Sign in to save certificates &amp; link to Serial Vault.</span>
                <Link
                  to="/login"
                  className="px-3 py-1.5 rounded-lg bg-cyan-500 text-slate-950 font-semibold shrink-0"
                >
                  Sign In
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Certificates Issued by User */}
      {user && myCerts.length > 0 && (
        <div className="p-6 rounded-2xl bg-[#111827] border border-slate-800">
          <h3 className="text-base font-bold text-white mb-4">My Issued Hardware Certificates</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {myCerts.map((cert) => (
              <div
                key={cert.id}
                className="p-4 rounded-xl bg-[#090d16] border border-slate-800 hover:border-cyan-500/40 transition-colors flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs text-cyan-400 font-bold">{cert.cert_code}</p>
                    <p className="text-sm font-semibold text-white mt-0.5 line-clamp-1">
                      {cert.controller_name}
                    </p>
                  </div>
                  <StatusBadge status={cert.health_grade} />
                </div>
                <div className="text-xs text-slate-400 font-mono flex justify-between">
                  <span>Score: {cert.health_score}/100</span>
                  <span>Drift: {Math.max(cert.left_drift_pct, cert.right_drift_pct)}%</span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                  <button
                    type="button"
                    onClick={() => setIssuedCert(cert)}
                    className="text-xs text-cyan-300 hover:text-cyan-200 font-medium"
                  >
                    Open QR Modal
                  </button>
                  <Link
                    to={`/verify-cert/${cert.cert_code}`}
                    className="text-xs text-violet-300 hover:text-violet-200 font-medium"
                  >
                    Public Verify &rarr;
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <CertificateModal certificate={issuedCert} onClose={() => setIssuedCert(null)} />
    </div>
  );
}
