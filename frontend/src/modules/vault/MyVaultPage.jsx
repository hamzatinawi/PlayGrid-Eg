import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  KeyRound,
  Plus,
  Shield,
  ShieldCheck,
  Wrench,
  X,
} from 'lucide-react';
import api from '../../api/client';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import CopyHashChip from '../../components/CopyHashChip';
import { VaultOrdersHubBar } from '../../components/HubSubNav';

function WishlistAlerts() {
  const { language } = useSettings();
  const isAr = language === 'ar';
  const [alerts, setAlerts] = useState([]);
  useEffect(() => {
    api
      .get('/wishlist/alerts')
      .then((res) => setAlerts(res.data || []))
      .catch(() => {});
  }, []);
  if (alerts.length === 0) return null;
  return (
    <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/60 to-[#111827] border border-emerald-500/40 space-y-2.5">
      <p className="text-xs font-bold text-emerald-200">
        {isAr ? `تنبيهات انخفاض الأسعار في مفضلتك (${alerts.length})` : `Wishlist Price-Drop Alerts (${alerts.length})`}
      </p>
      {alerts.map((a) => (
        <Link
          key={a.id}
          to={`/store/${a.product_id}`}
          className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[#090d16] border border-slate-800 hover:border-emerald-500/50"
        >
          <span className="text-xs text-white font-semibold truncate">{a.product?.title}</span>
          <span className="text-[11px] font-mono text-emerald-300 shrink-0">
            {Number(a.price_at_add_egp).toLocaleString()} → {Number(a.current_price_egp).toLocaleString()} EGP (-{a.price_drop_pct}%)
          </span>
        </Link>
      ))}
    </div>
  );
}

export default function MyVaultPage() {
  const { language } = useSettings();
  const isAr = language === 'ar';
  const { showToast } = useToast();
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showRegister, setShowRegister] = useState(false);
  const [regForm, setRegForm] = useState({
    serial_number: '',
    device_type: 'PS5',
    model_name: 'PlayStation 5 Slim Disc Edition 1TB',
    purchase_date: '2025-11-01',
    warranty_expiry: '2026-11-01',
  });

  const [maintDevice, setMaintDevice] = useState(null);
  const [maintForm, setMaintForm] = useState({
    service_type: 'Thermal Paste & Dust Cleaning',
    technician_notes: 'Authorized service bench check completed.',
    cost_egp: 500,
  });

  const [stolenDevice, setStolenDevice] = useState(null);
  const [stolenForm, setStolenForm] = useState({
    incident_notes: '',
    police_report_ref: '',
  });

  const [transferDevice, setTransferDevice] = useState(null);
  const [buyerEmail, setBuyerEmail] = useState('omar@playgrid.eg');
  const [transferOtpInfo, setTransferOtpInfo] = useState(null);
  const [otpInput, setOtpInput] = useState('');

  const fetchDevices = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/vault/my-devices');
      setDevices(data || []);
    } catch {
      showToast('Failed to load your Serial Vault devices.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchDevices();
  }, [fetchDevices]);

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      await api.post('/vault/register', regForm);
      showToast(`Serial ${regForm.serial_number.toUpperCase()} registered & hashed!`, 'success');
      setShowRegister(false);
      setRegForm({ ...regForm, serial_number: '' });
      fetchDevices();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Registration failed.', 'error');
    }
  };

  const handleMaintenance = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/vault/${encodeURIComponent(maintDevice.serial_number)}/maintenance`, {
        ...maintForm,
        cost_egp: Number(maintForm.cost_egp || 0),
      });
      showToast('Maintenance event appended to SHA-256 chain.', 'success');
      setMaintDevice(null);
      fetchDevices();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to add maintenance log.', 'error');
    }
  };

  const handleReportStolen = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/vault/${encodeURIComponent(stolenDevice.serial_number)}/report-stolen`, stolenForm);
      showToast(`Alert active: ${stolenDevice.serial_number} marked STOLEN.`, 'warning');
      setStolenDevice(null);
      setStolenForm({ incident_notes: '', police_report_ref: '' });
      fetchDevices();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to flag stolen.', 'error');
    }
  };

  const handleRecover = async (serial) => {
    try {
      await api.post(`/vault/${encodeURIComponent(serial)}/recover`, {
        resolution_notes: 'Recovered and verified by owner.',
      });
      showToast(`${serial} restored to VERIFIED CLEAN status.`, 'success');
      fetchDevices();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to recover device.', 'error');
    }
  };

  const handleInitiateTransfer = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post(
        `/vault/${encodeURIComponent(transferDevice.serial_number)}/transfer/initiate`,
        { buyer_email: buyerEmail }
      );
      setTransferOtpInfo(data);
      setOtpInput(data.demo_otp);
      showToast(`OTP generated for demo: ${data.demo_otp}`, 'info', 9000);
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to initiate transfer.', 'error');
    }
  };

  const handleConfirmTransfer = async (e) => {
    e.preventDefault();
    try {
      await api.post(
        `/vault/${encodeURIComponent(transferDevice.serial_number)}/transfer/confirm`,
        { otp_code: otpInput }
      );
      showToast(`Ownership of ${transferDevice.serial_number} transferred securely!`, 'success');
      setTransferDevice(null);
      setTransferOtpInfo(null);
      setOtpInput('');
      fetchDevices();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Invalid or expired OTP.', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5">
      <VaultOrdersHubBar />
      <WishlistAlerts />
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-[#0f1522]/90 border border-white/[0.08]">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2.5">
            <Shield className="w-6 h-6 text-cyan-400" />
            {isAr ? 'خزنة أجهزتي المشفرة (Serial Vault)' : 'My Console Serial Vault'}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            {isAr
              ? 'إدارة أجهزة PlayStation المسجلة، وسجلات الصيانة، ونقل الملكية الآمن عبر كود OTP من 6 أرقام.'
              : 'Manage your registered PlayStation/Xbox hardware passports, service logs, and 6-digit OTP ownership transfers.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowRegister(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 text-white text-sm font-semibold shadow-lg"
        >
          <Plus className="w-4 h-4" />
          Register New Hardware
        </button>
      </div>

      {loading ? (
        <div className="p-10 text-center text-slate-400 text-sm">Loading your Serial Vault…</div>
      ) : devices.length === 0 ? (
        <div className="p-12 rounded-2xl bg-[#111827] border border-slate-800 text-center space-y-3">
          <p className="text-lg font-bold text-white">No Hardware Registered Yet</p>
          <p className="text-sm text-slate-400">
            Register your PS5, PS4, Xbox, or DualSense serial to protect it with PlayGrid’s SHA-256 anti-theft ledger.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {devices.map((dev) => {
            const latestEvent = dev.events[dev.events.length - 1];
            const isStolen = dev.status === 'FLAGGED_STOLEN';
            return (
              <div
                key={dev.id}
                className={`p-6 rounded-2xl bg-[#111827] border flex flex-col justify-between gap-5 ${
                  isStolen ? 'border-rose-500/60' : 'border-slate-800'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-mono text-cyan-400 font-bold">
                        {dev.serial_number}
                      </span>
                      <h2 className="text-lg font-bold text-white mt-0.5">{dev.model_name}</h2>
                      <p className="text-xs text-slate-400">
                        {dev.device_type} · Warranty: {dev.warranty_expiry || 'N/A'}
                      </p>
                    </div>
                    <StatusBadge status={dev.status} />
                  </div>

                  {latestEvent && (
                    <div className="p-3 rounded-xl bg-[#090d16] border border-slate-800 space-y-1.5 text-xs">
                      <div className="flex justify-between text-slate-400">
                        <span>Latest Block #{latestEvent.id}: <strong className="text-slate-200">{latestEvent.event_type}</strong></span>
                        <span>{dev.events.length} total blocks</span>
                      </div>
                      <CopyHashChip label="Head Hash" hash={latestEvent.current_hash} length={16} />
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-800">
                  <Link
                    to={`/vault/check?serial=${encodeURIComponent(dev.serial_number)}`}
                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-cyan-300"
                  >
                    Public Passport
                  </Link>
                  <button
                    type="button"
                    onClick={() => setMaintDevice(dev)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
                  >
                    <Wrench className="w-3.5 h-3.5 text-cyan-400" />
                    Log Service
                  </button>
                  {!isStolen ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setTransferDevice(dev);
                          setTransferOtpInfo(null);
                          setOtpInput('');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-violet-500/20 border border-violet-500/40 hover:bg-violet-500/30 text-xs font-semibold text-violet-200"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5" />
                        Transfer OTP
                      </button>
                      <button
                        type="button"
                        onClick={() => setStolenDevice(dev)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-rose-500/15 border border-rose-500/40 hover:bg-rose-500/25 text-xs font-semibold text-rose-300"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Report Stolen
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleRecover(dev.serial_number)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-xs font-semibold text-emerald-300"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Mark Recovered
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Register Modal */}
      {showRegister && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form onSubmit={handleRegister} className="w-full max-w-md p-6 rounded-2xl bg-[#111827] border border-slate-700 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-cyan-400" />
                Register Hardware Serial
              </h3>
              <button type="button" onClick={() => setShowRegister(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <input
              type="text"
              required
              placeholder="Serial Number (e.g. PS5-EG-2026-11223)"
              value={regForm.serial_number}
              onChange={(e) => setRegForm({ ...regForm, serial_number: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#090d16] border border-slate-700 text-sm font-mono text-white"
            />
            <select
              value={regForm.device_type}
              onChange={(e) => setRegForm({ ...regForm, device_type: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#090d16] border border-slate-700 text-sm text-white"
            >
              <option value="PS5">PS5</option>
              <option value="PS4">PS4</option>
              <option value="Xbox Series X">Xbox Series X</option>
              <option value="DualSense">DualSense</option>
              <option value="Nintendo Switch">Nintendo Switch</option>
            </select>
            <input
              type="text"
              required
              placeholder="Model Name"
              value={regForm.model_name}
              onChange={(e) => setRegForm({ ...regForm, model_name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#090d16] border border-slate-700 text-sm text-white"
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-slate-400">Purchase Date</label>
                <input
                  type="date"
                  value={regForm.purchase_date}
                  onChange={(e) => setRegForm({ ...regForm, purchase_date: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#090d16] border border-slate-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">Warranty Expiry</label>
                <input
                  type="date"
                  value={regForm.warranty_expiry}
                  onChange={(e) => setRegForm({ ...regForm, warranty_expiry: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#090d16] border border-slate-700 text-xs text-white"
                />
              </div>
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-cyan-500 text-slate-950 font-bold text-sm">
              Register &amp; Anchor Genesis Block
            </button>
          </form>
        </div>
      )}

      {/* Maintenance Modal */}
      {maintDevice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form onSubmit={handleMaintenance} className="w-full max-w-md p-6 rounded-2xl bg-[#111827] border border-slate-700 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Log Maintenance · {maintDevice.serial_number}</h3>
              <button type="button" onClick={() => setMaintDevice(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <input
              type="text"
              required
              value={maintForm.service_type}
              onChange={(e) => setMaintForm({ ...maintForm, service_type: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#090d16] border border-slate-700 text-sm text-white"
            />
            <textarea
              required
              rows={3}
              value={maintForm.technician_notes}
              onChange={(e) => setMaintForm({ ...maintForm, technician_notes: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#090d16] border border-slate-700 text-sm text-white"
            />
            <input
              type="number"
              min="0"
              value={maintForm.cost_egp}
              onChange={(e) => setMaintForm({ ...maintForm, cost_egp: e.target.value })}
              placeholder="Cost (EGP)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#090d16] border border-slate-700 text-sm text-white"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-cyan-500 text-slate-950 font-bold text-sm">
              Append Maintenance Hash Block
            </button>
          </form>
        </div>
      )}

      {/* Report Stolen Modal */}
      {stolenDevice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form onSubmit={handleReportStolen} className="w-full max-w-md p-6 rounded-2xl bg-[#111827] border border-rose-500/50 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-rose-300">Report Stolen · {stolenDevice.serial_number}</h3>
              <button type="button" onClick={() => setStolenDevice(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <textarea
              required
              rows={3}
              placeholder="Describe theft incident details..."
              value={stolenForm.incident_notes}
              onChange={(e) => setStolenForm({ ...stolenForm, incident_notes: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#090d16] border border-slate-700 text-sm text-white"
            />
            <input
              type="text"
              placeholder="Police Report Reference (Optional)"
              value={stolenForm.police_report_ref}
              onChange={(e) => setStolenForm({ ...stolenForm, police_report_ref: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#090d16] border border-slate-700 text-sm text-white"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm">
              Broadcast Theft Alert &amp; Lock Transfers
            </button>
          </form>
        </div>
      )}

      {/* 2-Step OTP Ownership Transfer Modal */}
      {transferDevice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md p-6 rounded-2xl bg-[#111827] border border-violet-500/50 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-violet-400" />
                OTP Transfer · {transferDevice.serial_number}
              </h3>
              <button type="button" onClick={() => setTransferDevice(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>

            {!transferOtpInfo ? (
              <form onSubmit={handleInitiateTransfer} className="space-y-4">
                <p className="text-xs text-slate-400">
                  Step 1: Enter the registered PlayGrid EG email of the verified buyer (e.g. <code className="text-cyan-300">omar@playgrid.eg</code>).
                </p>
                <input
                  type="email"
                  required
                  value={buyerEmail}
                  onChange={(e) => setBuyerEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#090d16] border border-slate-700 text-sm text-white"
                />
                <button type="submit" className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-sm">
                  Generate 6-Digit Transfer OTP
                </button>
              </form>
            ) : (
              <form onSubmit={handleConfirmTransfer} className="space-y-4">
                <div className="p-3.5 rounded-xl bg-cyan-950/50 border border-cyan-500/40 text-xs space-y-1">
                  <p className="text-cyan-200 font-semibold">
                    Step 2: Confirm Transfer to {transferOtpInfo.buyer_name} ({transferOtpInfo.buyer_email})
                  </p>
                  <p className="font-mono text-emerald-300">
                    Simulated Demo OTP: <strong>{transferOtpInfo.demo_otp}</strong>
                  </p>
                </div>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  placeholder="Enter 6-digit OTP"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#090d16] border border-slate-700 text-center text-lg font-mono tracking-widest text-white"
                />
                <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm">
                  Verify OTP &amp; Execute Ownership Transfer
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
