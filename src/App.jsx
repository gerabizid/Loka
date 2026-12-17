import React, { useEffect, useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";

// ============================================================================
// KONFIGURASI SUPABASE & PREFERENSI SESI ("INGAT SAYA")
// ============================================================================
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "";
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "";

const REMEMBER_KEY = "loka_remember_me";

function getPreferredStorage() {
  try {
    const saved = localStorage.getItem(REMEMBER_KEY);
    if (saved === "0") return window.sessionStorage;
    return window.localStorage;
  } catch {
    return window.localStorage;
  }
}

function createLokaSupabaseClient() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return null;
  const storage = getPreferredStorage();
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      storage,
      persistSession: true,
      autoRefreshToken: true,
    },
  });
}

let supabase = createLokaSupabaseClient();

function refreshSupabaseClientWithRemember(rememberMe) {
  try {
    localStorage.setItem(REMEMBER_KEY, rememberMe ? "1" : "0");
  } catch {
    // Abaikan error storage
  }
  supabase = createLokaSupabaseClient();
  return supabase;
}

// ============================================================================
// HELPER FORMAT, VALIDASI, ATURAN BISNIS & PAGINATION
// ============================================================================
function formatRupiah(num) {
  const n = Math.round(Number(num) || 0);
  return "Rp " + n.toLocaleString("id-ID");
}

function getTodayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

// Progress bar pekerja (warna oranye): dihitung dari jumlah kerja yang
// SELESAI pada hari tersebut, 100% jika 5 kerja selesai, reset setiap hari.
function calcDailyWorkerProgress(bookings = [], workerId = "") {
  const today = getTodayIsoDate();
  const completedToday = bookings.filter((b) => {
    const sameWorker = !workerId || b.worker_id === workerId || b.user_id === workerId;
    const isDone = ["completed", "done", "selesai"].includes(String(b.status || "").toLowerCase());
    const doneDate = String(b.completed_at || b.updated_at || b.created_at || "").slice(0, 10);
    return sameWorker && isDone && doneDate === today;
  }).length;

  const target = 5;
  const percent = Math.min(Math.round((completedToday / target) * 100), 100);
  return { completedToday, target, percent };
}

// Kebijakan keuangan:
// - Pekerja: hanya Withdraw (minimal Rp 10.000), fee dibulatkan ke rupiah terdekat
// - Company: hanya Deposit (minimal Rp 500), fee dibulatkan ke rupiah terdekat
function validateAndCalculateTx(role, txType, rawAmount, feePercent = null) {
  const amount = Math.round(Number(rawAmount) || 0);
  if (role === "worker") {
    if (txType !== "withdraw") {
      return { ok: false, error: "Fitur deposit untuk pekerja tidak tersedia. Hanya tersedia penarikan dana." };
    }
    if (amount < 10000) {
      return { ok: false, error: "Minimal penarikan dana pekerja adalah Rp 10.000." };
    }
    const rate = feePercent !== null ? Number(feePercent) / 100 : 0.03;
    const fee = Math.round(amount * rate);
    return { ok: true, amount, fee, net: Math.max(0, amount - fee), ratePercent: Math.round(rate * 1000) / 10 };
  }

  if (role === "company") {
    if (txType !== "deposit") {
      return { ok: false, error: "Fitur penarikan dana untuk mitra tidak tersedia. Hanya tersedia deposit." };
    }
    if (amount < 500) {
      return { ok: false, error: "Minimal deposit mitra adalah Rp 500." };
    }
    const rate = feePercent !== null ? Number(feePercent) / 100 : 0.015;
    const fee = Math.round(amount * rate);
    return { ok: true, amount, fee, net: Math.max(0, amount - fee), ratePercent: Math.round(rate * 1000) / 10 };
  }

  return { ok: false, error: "Peran akun tidak dikenali." };
}

function canWorkerSendMessage(bookingStatus) {
  const st = String(bookingStatus || "").toLowerCase();
  return st === "approved" || st === "accepted" || st === "completed" || st === "done";
}

function canCompanyEditJob(jobStatus, applicantsCount) {
  const st = String(jobStatus || "open").toLowerCase();
  const isPublished = ["open", "active", "published"].includes(st);
  return isPublished && Number(applicantsCount || 0) === 0;
}

function paginateArray(items = [], page = 1, perPage = 10) {
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (currentPage - 1) * perPage;
  return {
    slice: items.slice(startIndex, startIndex + perPage),
    currentPage,
    totalPages,
    totalItems,
  };
}

function buildSocialUrl(platform, handle) {
  const clean = String(handle || "").trim().replace(/^@+/, "");
  if (!clean) return "";
  if (/^https?:\/\//i.test(clean)) return clean;
  if (platform === "instagram") return `https://instagram.com/${clean}`;
  if (platform === "tiktok") return `https://www.tiktok.com/@${clean}`;
  if (platform === "linkedin") return `https://www.linkedin.com/in/${clean}`;
  if (platform === "whatsapp") {
    const digits = clean.replace(/\D/g, "");
    return digits ? `https://wa.me/${digits}` : "";
  }
  return "";
}

// ============================================================================
// KOMPONEN KECIL: BADGE VERIFIED, IKON SOSMED & PAGINATION
// ============================================================================
function VerifiedBadge({ verified }) {
  if (!verified) return null;
  return (
    <span
      title="Akun Terverifikasi"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        padding: "2px 8px",
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 600,
        background: "#E6F4EA",
        color: "#137333",
        border: "1px solid #CEEAD6",
      }}
    >
      <span>✓</span>
      <span>Verified</span>
    </span>
  );
}

function SocialLinksRow({ socialLinks = {} }) {
  const items = [
    { key: "instagram", label: "IG", icon: "📷" },
    { key: "tiktok", label: "TikTok", icon: "🎵" },
    { key: "linkedin", label: "LinkedIn", icon: "💼" },
    { key: "whatsapp", label: "WA", icon: "💬" },
  ];

  const activeItems = items
    .map((it) => ({ ...it, url: buildSocialUrl(it.key, socialLinks?.[it.key]) }))
    .filter((it) => Boolean(it.url));

  if (activeItems.length === 0) return null;

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
      {activeItems.map((it) => (
        <a
          key={it.key}
          href={it.url}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            padding: "4px 10px",
            borderRadius: 8,
            fontSize: 12,
            textDecoration: "none",
            background: "#F5F7FA",
            color: "#1F2937",
            border: "1px solid #E5E7EB",
          }}
        >
          <span>{it.icon}</span>
          <span>{it.label}</span>
        </a>
      ))}
    </div>
  );
}

