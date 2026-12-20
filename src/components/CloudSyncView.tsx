import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  CloudOff,
  Eye,
  EyeOff,
  LogIn,
  LogOut,
  RefreshCw,
  Server,
  UserCog,
} from 'lucide-react';
import {
  connectCloudAccount,
  disconnectCloudAccount,
  loadCloudSyncConfig,
  normalizeIgUsername,
  renameCloudIgUsername,
  resolveSyncGasUrl,
  saveCloudSyncConfig,
  syncAllWithCloud,
  type CloudSyncConfig,
} from '../engine/cloudSync';
import { StudioSwitch } from './StudioFormControls';

interface CloudSyncViewProps {
  onDataSynced: () => void;
}

export function CloudSyncView({ onDataSynced }: CloudSyncViewProps) {
  const [config, setConfig] = useState<CloudSyncConfig>(() => loadCloudSyncConfig());
  const [showPin, setShowPin] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [busyAction, setBusyAction] = useState<'auth' | 'sync' | 'rename' | null>(null);
  const [progressMsg, setProgressMsg] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [errorInfo, setErrorInfo] = useState<{ message: string; offline?: boolean } | null>(null);

  const updateConfig = (patch: Partial<CloudSyncConfig>) => {
    const next = { ...config, ...patch };
    setConfig(next);
    saveCloudSyncConfig(next);
  };

  const effectiveGasUrl = resolveSyncGasUrl(config);
  const sanitizedUser = normalizeIgUsername(config.igUsername);
  const isConnected = config.enabled && Boolean(sanitizedUser) && Boolean(config.pin.trim());

  const handleLoginAndSync = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('auth');
    setStatus(null);
    setErrorInfo(null);
    setProgressMsg('Memeriksa akun & PIN...');

    const connectRes = await connectCloudAccount(config);
    if (!connectRes.ok) {
      setBusyAction(null);
      setProgressMsg('');
      setErrorInfo({
        message: connectRes.error || 'Gagal terhubung ke server sinkronisasi.',
        offline: connectRes.offline,
      });
      return;
    }

    const normalized = connectRes.igUsername || sanitizedUser;
    const activeCfg: CloudSyncConfig = {
      ...config,
      enabled: true,
      igUsername: normalized,
      lastError: undefined,
    };
    saveCloudSyncConfig(activeCfg);
    setConfig(activeCfg);

    setProgressMsg('Menyinkronkan tema, stiker, font & prompt...');
    const syncRes = await syncAllWithCloud(activeCfg, (msg) => setProgressMsg(msg));
    setBusyAction(null);
    setProgressMsg('');

    if (!syncRes.ok) {
      setStatus(
        connectRes.mode === 'created'
          ? `Akun @${normalized} berhasil dibuat!`
          : `Berhasil masuk sebagai @${normalized}.`
      );
      if (syncRes.error) {
        setErrorInfo({ message: syncRes.error, offline: syncRes.offline });
      }
      return;
    }

    setConfig(loadCloudSyncConfig());
    onDataSynced();

    const pulledTotal =
      syncRes.pulled.themes +
      syncRes.pulled.assets +
      syncRes.pulled.fonts +
      syncRes.pulled.prompts;
    const pushedTotal =
      syncRes.pushed.themes +
      syncRes.pushed.assets +
      syncRes.pushed.fonts +
      syncRes.pushed.prompts;

    setStatus(
      `${connectRes.mode === 'created' ? 'Akun baru dibuat' : 'Berhasil masuk'} (@${normalized}) · Menerima ${pulledTotal} item & mengunggah ${pushedTotal} item.`
    );
  };

  const handleSyncNow = async () => {
    setBusyAction('sync');
    setStatus(null);
    setErrorInfo(null);
    setProgressMsg('Menghubungkan...');

    const res = await syncAllWithCloud(config, (msg) => setProgressMsg(msg));
    setBusyAction(null);
    setProgressMsg('');

    if (!res.ok) {
      setErrorInfo({
        message: res.error || 'Sinkronisasi gagal.',
        offline: res.offline,
      });
      return;
    }

    setConfig(loadCloudSyncConfig());
    onDataSynced();

    const pulledTotal =
      res.pulled.themes + res.pulled.assets + res.pulled.fonts + res.pulled.prompts;
    const pushedTotal =
      res.pushed.themes + res.pushed.assets + res.pushed.fonts + res.pushed.prompts;

    setStatus(
      `Sinkronisasi selesai: menerima ${pulledTotal} item (${res.pulled.themes} tema, ${res.pulled.assets} stiker, ${res.pulled.fonts} font, ${res.pulled.prompts} prompt) & mengunggah ${pushedTotal} item.`
    );
  };

  const handleLogout = () => {
    const next = disconnectCloudAccount();
    setConfig(next);
    setErrorInfo(null);
    setStatus('Keluar dari sinkronisasi. Data lokal di HP Anda tetap aman.');
  };

  const handleRenameUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('rename');
    setStatus(null);
    setErrorInfo(null);

    const res = await renameCloudIgUsername(config, newUsername);
    setBusyAction(null);

    if (!res.ok) {
      setErrorInfo({
        message: res.error || 'Gagal mengganti username IG.',
        offline: res.offline,
      });
      return;
    }

    const updatedName = res.igUsername || normalizeIgUsername(newUsername);
    updateConfig({ igUsername: updatedName });
    setNewUsername('');
    setStatus(
      `Username IG berhasil diganti menjadi @${updatedName}. Semua tema & stiker tetap aman.`
    );
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--color-rule)] pb-5">
        <div>
          <h2 className="font-display text-3xl font-semibold text-[var(--color-ink)] sm:text-4xl">
            Akun &amp; Sinkronisasi
          </h2>
          <p className="mt-1 text-xs text-[var(--color-ink-2)]">
            Masuk dengan Username IG &amp; PIN yang sama di dua perangkat untuk berbagi tema, stiker, font, dan prompt. Tetap 100% jalan saat offline.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/50 px-3 py-1.5 font-mono-tech text-[11px] text-[var(--color-ink-2)]">
          {isConnected ? (
            <>
              <Cloud className="h-3.5 w-3.5 text-[var(--color-success)]" />
              <span>@{sanitizedUser} · AKTIF</span>
            </>
          ) : (
            <>
              <CloudOff className="h-3.5 w-3.5 text-[var(--color-ink-3)]" />
              <span>MODE OFFLINE LOKAL</span>
            </>
          )}
        </div>
      </header>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        {/* Left Column: Login / Active Account + Rename */}
        <div className="space-y-5">
          {!isConnected ? (
            <form
              onSubmit={handleLoginAndSync}
              className="space-y-4 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-5 sm:p-6"
            >
              <div className="border-b border-[var(--color-rule)] pb-3">
                <span className="font-mono-tech text-[11px] font-medium tracking-wider text-[var(--color-ink-3)] uppercase">
                  01 · Masuk atau Daftar Akun
                </span>
                <p className="mt-1 text-xs text-[var(--color-ink-2)]">
                  Masukkan Username IG dan PIN rahasia. Jika belum terdaftar, akun akan dibuat otomatis.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1.5 text-xs">
                  <span className="font-medium text-[var(--color-ink-2)]">Username IG</span>
                  <div className="flex items-stretch">
                    <span className="flex items-center rounded-l-[var(--radius-sm)] border border-r-0 border-[var(--color-rule)] bg-[var(--color-paper-3)]/70 px-2.5 font-mono-tech text-xs text-[var(--color-ink-2)]">
                      @
                    </span>
                    <input
                      type="text"
                      value={config.igUsername}
                      onChange={(e) => updateConfig({ igUsername: e.target.value })}
                      placeholder="akun.kita"
                      className="studio-input rounded-l-none rounded-r-[var(--radius-sm)] font-mono-tech text-xs"
                    />
                  </div>
                </label>

                <label className="space-y-1.5 text-xs">
                  <span className="font-medium text-[var(--color-ink-2)]">PIN Rahasia</span>
                  <div className="relative flex items-center">
                    <input
                      type={showPin ? 'text' : 'password'}
                      value={config.pin}
                      onChange={(e) => updateConfig({ pin: e.target.value })}
                      placeholder="Min. 4 digit/karakter"
                      className="studio-input rounded-[var(--radius-sm)] pr-9 font-mono-tech text-xs"
                    />
                    <button
                      type="button"
                      aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                      onClick={() => setShowPin((v) => !v)}
                      className="absolute right-2.5 text-[var(--color-ink-3)] hover:text-[var(--color-ink)] cursor-pointer"
                    >
                      {showPin ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </label>
              </div>

              {!effectiveGasUrl && (
                <p className="rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/50 px-3 py-2 text-[11px] text-[var(--color-ink-2)]">
                  Server sinkronisasi default belum dikonfigurasi pada build ini. Anda tetap bisa memakai aplikasi secara offline penuh atau mengisi URL server kustom di panel kanan.
                </p>
              )}

              <button
                type="submit"
                disabled={
                  busyAction !== null ||
                  !effectiveGasUrl ||
                  sanitizedUser.length < 2 ||
                  config.pin.trim().length < 4
                }
                className="studio-btn-primary w-full rounded-[var(--radius-sm)] py-2.5"
              >
                <LogIn className="h-4 w-4" />
                <span>
                  {busyAction === 'auth'
                    ? 'Menghubungkan...'
                    : 'Masuk / Daftar & Sinkronkan'}
                </span>
              </button>

              {(busyAction === 'auth' || busyAction === 'sync') && (
                <div aria-hidden="true" className="studio-skeleton h-1.5 w-full rounded-full" />
              )}

              {progressMsg && (
                <p className="font-mono-tech text-[11px] text-[var(--color-accent)]">
                  {progressMsg}
                </p>
              )}
            </form>
          ) : (
            <>
              <div className="space-y-4 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-rule)] pb-3">
                  <div>
                    <span className="font-mono-tech text-[11px] font-medium tracking-wider text-[var(--color-ink-3)] uppercase">
                      01 · Akun Terhubung
                    </span>
                    <p className="font-display mt-0.5 text-xl font-semibold text-[var(--color-ink)]">
                      @{sanitizedUser}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="studio-btn-ghost min-h-[32px] rounded-[var(--radius-xs)] px-2.5 py-1 text-xs"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Keluar (Mode Offline)</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/40 px-3 py-2.5">
                  <span className="text-xs text-[var(--color-ink-2)]">
                    Auto-Sync di latar belakang saat buka aplikasi
                  </span>
                  <StudioSwitch
                    checked={config.autoSyncOnStartup}
                    onChange={(autoSyncOnStartup) => updateConfig({ autoSyncOnStartup })}
                    ariaLabel="Auto-Sync saat buka aplikasi"
                  />
                </div>

                {config.lastSyncedAt && (
                  <p className="font-mono-tech text-[10px] text-[var(--color-ink-3)]">
                    Terakhir sinkron:{' '}
                    {new Date(config.lastSyncedAt).toLocaleString('id-ID', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                )}

                <button
                  type="button"
                  disabled={busyAction !== null || !effectiveGasUrl}
                  onClick={handleSyncNow}
                  className="studio-btn-primary w-full rounded-[var(--radius-sm)] py-2.5"
                >
                  <RefreshCw className={`h-4 w-4 ${busyAction === 'sync' ? 'animate-spin' : ''}`} />
                  <span>{busyAction === 'sync' ? 'Menyinkronkan...' : 'Sinkronkan Sekarang'}</span>
                </button>

                {(busyAction === 'auth' || busyAction === 'sync') && (
                  <div aria-hidden="true" className="studio-skeleton h-1.5 w-full rounded-full" />
                )}

                {progressMsg && (
                  <p className="font-mono-tech text-[11px] text-[var(--color-accent)]">
                    {progressMsg}
                  </p>
                )}
              </div>

              {/* Card 02: Rename IG Username */}
              <form
                onSubmit={handleRenameUsername}
                className="space-y-3 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-5 sm:p-6"
              >
                <div className="flex items-center gap-2 border-b border-[var(--color-rule)] pb-2.5">
                  <UserCog className="h-4 w-4 text-[var(--color-accent)]" />
                  <span className="font-mono-tech text-[11px] font-medium tracking-wider text-[var(--color-ink-3)] uppercase">
                    02 · Ganti Username IG
                  </span>
                </div>
                <p className="text-xs text-[var(--color-ink-2)]">
                  Ganti username IG kapan saja tanpa kehilangan tema, stiker, font, atau riwayat prompt yang tersimpan.
                </p>
                <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                  <div className="flex items-stretch">
                    <span className="flex items-center rounded-l-[var(--radius-sm)] border border-r-0 border-[var(--color-rule)] bg-[var(--color-paper-3)]/70 px-2.5 font-mono-tech text-xs text-[var(--color-ink-2)]">
                      @
                    </span>
                    <input
                      type="text"
                      value={newUsername}
                      onChange={(e) => setNewUsername(e.target.value)}
                      placeholder="username.baru"
                      className="studio-input rounded-l-none rounded-r-[var(--radius-sm)] font-mono-tech text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={
                      busyAction !== null ||
                      !effectiveGasUrl ||
                      normalizeIgUsername(newUsername).length < 2
                    }
                    className="studio-btn-ghost rounded-[var(--radius-sm)]"
                  >
                    {busyAction === 'rename' ? 'Mengubah...' : 'Ganti Username'}
                  </button>
                </div>
              </form>
            </>
          )}

          {status && (
            <div className="flex items-start gap-2 rounded-[var(--radius-xs)] border border-[var(--color-success)]/40 bg-[var(--color-success)]/10 px-3.5 py-2.5 text-xs text-[var(--color-ink)]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-success)]" />
              <span>{status}</span>
            </div>
          )}

          {errorInfo && (
            <div className="flex items-start gap-2 rounded-[var(--radius-xs)] border border-[var(--color-danger)]/40 bg-[var(--color-danger)]/10 px-3.5 py-2.5 text-xs text-[var(--color-danger)]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-medium">{errorInfo.message}</p>
                {errorInfo.offline && (
                  <p className="mt-0.5 text-[11px] text-[var(--color-ink-2)]">
                    Mode offline aktif: Anda tetap bebas membuat proyek, mengedit tema, dan mengekspor PNG/ZIP seperti biasa.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Sync Scope + Optional Custom Server Override */}
        <div className="space-y-5">
          <section className="space-y-3 rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-5">
            <span className="block font-mono-tech text-[11px] font-medium tracking-wider text-[var(--color-ink-3)] uppercase">
              Data yang Disinkronkan
            </span>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                { title: 'Tema Custom (.js)', desc: 'Hasil AI & editan kode' },
                { title: 'Stiker & Aset', desc: 'PNG/SVG custom & hasil AI' },
                { title: 'Font Custom', desc: 'File .ttf / .otf / .woff2' },
                { title: 'Riwayat Prompt', desc: 'Brief & ide di Prompt Builder' },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/40 p-2.5"
                >
                  <p className="font-semibold text-[var(--color-ink)]">{item.title}</p>
                  <p className="mt-0.5 text-[11px] text-[var(--color-ink-3)]">{item.desc}</p>
                </div>
              ))}
            </div>
            <p className="rounded-[var(--radius-xs)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/60 px-3 py-2 text-[11px] text-[var(--color-ink-2)]">
              <strong>Privasi &amp; Kecepatan:</strong> Foto mentah &amp; proyek masing-masing tetap disimpan 100% lokal di HP agar sinkronisasi tetap ringan dan cepat.
            </p>
          </section>

          <details className="rounded-[var(--radius-sm)] border border-[var(--color-rule)] bg-[var(--color-paper)] p-4">
            <summary className="flex cursor-pointer items-center gap-2 font-mono-tech text-[11px] font-medium tracking-wider text-[var(--color-ink-3)] uppercase">
              <Server className="h-3.5 w-3.5 text-[var(--color-accent)]" />
              <span>Pengaturan Server Kustom (Opsional)</span>
            </summary>
            <div className="mt-3 space-y-2 border-t border-[var(--color-rule)] pt-3">
              <p className="text-[11px] text-[var(--color-ink-2)]">
                Kosongkan untuk memakai server bawaan aplikasi, atau isi URL Web App GAS Anda sendiri bila ingin pindah server.
              </p>
              <input
                type="url"
                value={config.gasUrl}
                onChange={(e) => updateConfig({ gasUrl: e.target.value })}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="studio-input rounded-[var(--radius-sm)] font-mono-tech text-xs"
              />
            </div>
          </details>
        </div>
      </div>
    </div>
  );
}
