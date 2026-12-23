import React, { useState, useEffect } from 'react';
import {
  Radar,
  Image,
  Video,
  UserX,
  Check,
  Trash2,
  Flag,
  ShieldAlert,
  ExternalLink,
  Sparkles,
  Link2,
  AlertTriangle,
} from 'lucide-react';
import { sanitizeInput } from '../utils/security';
import { recordAuditLog, addNotification } from '../utils/storage';

const SCAN_OPTIONS = [
  {
    id: 'photos',
    title: 'Şəkillərin Skan edilməsi',
    subtitle: 'İnternetdə icazəsiz fotoların axtarışı',
    icon: Image,
  },
  {
    id: 'videos',
    title: 'Videoların Analizi',
    subtitle: 'Onlayn paylaşılan videoların aşkarlanması',
    icon: Video,
  },
  {
    id: 'fake-accounts',
    title: 'Saxta Hesab Tapılması',
    subtitle: 'Adınıza açılmış saxta profillərin axtarışı',
    icon: UserX,
  },
];

const INITIAL_URLS = [
  'https://www.instagram.com/p/DazUn603E6MTA==',
  'https://www.facebook.com/AkLmDarwhB==',
  'https://twitter.com/m/pQImanNwKTm==',
];

export default function ScanPage({ user, onBackHome }) {
  const [step, setStep] = useState('select'); // 'select' | 'scanning' | 'results' | 'confirmed'
  const [activeScan, setActiveScan] = useState(null);
  const [detectedUrls, setDetectedUrls] = useState(INITIAL_URLS);
  const [confirmationDetail, setConfirmationDetail] = useState('');
  const [customLink, setCustomLink] = useState('');
  const [linkError, setLinkError] = useState('');

  useEffect(() => {
    if (step !== 'scanning') return;
    const timer = setTimeout(() => {
      const urls =
        activeScan?.id === 'ai-link' && activeScan?.targetUrl
          ? [activeScan.targetUrl]
          : INITIAL_URLS;
      setDetectedUrls(urls);
      setStep('results');
      recordAuditLog({
        type: 'Onlayn Skan Tamamlandı',
        severity: 'warning',
        userEmail: user?.email,
        userName: user?.name,
        details:
          activeScan?.id === 'ai-link'
            ? `AI Link Analizi tamamlandı: ${activeScan.targetUrl}`
            : `${activeScan?.title}: 3 icazəsiz nümunə aşkarlandı.`,
      });
    }, 2500);
    return () => clearTimeout(timer);
  }, [step, activeScan, user]);

  const startScan = (option) => {
    setLinkError('');
    setActiveScan(option);
    setStep('scanning');
  };

  const handleCustomLinkScan = (e) => {
    e.preventDefault();
    setLinkError('');
    const { sanitized, hasThreat } = sanitizeInput(customLink);
    if (hasThreat) {
      recordAuditLog({
        type: 'XSS Cəhdi Bloklandı',
        severity: 'danger',
        userEmail: user?.email,
        userName: user?.name,
        details: 'Onlayn Skan link xanasında zərərli kod bloklandı.',
      });
      setLinkError('Təhlükəsizlik xəbərdarlığı: Zərərli kod daxil etmək qadağandır!');
      return;
    }
    if (!sanitized || !/.+\..+/.test(sanitized)) {
      setLinkError('Zəhmət olmasa düzgün keçid (link) daxil edin (məs: https://instagram.com/...)');
      return;
    }
    const normalizedUrl = /^https?:\/\//i.test(sanitized)
      ? sanitized
      : `https://${sanitized}`;
    startScan({
      id: 'ai-link',
      title: 'Link üzrə AI Analiz və Silmə',
      targetUrl: normalizedUrl,
    });
  };

  const handleAction = (url, actionLabel) => {
    setDetectedUrls((prev) => prev.filter((u) => u !== url));
    recordAuditLog({
      type: `Skan Əməliyyatı (${actionLabel})`,
      severity: 'info',
      userEmail: user?.email,
      userName: user?.name,
      details: `${actionLabel}: ${url}`,
    });
    if (detectedUrls.length <= 1) {
      setConfirmationDetail(`${actionLabel} sorğunuz icra edildi.`);
      setStep('confirmed');
    }
  };

  const handleETXEscalation = () => {
    recordAuditLog({
      type: 'ETX Müraciəti Göndərildi',
      severity: 'success',
      userEmail: user?.email,
      userName: user?.name,
      details: `${detectedUrls.length} keçid üçün ETX tərəfindən silinmə müraciəti qeydə alındı.`,
    });
    addNotification({
      title: 'ETX Müraciəti Qeydə Alındı',
      message: 'Aşkarlanan keçidlərin silinməsi üçün ETX-ə sorğu göndərildi.',
      type: 'security',
    });
    setConfirmationDetail(
      'Elektron Təhlükəsizlik Xidmətinə (ETX) rəsmi silinmə müraciətiniz göndərildi.'
    );
    setStep('confirmed');
  };

  return (
    <div className="p-5 space-y-4 pb-10">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Onlayn Skan</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Rəqəmsal izlərinizin AI ilə yoxlanışı
          </p>
        </div>
        <div className="p-2.5 rounded-2xl bg-teal-50 text-[#0D9488]">
          <Radar className="w-6 h-6" />
        </div>
      </div>

      {/* Step 4.0: Selection */}
      {step === 'select' && (
        <div className="space-y-3.5">
          {/* Custom Link AI Analysis & Removal (Top / Immediately Visible) */}
          <form
            onSubmit={handleCustomLinkScan}
            className="rounded-[20px] bg-gradient-to-br from-[#9333EA] to-[#7E22CE] p-4 text-white shadow-lg shadow-purple-600/20 space-y-3"
          >
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-white/15 shrink-0">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold leading-snug">
                  Link üzrə AI Analiz və Silmə
                </h2>
                <p className="text-[11px] text-purple-100 mt-0.5 leading-snug">
                  Instagram, Facebook və ya digər linki daxil edin — AI baxsın və silsin
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Link2 className="w-4 h-4 text-purple-200 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={customLink}
                  onChange={(e) => setCustomLink(e.target.value)}
                  placeholder="https://www.instagram.com/..."
                  className="w-full pl-9 pr-3 py-2.5 text-xs bg-white/15 placeholder:text-purple-200/80 text-white rounded-xl border border-white/25 focus:bg-white/20 focus:border-white outline-none"
                />
              </div>
              <button
                type="submit"
                className="shrink-0 px-4 py-2.5 rounded-xl bg-[#22C55E] hover:bg-emerald-600 text-white font-bold text-xs shadow-md shadow-emerald-900/20 transition cursor-pointer"
              >
                AI ilə Skan et
              </button>
            </div>

            {linkError && (
              <div className="flex items-center gap-1.5 text-[11px] font-semibold bg-red-500/25 border border-red-300/40 px-3 py-2 rounded-xl text-white">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>{linkError}</span>
              </div>
            )}
          </form>

          {SCAN_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            return (
              <div
                key={opt.id}
                className="rounded-[20px] bg-gradient-to-br from-[#14B8A6] to-[#0D9488] p-4 text-white shadow-lg shadow-teal-600/15 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-3 rounded-2xl bg-white/15 shrink-0">
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-extrabold leading-snug">
                      {opt.title}
                    </h2>
                    <p className="text-[11px] text-teal-100 mt-0.5 leading-snug">
                      {opt.subtitle}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => startScan(opt)}
                  className="shrink-0 px-4 py-2.5 rounded-xl bg-[#22C55E] hover:bg-emerald-600 text-white font-bold text-xs shadow-md shadow-emerald-900/20 transition cursor-pointer"
                >
                  Skan et
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Step 4.1: Scanning Animation */}
      {step === 'scanning' && (
        <div className="py-12 flex flex-col items-center justify-center text-center bg-white rounded-[24px] border border-slate-100 shadow-xs p-6">
          <div className="relative w-36 h-36 flex items-center justify-center mb-6">
            <div className="absolute inset-0 rounded-full border-4 border-teal-100" />
            <div className="absolute inset-0 rounded-full border-t-4 border-[#14B8A6] animate-radar-spin" />
            <div className="absolute inset-4 rounded-full bg-teal-50 animate-pulse-ring" />
            <Radar className="w-12 h-12 text-[#0D9488] relative z-10" />
          </div>
          <h2 className="text-base font-extrabold text-slate-900">
            {activeScan?.id === 'ai-link'
              ? 'AI linki analiz edir...'
              : 'Axtarış edilir...'}
          </h2>
          <p className="text-xs text-slate-500 mt-1 break-all">
            {activeScan?.id === 'ai-link'
              ? `Yoxlanılan keçid: ${activeScan.targetUrl}`
              : `${activeScan?.title} üzrə açıq mənbələr yoxlanılır`}
          </p>
        </div>
      )}

      {/* Step 4.2: Scan Results */}
      {step === 'results' && (
        <div className="space-y-3.5">
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between">
            <div>
              <p className="text-sm font-extrabold text-amber-900">
                Nəticə: {detectedUrls.length} nümunə tapıldı.
              </p>
              <p className="text-[11px] text-amber-700">
                Kateqoriya: {activeScan?.title}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStep('select')}
              className="text-xs font-semibold text-amber-900 underline cursor-pointer"
            >
              Yenidən
            </button>
          </div>

          <div className="space-y-2.5">
            {detectedUrls.map((url) => (
              <div
                key={url}
                className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-slate-700 truncate">
                    {url}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleAction(url, 'Sil')}
                    className="flex-1 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Sil</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction(url, 'Sil və şikayət et')}
                    className="flex-1 py-2 px-3 rounded-xl bg-red-50 hover:bg-red-100 text-[#EF4444] font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>Sil və şikayət et</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleETXEscalation}
            className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#9333EA] to-[#C084FC] hover:brightness-105 text-white font-bold text-xs shadow-lg shadow-purple-500/25 flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <ShieldAlert className="w-4 h-4" />
            <span>ETX tərəfindən silinmə üçün müraciət</span>
          </button>
        </div>
      )}

      {/* Step 4.3: Confirmation Screen */}
      {step === 'confirmed' && (
        <div className="py-10 px-6 bg-white rounded-[24px] border border-slate-100 shadow-xs text-center space-y-4">
          <div className="w-20 h-20 mx-auto rounded-full bg-emerald-100 flex items-center justify-center">
            <Check className="w-10 h-10 text-[#22C55E]" strokeWidth={3} />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Müraciətiniz qeydə alındı
            </h2>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              {confirmationDetail ||
                'Təhlükəsizlik komandamız müraciətinizi emal edir.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setStep('select');
              onBackHome();
            }}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#14B8A6] to-[#0D9488] text-white font-bold text-sm shadow-lg shadow-teal-500/20 cursor-pointer"
          >
            Ana səhifəyə qayıt
          </button>
        </div>
      )}
    </div>
  );
}