function PaginationBar({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;
  const pages = Array.from({ length: totalPages }, (_, idx) => idx + 1);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 12, flexWrap: "wrap" }}>
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        style={{ padding: "5px 10px", borderRadius: 6, border: "1px solid #D1D5DB", cursor: page <= 1 ? "not-allowed" : "pointer" }}
      >
        Prev
      </button>
      {pages.map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onPageChange(p)}
          style={{
            padding: "5px 10px",
            borderRadius: 6,
            border: "1px solid #D1D5DB",
            fontWeight: p === page ? 700 : 400,
            background: p === page ? "#EA580C" : "#FFFFFF",
            color: p === page ? "#FFFFFF" : "#111827",
            cursor: "pointer",
          }}
        >
          {p}
        </button>
      ))}
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        style={{ padding: "5px 10px", borderRadius: 6, border: "1px solid #D1D5DB", cursor: page >= totalPages ? "not-allowed" : "pointer" }}
      >
        Next
      </button>
    </div>
  );
}

// ============================================================================
// MODAL KEBIJAKAN PRIVASI & KETENTUAN PENGGUNAAN
// ============================================================================
function LegalModal({ open, initialTab = "privacy", onClose }) {
  const [tab, setTab] = useState(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, open]);

  if (!open) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        zIndex: 999,
      }}
    >
      <div style={{ background: "#fff", borderRadius: 12, maxWidth: 520, width: "100%", padding: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              onClick={() => setTab("privacy")}
              style={{
                padding: "6px 12px",
                borderRadius: 8,
                border: "1px solid #E5E7EB",
                background: tab === "privacy" ? "#FFF7ED" : "#fff",
                color: tab === "privacy" ? "#C2410C" : "#374151",
                fontWeight: 600,
              }}
            >
              Kebijakan Privasi
            </button>
            <button
              type="button"
              onClick={() => setTab("terms")}
              style={{
                padding: "6px 12px",
                borderRadius: 8,
                border: "1px solid #E5E7EB",
                background: tab === "terms" ? "#FFF7ED" : "#fff",
                color: tab === "terms" ? "#C2410C" : "#374151",
                fontWeight: 600,
              }}
            >
              Ketentuan Penggunaan
            </button>
          </div>
          <button type="button" onClick={onClose} style={{ border: "none", background: "transparent", fontSize: 18, cursor: "pointer" }}>
            ✕
          </button>
        </div>

        {tab === "privacy" ? (
          <div style={{ fontSize: 13, lineHeight: 1.6, color: "#374151" }}>
            <p>
              LOKA menjaga kerahasiaan data profil, kontak, dan riwayat transaksi Anda. Dokumen verifikasi opsional
              (KTP, selfie KTP untuk pekerja, dan SIUP untuk mitra) hanya digunakan untuk proses pemeriksaan badge
              Verified dan <strong>dihapus secara permanen dari database serta penyimpanan</strong> setelah status
              verifikasi disetujui.
            </p>
          </div>
        ) : (
          <div style={{ fontSize: 13, lineHeight: 1.6, color: "#374151" }}>
            <p>
              Dengan menggunakan LOKA, pekerja dan mitra setuju mengikuti aturan kerja, ulasan transparan, serta
              ketentuan saldo (minimal deposit mitra Rp 500; minimal tarik dana pekerja Rp 10.000). Informasi usaha
              mitra dikelola oleh admin dan rekening penarikan terkunci sementara saat ada pengajuan tarik dana yang
              masih diproses.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// KOMPONEN UTAMA APLIKASI LOKA
// ============================================================================
export default function App() {
  const isAdminRoute = useMemo(() => {
    const hash = window.location.hash || "";
    const path = window.location.pathname || "";
    return hash.includes("/admin-loka") || path.endsWith("/admin-loka");
  }, []);

  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authMode, setAuthMode] = useState("login"); // "login" | "register"
  const [rememberMe, setRememberMe] = useState(() => {
    try {
      return localStorage.getItem(REMEMBER_KEY) !== "0";
    } catch {
      return true;
    }
  });

  // Form auth
  const [roleChoice, setRoleChoice] = useState("worker");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("62");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Modal legal
  const [legalOpen, setLegalOpen] = useState(false);
  const [legalTab, setLegalTab] = useState("privacy");

  // Data LOKA
  const [categories, setCategories] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [ledger, setLedger] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [walletRequests, setWalletRequests] = useState([]);
  const [allProfiles, setAllProfiles] = useState([]);
  const [verificationRequests, setVerificationRequests] = useState([]);

  // Mode demo HANYA di panel admin
  const [adminDemoMode, setAdminDemoMode] = useState(false);

  // Toast / feedback admin & user
  const [toast, setToast] = useState(null);
  function showToast(message, type = "success") {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }

  // Edit profil (bio, sosmed, bank/ewallet)
  const [bioInput, setBioInput] = useState("");
  const [igInput, setIgInput] = useState("");
  const [ttInput, setTtInput] = useState("");
  const [liInput, setLiInput] = useState("");
  const [waInput, setWaInput] = useState("");
  const [bankNameInput, setBankNameInput] = useState("");
  const [bankNumberInput, setBankNumberInput] = useState("");
  const [bankHolderInput, setBankHolderInput] = useState("");

  // Modal Deposit / Withdraw
  const [walletModalType, setWalletModalType] = useState(null); // "deposit" | "withdraw" | null
  const [txAmount, setTxAmount] = useState("");
  const [txError, setTxError] = useState("");

  // Pagination riwayat mutasi & ulasan (maks 5 per halaman)
  const [ledgerPage, setLedgerPage] = useState(1);
  const [reviewsPage, setReviewsPage] = useState(1);

  // Admin state: tab, kategori, edit usaha, verifikasi, pagination tabel (maks 10/halaman)
  const [adminTab, setAdminTab] = useState("ringkasan"); // "ringkasan" | "verifikasi"
  const [newCategoryName, setNewCategoryName] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [workersPage, setWorkersPage] = useState(1);
  const [companiesPage, setCompaniesPage] = useState(1);
  const [activeJobsPage, setActiveJobsPage] = useState(1);
  const [rejectReasonMap, setRejectReasonMap] = useState({});

  // Verifikasi opsional user
  const [ktpFile, setKtpFile] = useState(null);
  const [selfieKtpFile, setSelfieKtpFile] = useState(null);
  const [siupFile, setSiupFile] = useState(null);
  const [verifSubmitting, setVerifSubmitting] = useState(false);

  // Chat state (pekerja hanya bisa kirim jika booking sudah di-approve)
  const [activeBookingId, setActiveBookingId] = useState("");
  const [chatText, setChatText] = useState("");
  const [messages, setMessages] = useState([]);

  // Edit lowongan company (hanya saat dipublikasikan & belum ada yang apply)
  const [editingJobId, setEditingJobId] = useState(null);
  const [editDescription, setEditDescription] = useState("");
  const [editRequirements, setEditRequirements] = useState("");

  // ==========================================================================
  // PEMUATAN DATA AWAL
  // ==========================================================================
  async function loadCoreData(currentUserId = null) {
    if (!supabase) return;

    const { data: catData } = await supabase
      .from("job_categories")
      .select("*")
      .order("sort_order", { ascending: true });
    if (Array.isArray(catData)) setCategories(catData);

    const { data: jobsData } = await supabase.from("shifts").select("*");
    if (Array.isArray(jobsData)) setJobs(jobsData);

    const { data: bookingsData } = await supabase.from("shift_bookings").select("*");
    if (Array.isArray(bookingsData)) setBookings(bookingsData);

    const { data: reviewsData } = await supabase.from("reviews").select("*");
    if (Array.isArray(reviewsData)) setReviews(reviewsData);

    if (currentUserId) {
      const { data: profData } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", currentUserId)
        .single();

      if (profData) {
        setProfile(profData);
        setBioInput(profData.bio || "");
        setIgInput(profData.social_links?.instagram || "");
        setTtInput(profData.social_links?.tiktok || "");
        setLiInput(profData.social_links?.linkedin || "");
        setWaInput(profData.social_links?.whatsapp || "");
        setBankNameInput(profData.bank_name || "");
        setBankNumberInput(profData.bank_account_number || "");
        setBankHolderInput(profData.bank_account_holder || "");
      }

      const { data: ledgerData } = await supabase
        .from("wallet_ledger")
        .select("*")
        .eq("user_id", currentUserId)
        .order("created_at", { ascending: false });
      if (Array.isArray(ledgerData)) setLedger(ledgerData);

      const { data: reqData } = await supabase
        .from("wallet_requests")
        .select("*")
        .eq("user_id", currentUserId)
        .order("created_at", { ascending: false });
      if (Array.isArray(reqData)) setWalletRequests(reqData);
    }
  }

  async function loadAdminData() {
    if (!supabase) return;
    const { data: profs } = await supabase.from("profiles").select("*");
    if (Array.isArray(profs)) setAllProfiles(profs);

    const { data: verifs } = await supabase
      .from("verification_requests")
      .select("*")
      .order("created_at", { ascending: false });
    if (Array.isArray(verifs)) setVerificationRequests(verifs);
  }

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      const s = data?.session || null;
      setSession(s);
      loadCoreData(s?.user?.id || null);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      loadCoreData(newSession?.user?.id || null);
    });

    return () => {
      sub?.subscription?.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (isAdminRoute && profile?.is_admin) {
      loadAdminData();
    }
  }, [isAdminRoute, profile?.is_admin]);

  // ==========================================================================
  // AUTENTIKASI (LOGIN + INGAT SAYA, DAFTAR + LEGAL)
  // ==========================================================================
  async function handleAuthSubmit(e) {
    e.preventDefault();
    setAuthError("");
    if (!supabase) {
      setAuthError("Konfigurasi Supabase belum tersedia.");
      return;
    }

    setAuthLoading(true);
    try {
      if (authMode === "login") {
        const client = refreshSupabaseClientWithRemember(rememberMe);
        const { data, error } = await client.auth.signInWithPassword({ email, password });
        if (error) throw error;
        setSession(data.session);
        await loadCoreData(data.user?.id || null);
      } else {
        if (password !== confirmPassword) {
          throw new Error("Konfirmasi password tidak sama.");
        }
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
              phone,
              role: roleChoice,
            },
          },
        });
        if (error) throw error;

        if (data?.user?.id) {
          const { error: profErr } = await supabase.from("profiles").upsert({
            id: data.user.id,
            email,
            full_name: fullName,
            phone,
            role: roleChoice,
            balance_active: 0,
            balance_process: 0,
          });
          if (profErr) {
            throw new Error("Akun dibuat, tapi gagal simpan profil: " + profErr.message);
          }
          await loadCoreData(data.user.id);
        }
      }
    } catch (err) {
      setAuthError(err?.message || "Terjadi kesalahan autentikasi.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setProfile(null);
  }

  // ==========================================================================
  // PROFIL: BIO, SOSMED & REKENING BANK/EWALLET (TERKUNCI SAAT WD PENDING)
  // ==========================================================================
  const hasPendingWithdraw = useMemo(() => {
    return walletRequests.some(
      (r) => String(r.req_type).toLowerCase() === "withdraw" && String(r.status).toLowerCase() === "pending"
    );
  }, [walletRequests]);

  async function handleSaveProfile(e) {
    e.preventDefault();
    if (!supabase || !profile?.id) return;

    const payload = {
      bio: String(bioInput || "").slice(0, 200),
      social_links: {
        instagram: igInput.trim(),
        tiktok: ttInput.trim(),
        linkedin: liInput.trim(),
        whatsapp: waInput.trim(),
      },
    };

    // Bank/e-wallet hanya ikut diupdate jika tidak ada withdraw pending
    if (!hasPendingWithdraw) {
      payload.bank_name = bankNameInput.trim();
      payload.bank_account_number = bankNumberInput.trim();
      payload.bank_account_holder = bankHolderInput.trim();
    }

    const { error } = await supabase.from("profiles").update(payload).eq("id", profile.id);
    if (error) {
      showToast(error.message || "Gagal menyimpan profil.", "error");
      return;
    }

    await loadCoreData(profile.id);
    showToast("Profil berhasil diperbarui.");
  }

  // ==========================================================================
  // DEPOSIT (COMPANY ONLY, MIN 500) & WITHDRAW (WORKER ONLY, MIN 10000)
  // ==========================================================================
  async function handleWalletSubmit(e) {
    e.preventDefault();
    setTxError("");
    if (!supabase || !profile?.id || !walletModalType) return;

    const check = validateAndCalculateTx(profile.role, walletModalType, txAmount);
    if (!check.ok) {
      setTxError(check.error);
      return;
    }

    const { error } = await supabase.rpc("request_wallet_tx_rpc", {
      p_type: walletModalType,
      p_amount: check.amount,
      p_bank_name: profile.bank_name || "",
      p_account_number: profile.bank_account_number || "",
      p_account_holder: profile.bank_account_holder || "",
      p_proof_data: null,
      p_note: walletModalType === "deposit" ? "Deposit mitra" : "Tarik dana pekerja",
    });

    if (error) {
      setTxError(error.message || "Gagal mengajukan transaksi.");
      return;
    }

    setWalletModalType(null);
    setTxAmount("");
    await loadCoreData(profile.id);
    showToast("Pengajuan transaksi berhasil dikirim.");
  }

  // ==========================================================================
  // VERIFIKASI OPSIONAL BADGE VERIFIED + AUTO-HAPUS DOKUMEN SETELAH APPROVED
  // ==========================================================================
  async function uploadVerifFile(file, prefix) {
    if (!file || !profile?.id || !supabase) return null;
    const ext = (file.name || "jpg").split(".").pop();
    const path = `${profile.id}/${prefix}_${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("verifications").upload(path, file, { upsert: true });
    if (error) throw error;
    return path;
  }

  async function handleSubmitVerification(e) {
    e.preventDefault();
    if (!supabase || !profile?.id) return;
    setVerifSubmitting(true);
    try {
      let ktpPath = null;
      let selfiePath = null;
      let siupPath = null;

      if (profile.role === "worker") {
        if (!ktpFile || !selfieKtpFile) {
          throw new Error("Harap unggah Foto KTP dan Selfie dengan KTP.");
        }
        ktpPath = await uploadVerifFile(ktpFile, "ktp");
        selfiePath = await uploadVerifFile(selfieKtpFile, "selfie_ktp");
      } else {
        if (!siupFile) {
          throw new Error("Harap unggah dokumen SIUP.");
        }
        siupPath = await uploadVerifFile(siupFile, "siup");
      }

      const { error: insErr } = await supabase.from("verification_requests").insert({
        user_id: profile.id,
        role: profile.role,
        ktp_path: ktpPath,
        selfie_ktp_path: selfiePath,
        siup_path: siupPath,
        status: "pending",
      });
      if (insErr) throw insErr;

      await supabase
        .from("profiles")
        .update({ verification_status: "pending", verification_reject_reason: null })
        .eq("id", profile.id);

      setKtpFile(null);
      setSelfieKtpFile(null);
      setSiupFile(null);
      await loadCoreData(profile.id);
      showToast("Pengajuan verifikasi terkirim.");
    } catch (err) {
      showToast(err?.message || "Gagal mengirim verifikasi.", "error");
    } finally {
      setVerifSubmitting(false);
    }
  }

  async function handleAdminReviewVerification(reqItem, approved) {
    if (!supabase) return;
    const reason = rejectReasonMap[reqItem.id] || "Dokumen belum sesuai.";

    if (approved) {
      // Hapus file KTP, selfie KTP, dan SIUP dari Storage
      const pathsToRemove = [reqItem.ktp_path, reqItem.selfie_ktp_path, reqItem.siup_path].filter(Boolean);
      if (pathsToRemove.length > 0) {
        await supabase.storage.from("verifications").remove(pathsToRemove);
      }

      const { error: updReqErr } = await supabase
        .from("verification_requests")
        .update({
          status: "approved",
          ktp_path: null,
          selfie_ktp_path: null,
          siup_path: null,
          reviewed_at: new Date().toISOString(),
        })
        .eq("id", reqItem.id);
      if (updReqErr) {
        showToast(updReqErr.message, "error");
        return;
      }

      const { error: updProfErr } = await supabase
        .from("profiles")
        .update({
          is_verified: true,
          verified_at: new Date().toISOString(),
          verification_status: "approved",
          verification_reject_reason: null,
        })
        .eq("id", reqItem.user_id);
      if (updProfErr) {
        showToast(updProfErr.message, "error");
        return;
      }

      showToast("Akun di-verified dan data dokumen telah dihapus.");
    } else {
      await supabase
        .from("verification_requests")
        .update({
          status: "rejected",
          reject_reason: reason,
          reviewed_at: new Date().toISOString(),
        })
        .eq("id", reqItem.id);

      await supabase
        .from("profiles")
        .update({
          is_verified: false,
          verification_status: "rejected",
          verification_reject_reason: reason,
        })
        .eq("id", reqItem.user_id);

      showToast("Pengajuan verifikasi ditolak.");
    }

    await loadAdminData();
  }

  // ==========================================================================
  // ADMIN: EDIT KATEGORI & EDIT USAHA MITRA
  // ==========================================================================
  async function handleAddCategory(e) {
    e.preventDefault();
    if (!supabase || !newCategoryName.trim()) return;
    const { error } = await supabase.from("job_categories").insert({
      name: newCategoryName.trim(),
      sort_order: categories.length + 1,
      is_active: true,
    });
    if (error) {
      showToast(error.message || "Gagal menambah kategori.", "error");
      return;
    }
    setNewCategoryName("");
    await loadCoreData(profile?.id || null);
    showToast("Kategori kerja berhasil ditambahkan.");
  }

  async function handleAdminEditCompanyInfo(companyUser, nextName) {
    if (!supabase || !companyUser?.id) return;
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: nextName })
      .eq("id", companyUser.id);
    if (error) {
      showToast(error.message || "Gagal mengubah informasi usaha.", "error");
      return;
    }
    await loadAdminData();
    showToast("Informasi usaha mitra diperbarui.");
  }

  // ==========================================================================
  // CHAT (PEKERJA HANYA BISA KIRIM JIKA SUDAH DI-APPROVE COMPANY)
  // ==========================================================================
  useEffect(() => {
    if (!supabase || !activeBookingId) return;
    supabase
      .from("messages")
      .select("*")
      .eq("booking_id", activeBookingId)
      .order("created_at", { ascending: true })
      .then(({ data }) => {
        if (Array.isArray(data)) setMessages(data);
      });
  }, [activeBookingId]);

  const selectedBooking = useMemo(
    () => bookings.find((b) => String(b.id) === String(activeBookingId)) || null,
    [bookings, activeBookingId]
  );

  const workerCanSendChat = useMemo(() => {
    if (!profile) return false;
    if (profile.role !== "worker") return true;
    return canWorkerSendMessage(selectedBooking?.status);
  }, [profile, selectedBooking]);

  async function handleSendMessage(e) {
    e.preventDefault();
    if (!supabase || !profile?.id || !activeBookingId || !chatText.trim()) return;
    if (profile.role === "worker" && !workerCanSendChat) {
      showToast("Anda hanya bisa mengirim chat setelah pengajuan kerja di-approve mitra.", "error");
      return;
    }
    const { error } = await supabase.from("messages").insert({
      booking_id: activeBookingId,
      sender_id: profile.id,
      body: chatText.trim(),
    });
    if (error) {
      showToast(error.message || "Gagal mengirim pesan.", "error");
      return;
    }
    setChatText("");
    const { data } = await supabase
      .from("messages")
      .select("*")
      .eq("booking_id", activeBookingId)
      .order("created_at", { ascending: true });
    if (Array.isArray(data)) setMessages(data);
  }

  // ==========================================================================
  // EDIT KERJA OLEH COMPANY (HANYA SAAT DIPUBLIKASIKAN & BELUM ADA YG APPLY)
  // ==========================================================================
  function startEditJob(job) {
    const applicantsCount = bookings.filter((b) => String(b.shift_id) === String(job.id)).length;
    if (!canCompanyEditJob(job.status, applicantsCount)) {
      showToast("Deskripsi & persyaratan tidak dapat diubah karena sudah ada pekerja yang apply.", "error");
      return;
    }
    setEditingJobId(job.id);
    setEditDescription(job.description || "");
    setEditRequirements(job.requirements || "");
  }

  async function handleSaveJobEdit(e) {
    e.preventDefault();
    if (!supabase || !editingJobId) return;
    const applicantsCount = bookings.filter((b) => String(b.shift_id) === String(editingJobId)).length;
    const targetJob = jobs.find((j) => String(j.id) === String(editingJobId));
    if (!canCompanyEditJob(targetJob?.status, applicantsCount)) {
      showToast("Kerja sudah memiliki pelamar, edit ditolak.", "error");
      return;
    }
    const { error } = await supabase
      .from("shifts")
      .update({
        description: editDescription,
        requirements: editRequirements,
      })
      .eq("id", editingJobId);
    if (error) {
      showToast(error.message || "Gagal menyimpan perubahan kerja.", "error");
      return;
    }
    setEditingJobId(null);
    await loadCoreData(profile?.id || null);
    showToast("Deskripsi & persyaratan kerja diperbarui.");
  }

  // ==========================================================================
  // TAMPILAN BELUM LOGIN
  // ==========================================================================
  if (!session || !profile) {
    return (
      <div style={{ maxWidth: 420, margin: "40px auto", padding: 20, fontFamily: "sans-serif" }}>
        <h2>LOKA</h2>
        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          <button type="button" onClick={() => setAuthMode("login")}>
            Masuk
          </button>
          <button type="button" onClick={() => setAuthMode("register")}>
            Daftar
          </button>
        </div>

        {authError && (
          <div style={{ background: "#FEF2F2", color: "#B91C1C", padding: 10, borderRadius: 8, marginBottom: 12 }}>
            {authError}
          </div>
        )}

        <form onSubmit={handleAuthSubmit} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {authMode === "register" && (
            <>
              <div style={{ display: "flex", gap: 8 }}>
                <button type="button" onClick={() => setRoleChoice("worker")}>
                  Pencari Kerja {roleChoice === "worker" ? "✓" : ""}
                </button>
                <button type="button" onClick={() => setRoleChoice("company")}>
                  Mitra Bisnis {roleChoice === "company" ? "✓" : ""}
                </button>
              </div>
              <input
                type="text"
                placeholder={roleChoice === "company" ? "Nama Usaha" : "Nama Lengkap"}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
              <input
                type="text"
                placeholder="No. HP (62...)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </>
          )}

          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {authMode === "login" ? (
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <span>Ingat saya</span>
            </label>
          ) : (
            <input
              type="password"
              placeholder="Konfirmasi Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          )}

          <button type="submit" disabled={authLoading}>
            {authLoading ? "Memproses..." : authMode === "login" ? "Masuk" : "Daftar"}
          </button>

          {authMode === "register" && (
            <p style={{ fontSize: 12, color: "#4B5563", marginTop: 4, lineHeight: 1.5 }}>
              Dengan masuk, kamu setuju dengan{" "}
              <button
                type="button"
                onClick={() => {
                  setLegalTab("privacy");
                  setLegalOpen(true);
                }}
                style={{ background: "none", border: "none", padding: 0, textDecoration: "underline", cursor: "pointer" }}
              >
                kebijakan privasi
              </button>{" "}
              dan{" "}
              <button
                type="button"
                onClick={() => {
                  setLegalTab("terms");
                  setLegalOpen(true);
                }}
                style={{ background: "none", border: "none", padding: 0, textDecoration: "underline", cursor: "pointer" }}
              >
                ketentuan penggunaan
              </button>{" "}
              kita.
            </p>
          )}
        </form>

        <LegalModal open={legalOpen} initialTab={legalTab} onClose={() => setLegalOpen(false)} />
      </div>
    );
  }

  // ==========================================================================
  // TAMPILAN ADMIN (/admin-loka)
  // ==========================================================================
  if (isAdminRoute && profile.is_admin) {
    const q = searchQuery.trim().toLowerCase();
    const workersList = allProfiles.filter(
      (p) => p.role === "worker" && (!q || `${p.full_name || ""} ${p.email || ""}`.toLowerCase().includes(q))
    );
    const companiesList = allProfiles.filter(
      (p) => p.role === "company" && (!q || `${p.full_name || ""} ${p.email || ""}`.toLowerCase().includes(q))
    );
    const activeJobsList = jobs.filter(
      (j) =>
        ["open", "active", "published"].includes(String(j.status || "").toLowerCase()) &&
        (!q || String(j.title || "").toLowerCase().includes(q))
    );

    const wPage = paginateArray(workersList, workersPage, 10);
    const cPage = paginateArray(companiesList, companiesPage, 10);
    const jPage = paginateArray(activeJobsList, activeJobsPage, 10);

    return (
      <div style={{ maxWidth: 960, margin: "24px auto", padding: 16, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <h2>Panel Admin LOKA</h2>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13 }}>
              <input
                type="checkbox"
                checked={adminDemoMode}
                onChange={(e) => setAdminDemoMode(e.target.checked)}
              />
              <span>Mode Demo (Admin)</span>
            </label>
            <button type="button" onClick={handleLogout}>Keluar</button>
          </div>
        </div>

        {toast && (
          <div
            style={{
              marginTop: 10,
              padding: 10,
              borderRadius: 8,
              background: toast.type === "error" ? "#FEF2F2" : "#ECFDF5",
              color: toast.type === "error" ? "#B91C1C" : "#065F46",
            }}
          >
            {toast.message}
          </div>
        )}

        <div style={{ display: "flex", gap: 8, marginTop: 16, marginBottom: 16 }}>
          <button
            type="button"
            onClick={() => setAdminTab("ringkasan")}
            style={{ fontWeight: adminTab === "ringkasan" ? 700 : 400 }}
          >
            Ringkasan
          </button>
          <button
            type="button"
            onClick={() => setAdminTab("verifikasi")}
            style={{ fontWeight: adminTab === "verifikasi" ? 700 : 400 }}
          >
            Verifikasi ({verificationRequests.filter((v) => v.status === "pending").length})
          </button>
        </div>

        {adminTab === "ringkasan" ? (
          <>
            <input
              type="text"
              placeholder="Cari pekerja, mitra, atau kerja aktif..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setWorkersPage(1);
                setCompaniesPage(1);
                setActiveJobsPage(1);
              }}
              style={{ width: "100%", padding: 8, marginBottom: 16 }}
            />

            {/* Kotak Pekerja (max 10 per halaman) */}
            <section style={{ border: "1px solid #E5E7EB", borderRadius: 10, padding: 14, marginBottom: 14 }}>
              <h3>Pekerja ({workersList.length})</h3>
              <table width="100%" cellPadding="6" style={{ borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ textAlign: "left", borderBottom: "1px solid #E5E7EB" }}>
                    <th>Nama</th>
                    <th>Email</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {wPage.slice.map((w) => (
                    <tr key={w.id} style={{ borderBottom: "1px solid #F3F4F6" }}>
                      <td>
                        {w.full_name || "-"} <VerifiedBadge verified={w.is_verified} />
                      </td>
                      <td>{w.email || "-"}</td>
                      <td>{w.is_verified ? "Verified" : "Belum Verified"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <PaginationBar page={wPage.currentPage} totalPages={wPage.totalPages} onPageChange={setWorkersPage} />
            </section>

            {/* Edit Kategori tepat di bawah kotak Pekerja */}
            <section style={{ border: "1px solid #E5E7EB", borderRadius: 10, padding: 14, marginBottom: 14 }}>
              <h3>Edit Kategori Kerja</h3>
              <form onSubmit={handleAddCategory} style={{ display: "flex", gap: 8, marginBottom: 10 }}>
                <input
                  type="text"
                  placeholder="Nama kategori baru..."
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                />
                <button type="submit">Tambah Kategori</button>
              </form>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {categories.map((c) => (
                  <span key={c.id} style={{ padding: "4px 10px", background: "#F3F4F6", borderRadius: 8, fontSize: 13 }}>
                    {c.name}
                  </span>
                ))}
              </div>
            </section>

            {/* Kotak Mitra (max 10 per halaman + edit informasi usaha) */}
            <section style={{ border: "1px solid #E5E7EB", borderRadius: 10, padding: 14, marginBottom: 14 }}>
              <h3>Mitra ({companiesList.length})</h3>
              <table width="100%" cellPadding="6" style={{ borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ textAlign: "left", borderBottom: "1px solid #E5E7EB" }}>
                    <th>Nama Usaha</th>
                    <th>Email</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {cPage.slice.map((c) => (
                    <tr key={c.id} style={{ borderBottom: "1px solid #F3F4F6" }}>
                      <td>
                        {c.full_name || "-"} <VerifiedBadge verified={c.is_verified} />
                      </td>
                      <td>{c.email || "-"}</td>
                      <td>
                        <button
                          type="button"
                          onClick={() => {
                            const updated = window.prompt("Ubah nama usaha mitra:", c.full_name || "");
                            if (updated && updated.trim()) {
                              handleAdminEditCompanyInfo(c, updated.trim());
                            }
                          }}
                        >
                          Edit Usaha
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <PaginationBar page={cPage.currentPage} totalPages={cPage.totalPages} onPageChange={setCompaniesPage} />
            </section>

            {/* Kotak Kerja Aktif (max 10 per halaman) */}
            <section style={{ border: "1px solid #E5E7EB", borderRadius: 10, padding: 14 }}>
              <h3>Kerja Aktif ({activeJobsList.length})</h3>
              <table width="100%" cellPadding="6" style={{ borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ textAlign: "left", borderBottom: "1px solid #E5E7EB" }}>
                    <th>Judul Kerja</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {jPage.slice.map((j) => (
                    <tr key={j.id} style={{ borderBottom: "1px solid #F3F4F6" }}>
                      <td>{j.title || "Kerja"}</td>
                      <td>{j.status || "open"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <PaginationBar page={jPage.currentPage} totalPages={jPage.totalPages} onPageChange={setActiveJobsPage} />
            </section>
          </>
        ) : (
          <section style={{ border: "1px solid #E5E7EB", borderRadius: 10, padding: 14 }}>
            <h3>Antrean Verifikasi Badge</h3>
            {verificationRequests.length === 0 ? (
              <p style={{ fontSize: 13, color: "#6B7280" }}>Belum ada pengajuan verifikasi.</p>
            ) : (
              verificationRequests.map((vr) => (
                <div
                  key={vr.id}
                  style={{ border: "1px solid #E5E7EB", borderRadius: 8, padding: 12, marginBottom: 10, fontSize: 13 }}
                >
                  <div>
                    <strong>User ID:</strong> {vr.user_id} — <strong>Peran:</strong> {vr.role} —{" "}
                    <strong>Status:</strong> {vr.status}
                  </div>
                  <div style={{ marginTop: 6, color: "#4B5563" }}>
                    KTP: {vr.ktp_path || "(terhapus/kosong)"} | Selfie KTP: {vr.selfie_ktp_path || "(terhapus/kosong)"} |
                    SIUP: {vr.siup_path || "(terhapus/kosong)"}
                  </div>
                  {vr.status === "pending" && (
                    <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                      <button type="button" onClick={() => handleAdminReviewVerification(vr, true)}>
                        Setujui & Hapus Dokumen
                      </button>
                      <input
                        type="text"
                        placeholder="Alasan jika ditolak..."
                        value={rejectReasonMap[vr.id] || ""}
                        onChange={(e) =>
                          setRejectReasonMap((prev) => ({ ...prev, [vr.id]: e.target.value }))
                        }
                      />
                      <button type="button" onClick={() => handleAdminReviewVerification(vr, false)}>
                        Tolak
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </section>
        )}
      </div>
    );
  }

  // ==========================================================================
  // TAMPILAN USER (PEKERJA & MITRA BISNIS)
  // Tanpa label "Online DB" & tanpa Mode Demo di tampilan user
  // ==========================================================================
  const dailyProgress = calcDailyWorkerProgress(bookings, profile.id);
  const pagedLedger = paginateArray(ledger, ledgerPage, 5);
  const pagedReviews = paginateArray(reviews, reviewsPage, 5);

  return (
    <div style={{ maxWidth: 720, margin: "24px auto", padding: 16, fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <div>
          <h2 style={{ margin: 0, display: "inline-flex", alignItems: "center", gap: 8 }}>
            <span>{profile.full_name || "Pengguna LOKA"}</span>
            <VerifiedBadge verified={profile.is_verified} />
          </h2>
          <div style={{ fontSize: 12, color: "#6B7280" }}>
            {profile.role === "company" ? "Mitra Bisnis" : "Pekerja"}
          </div>
          {profile.bio && <p style={{ margin: "6px 0 0", fontSize: 13 }}>{profile.bio}</p>}
          <SocialLinksRow socialLinks={profile.social_links} />
        </div>
        <button type="button" onClick={handleLogout}>Keluar</button>
      </div>

      {toast && (
        <div
          style={{
            marginTop: 12,
            padding: 10,
            borderRadius: 8,
            background: toast.type === "error" ? "#FEF2F2" : "#ECFDF5",
            color: toast.type === "error" ? "#B91C1C" : "#065F46",
          }}
        >
          {toast.message}
        </div>
      )}

      {/* Progress Bar Pekerja warna oranye: 100% jika 5 kerja selesai hari ini */}
      {profile.role === "worker" && (
        <section style={{ border: "1px solid #E5E7EB", borderRadius: 10, padding: 14, marginTop: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
            <span>Target Kerja Selesai Hari Ini</span>
            <strong>
              {dailyProgress.completedToday}/{dailyProgress.target} ({dailyProgress.percent}%)
            </strong>
          </div>
          <div style={{ height: 10, background: "#FFEDD5", borderRadius: 999, overflow: "hidden" }}>
            <div
              style={{
                height: "100%",
                width: `${dailyProgress.percent}%`,
                background: "#F97316",
                transition: "width 0.25s ease",
              }}
            />
          </div>
        </section>
      )}

      {/* Saldo & Tombol Deposit (Company) / Withdraw (Worker) — tanpa teks % di kartu */}
      <section style={{ border: "1px solid #E5E7EB", borderRadius: 10, padding: 14, marginTop: 14 }}>
        <div>Saldo Aktif: <strong>{formatRupiah(profile.balance_active)}</strong></div>
        <div>Saldo Proses: <strong>{formatRupiah(profile.balance_process)}</strong></div>
        <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
          {profile.role === "company" ? (
            <button
              type="button"
              onClick={() => {
                setWalletModalType("deposit");
                setTxAmount("");
                setTxError("");
              }}
            >
              Deposit
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setWalletModalType("withdraw");
                setTxAmount("");
                setTxError("");
              }}
            >
              Withdraw
            </button>
          )}
        </div>
      </section>

      {/* Modal Deposit / Withdraw (persentase biaya hanya muncul saat dibuka) */}
      {walletModalType && (
        <section style={{ border: "2px solid #F97316", borderRadius: 10, padding: 14, marginTop: 14, background: "#FFFBF7" }}>
          <h4>{walletModalType === "deposit" ? "Deposit Saldo Mitra" : "Tarik Dana Pekerja"}</h4>
          <p style={{ fontSize: 12, color: "#4B5563" }}>
            {walletModalType === "deposit"
              ? "Minimal deposit Rp 500 • Biaya layanan 1,5% (dibulatkan)"
              : "Minimal penarikan Rp 10.000 • Biaya layanan 3% (dibulatkan)"}
          </p>
          {txError && <p style={{ color: "#B91C1C", fontSize: 13 }}>{txError}</p>}
          <form onSubmit={handleWalletSubmit} style={{ display: "flex", gap: 8 }}>
            <input
              type="number"
              placeholder="Nominal (Rp)"
              value={txAmount}
              onChange={(e) => setTxAmount(e.target.value)}
              required
            />
            <button type="submit">Konfirmasi</button>
            <button type="button" onClick={() => setWalletModalType(null)}>
              Batal
            </button>
          </form>
        </section>
      )}

      {/* Daftar Kerja & Edit Deskripsi/Persyaratan Company sebelum ada yang apply */}
      <section style={{ border: "1px solid #E5E7EB", borderRadius: 10, padding: 14, marginTop: 14 }}>
        <h3>Daftar Kerja</h3>
        {jobs.map((job) => {
          const applicantsCount = bookings.filter((b) => String(b.shift_id) === String(job.id)).length;
          const allowEdit = profile.role === "company" && canCompanyEditJob(job.status, applicantsCount);

          return (
            <div key={job.id} style={{ borderBottom: "1px solid #F3F4F6", padding: "10px 0" }}>
              <strong>{job.title || "Kerja"}</strong>
              <p style={{ margin: "4px 0", fontSize: 13 }}>{job.description || "-"}</p>
              {job.requirements && <p style={{ margin: "4px 0", fontSize: 12, color: "#4B5563" }}>Syarat: {job.requirements}</p>}

              {profile.role === "company" && (
                <button
                  type="button"
                  disabled={!allowEdit}
                  onClick={() => startEditJob(job)}
                  title={allowEdit ? "Edit deskripsi & persyaratan" : "Terkunci karena sudah ada pelamar"}
                >
                  {allowEdit ? "Edit Deskripsi & Persyaratan" : "Edit Terkunci (Sudah Ada Pelamar)"}
                </button>
              )}
            </div>
          );
        })}

        {editingJobId && (
          <form onSubmit={handleSaveJobEdit} style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
            <h4>Edit Kerja</h4>
            <textarea
              placeholder="Deskripsi kerja"
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
            />
            <textarea
              placeholder="Persyaratan kerja"
              value={editRequirements}
              onChange={(e) => setEditRequirements(e.target.value)}
            />
            <div style={{ display: "flex", gap: 8 }}>
              <button type="submit">Simpan Perubahan</button>
              <button type="button" onClick={() => setEditingJobId(null)}>Batal</button>
            </div>
          </form>
        )}
      </section>

      {/* Chat Kerja (pekerja hanya bisa kirim setelah di-approve company) */}
      <section style={{ border: "1px solid #E5E7EB", borderRadius: 10, padding: 14, marginTop: 14 }}>
        <h3>Chat Kerja</h3>
        <select
          value={activeBookingId}
          onChange={(e) => setActiveBookingId(e.target.value)}
          style={{ width: "100%", padding: 8, marginBottom: 8 }}
        >
          <option value="">Pilih pengajuan kerja...</option>
          {bookings.map((b) => (
            <option key={b.id} value={b.id}>
              Pengajuan #{b.id} — Status: {b.status}
            </option>
          ))}
        </select>

        {profile.role === "worker" && !workerCanSendChat && activeBookingId && (
          <p style={{ fontSize: 12, color: "#B45309" }}>
            Pekerja hanya dapat mengirim chat setelah pengajuan di-approve oleh mitra.
          </p>
        )}

        <div style={{ maxHeight: 160, overflowY: "auto", marginBottom: 8 }}>
          {messages.map((m) => (
            <div key={m.id} style={{ fontSize: 13, padding: "4px 0" }}>
              {m.body}
            </div>
          ))}
        </div>

        <form onSubmit={handleSendMessage} style={{ display: "flex", gap: 8 }}>
          <input
            type="text"
            placeholder="Tulis pesan..."
            value={chatText}
            onChange={(e) => setChatText(e.target.value)}
            disabled={profile.role === "worker" && !workerCanSendChat}
          />
          <button type="submit" disabled={profile.role === "worker" && !workerCanSendChat}>
            Kirim
          </button>
        </form>
      </section>

      {/* Edit Profil: Bio, Sosmed, Rekening Bank/E-wallet & Info Usaha (dikunci untuk user) */}
      <section style={{ border: "1px solid #E5E7EB", borderRadius: 10, padding: 14, marginTop: 14 }}>
        <h3>Edit Profil</h3>
        <form onSubmit={handleSaveProfile} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <textarea
            maxLength={200}
            placeholder="Bio singkat (maks. 200 karakter)"
            value={bioInput}
            onChange={(e) => setBioInput(e.target.value)}
          />
          <input placeholder="Username Instagram" value={igInput} onChange={(e) => setIgInput(e.target.value)} />
          <input placeholder="Username TikTok" value={ttInput} onChange={(e) => setTtInput(e.target.value)} />
          <input placeholder="Username LinkedIn" value={liInput} onChange={(e) => setLiInput(e.target.value)} />
          <input placeholder="Nomor WhatsApp (62...)" value={waInput} onChange={(e) => setWaInput(e.target.value)} />

          {profile.role === "company" && (
            <input
              type="text"
              readOnly
              value={profile.full_name || ""}
              title="Informasi usaha hanya dapat diubah melalui admin"
              style={{ background: "#F3F4F6" }}
            />
          )}

          <h4>Rekening Bank / E-Wallet</h4>
          {hasPendingWithdraw && (
            <div style={{ fontSize: 12, color: "#B45309" }}>
              Rekening dikunci sementara karena ada pengajuan withdraw yang masih diproses.
            </div>
          )}
          <input
            placeholder="Nama Bank / E-Wallet"
            value={bankNameInput}
            disabled={hasPendingWithdraw}
            onChange={(e) => setBankNameInput(e.target.value)}
          />
          <input
            placeholder="Nomor Rekening / E-Wallet"
            value={bankNumberInput}
            disabled={hasPendingWithdraw}
            onChange={(e) => setBankNumberInput(e.target.value)}
          />
          <input
            placeholder="Nama Pemilik Rekening"
            value={bankHolderInput}
            disabled={hasPendingWithdraw}
            onChange={(e) => setBankHolderInput(e.target.value)}
          />

          <button type="submit">Simpan Profil</button>
        </form>
      </section>

      {/* Verifikasi Opsional Badge Verified */}
      <section style={{ border: "1px solid #E5E7EB", borderRadius: 10, padding: 14, marginTop: 14 }}>
        <h3>Verifikasi Badge (Opsional)</h3>
        <p style={{ fontSize: 12, color: "#4B5563" }}>
          Status saat ini: <strong>{profile.is_verified ? "Verified" : profile.verification_status || "Belum Diajukan"}</strong>.
          Dokumen otomatis dihapus setelah disetujui.
        </p>
        {!profile.is_verified && (
          <form onSubmit={handleSubmitVerification} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {profile.role === "worker" ? (
              <>
                <label style={{ fontSize: 12 }}>
                  Upload KTP:
                  <input type="file" accept="image/*" onChange={(e) => setKtpFile(e.target.files?.[0] || null)} />
                </label>
                <label style={{ fontSize: 12 }}>
                  Upload Selfie dengan KTP:
                  <input type="file" accept="image/*" onChange={(e) => setSelfieKtpFile(e.target.files?.[0] || null)} />
                </label>
              </>
            ) : (
              <label style={{ fontSize: 12 }}>
                Upload SIUP:
                <input type="file" accept="image/*,.pdf" onChange={(e) => setSiupFile(e.target.files?.[0] || null)} />
              </label>
            )}
            <button type="submit" disabled={verifSubmitting}>
              {verifSubmitting ? "Mengunggah..." : "Ajukan Verifikasi"}
            </button>
          </form>
        )}
      </section>

      {/* Riwayat Mutasi (maks 5 per halaman) */}
      <section style={{ border: "1px solid #E5E7EB", borderRadius: 10, padding: 14, marginTop: 14 }}>
        <h3>Riwayat Mutasi</h3>
        {pagedLedger.slice.map((item) => (
          <div key={item.id} style={{ fontSize: 13, padding: "6px 0", borderBottom: "1px solid #F3F4F6" }}>
            {item.tx_type} — {formatRupiah(item.net_amount)}
          </div>
        ))}
        <PaginationBar page={pagedLedger.currentPage} totalPages={pagedLedger.totalPages} onPageChange={setLedgerPage} />
      </section>

      {/* Ulasan / Review (maks 5 per halaman) */}
      <section style={{ border: "1px solid #E5E7EB", borderRadius: 10, padding: 14, marginTop: 14 }}>
        <h3>Ulasan</h3>
        {pagedReviews.slice.map((rev) => (
          <div key={rev.id} style={{ fontSize: 13, padding: "6px 0", borderBottom: "1px solid #F3F4F6" }}>
            ⭐ {rev.rating || 5}/5 — {rev.comment || rev.note || ""}
          </div>
        ))}
        <PaginationBar page={pagedReviews.currentPage} totalPages={pagedReviews.totalPages} onPageChange={setReviewsPage} />
      </section>
    </div>
  );
}