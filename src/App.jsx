import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  CalendarCheck2,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Crosshair,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  Link2,
  LogOut,
  MapPin,
  MessageSquare,
  PlusCircle,
  RefreshCw,
  Search,
  Send,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  Upload,
  User,
  Users,
  Wallet,
  X,
  XCircle,
} from 'lucide-react'
import { isSupabaseConfigured, supabase } from './lib/supabase'

const DEMO_STORAGE_KEY = 'loka_demo_v8'
const BANK_SUGGESTIONS = ['BCA', 'Mandiri', 'BRI', 'BNI', 'BSI', 'CIMB Niaga', 'Seabank', 'Bank Jago']
const EWALLET_SUGGESTIONS = ['DANA', 'GoPay', 'OVO', 'ShopeePay', 'LinkAja']
const CITIES = [
  'Jakarta Selatan',
  'Jakarta Pusat',
  'Jakarta Barat',
  'Jakarta Timur',
  'Jakarta Utara',
  'Tangerang Selatan',
  'Bekasi',
  'Depok',
  'Bandung',
  'Surabaya',
]

const WEEK_DAYS = [
  { key: '2026-12-18', label: 'Jum', num: '18' },
  { key: '2026-12-19', label: 'Sab', num: '19' },
  { key: '2026-12-20', label: 'Min', num: '20' },
  { key: '2026-12-21', label: 'Sen', num: '21' },
  { key: '2026-12-22', label: 'Sel', num: '22' },
  { key: '2026-12-23', label: 'Rab', num: '23' },
]

const isValidGoogleDriveUrl = (url) => {
  const clean = String(url || '').trim()
  if (!clean) return false
  try {
    const parsed = new URL(clean)
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'drive.google.com' || parsed.hostname === 'docs.google.com')
    )
  } catch {
    return false
  }
}

const getProofStatusBadge = (status) => {
  switch (status) {
    case 'submitted':
      return { label: 'Menunggu Cek Link', cls: 'bg-[#FF621E]/15 text-[#FF621E]' }
    case 'link_ok':
      return { label: 'Link OK', cls: 'bg-emerald-100 text-emerald-700' }
    case 'need_access':
      return { label: 'Perlu Akses Ulang', cls: 'bg-amber-100 text-amber-800' }
    case 'archived':
      return { label: 'Diarsipkan (14 hari)', cls: 'bg-[#E5E5E5] text-[#525252]' }
    default:
      return null
  }
}

const LokaMark = ({ squircle = false, size = 32 }) => {
  if (squircle) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        aria-label="LOKA"
        className="shrink-0"
      >
        <rect width="64" height="64" rx="16" fill="#111111" />
        <path d="M16 20l10 8v-8l10 8 12-8v24l-12-8v8l-10-8-10 8z" fill="#FF621E" />
      </svg>
    )
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-label="LOKA"
      className="shrink-0"
    >
      <path d="M10 16l13 10V16l13 10 18-10v32L36 38v10L23 38 10 48z" fill="#FF621E" />
    </svg>
  )
}

const VerifiedBadge = () => (
  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#FF621E]/15 text-[#FF621E] text-[10px] font-extrabold">
    <CheckCircle2 className="w-3 h-3" /> Verified
  </span>
)

const checkIsAdminRoute = () => {
  if (typeof window === 'undefined') return false
  const path = window.location.pathname.replace(/\/+$/, '').toLowerCase()
  const hash = window.location.hash.toLowerCase()
  return (
    path === '/admin-loka' ||
    hash.startsWith('#/admin-loka') ||
    hash.startsWith('#admin-loka')
  )
}

const formatRp = (n) => 'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID')

const formatCompactRp = (n) => {
  const val = Number(n) || 0
  if (val >= 1000000) return 'Rp ' + (val / 1000000).toFixed(1).replace('.', ',') + 'jt'
  if (val >= 1000) return 'Rp ' + Math.round(val / 1000) + 'rb'
  return formatRp(val)
}

const getInitials = (name) => {
  const parts = String(name || 'LK').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'LK'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

const getNowTime = () => {
  const now = new Date()
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
}

const formatTimeLabel = (val) => {
  if (!val) return ''
  const d = new Date(val)
  if (Number.isNaN(d.getTime())) return String(val)
  const now = new Date()
  if (d.toDateString() === now.toDateString()) {
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  }
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
}

const compressProofImage = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'))
    reader.onload = () => {
      const img = new window.Image()
      img.onerror = () => reject(new Error('Format gambar tidak valid.'))
      img.onload = () => {
        const render = (maxW, q) => {
          const scale = img.width > maxW ? maxW / img.width : 1
          const w = Math.max(1, Math.round(img.width * scale))
          const h = Math.max(1, Math.round(img.height * scale))
          const canvas = document.createElement('canvas')
          canvas.width = w
          canvas.height = h
          const ctx = canvas.getContext('2d')
          ctx.fillStyle = '#FFFFFF'
          ctx.fillRect(0, 0, w, h)
          ctx.drawImage(img, 0, 0, w, h)
          return canvas.toDataURL('image/jpeg', q)
        }
        let out = render(720, 0.6)
        if (out.length > 380000) out = render(540, 0.42)
        if (out.length > 440000) {
          reject(new Error('Ukuran gambar terlalu besar setelah dikompres.'))
          return
        }
        resolve(out)
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })

const normalizeShiftRow = (s) => ({
  id: s.id,
  companyId: s.company_id || null,
  title: s.title || '',
  companyName: s.company_name || 'Mitra Bisnis',
  category: s.category || 'Lainnya',
  city: s.city || 'Jakarta Selatan',
  area: s.area || s.city || 'Jakarta Selatan',
  date: s.shift_date || '2026-12-18',
  startsIn: s.starts_in || 'Terbuka',
  startTime: s.start_time || '09:00',
  endTime: s.end_time || '14:00',
  hourlyPay: Number(s.hourly_pay) || 0,
  grossPay: Number(s.gross_pay) || 0,
  spotsTotal: Number(s.spots_total) || 1,
  spotsRemaining: Number(s.spots_remaining) || 0,
  status: s.status || 'open',
  description: s.description || '',
  requirements: s.requirements || '',
  perks: Array.isArray(s.perks) ? s.perks : [],
  hasApplicants: Boolean(s.has_applicants),
})

const normalizeBookingRow = (b) => ({
  id: b.id,
  shiftId: b.shift_id,
  workerId: b.worker_id,
  companyId: b.company_id,
  title: b.title || '',
  companyName: b.company_name || 'Mitra Bisnis',
  workerName: b.worker_name || 'Pekerja',
  timeRange: b.time_range || '',
  grossPay: Number(b.gross_pay) || 0,
  status: b.status || 'booked',
  isApproved: Boolean(b.is_approved ?? true),
  completedDate: b.completed_date || null,
  proofUrl: b.proof_url || '',
  proofNote: b.proof_note || '',
  proofStatus: b.proof_status || 'none',
  proofSubmittedAt: formatTimeLabel(b.proof_submitted_at),
  proofArchiveUntil: b.proof_archive_until ? formatTimeLabel(b.proof_archive_until) : '',
})

const normalizeLedgerRow = (l) => ({
  id: l.id,
  userId: l.user_id || '',
  owner: l.owner_role || 'worker',
  type: l.tx_type || 'deposit',
  gross: Number(l.gross_amount) || 0,
  fee: Number(l.fee_amount) || 0,
  net: Number(l.net_amount) || 0,
  note: l.note || '',
  createdAt: formatTimeLabel(l.created_at),
})

const normalizeReviewRow = (r) => ({
  id: r.id,
  target: r.target_role || 'worker',
  fromName: r.from_name || 'Pengguna LOKA',
  rating: Number(r.rating) || 5,
  comment: r.comment || '',
  date: formatTimeLabel(r.created_at),
})

const normalizeNotifRow = (n) => ({
  id: n.id,
  title: n.title || '',
  body: n.body || '',
  time: formatTimeLabel(n.created_at),
  unread: !n.is_read,
})

const normalizeWalletReqRow = (r) => ({
  id: r.id,
  userId: r.user_id,
  ownerRole: r.owner_role || 'worker',
  reqType: r.req_type || 'deposit',
  grossAmount: Number(r.gross_amount) || 0,
  feeAmount: Number(r.fee_amount) || 0,
  netAmount: Number(r.net_amount) || 0,
  bankName: r.bank_name || '',
  accountNumber: r.account_number || '',
  accountHolder: r.account_holder || '',
  proofData: r.proof_data || '',
  note: r.note || '',
  adminNote: r.admin_note || '',
  status: r.status || 'pending',
  createdAt: formatTimeLabel(r.created_at),
})

const DEFAULT_SETTINGS = {
  bankName: '',
  bankAccountNumber: '',
  bankAccountHolder: '',
  adminWhatsapp: '',
  depositInstruction:
    'Transfer sesuai total bayar lalu unggah bukti transfer agar admin segera memverifikasi.',
}

const DEMO_INITIAL_DATA = {
  location: 'Jakarta Selatan',
  categories: ['Restoran', 'Café', 'Clothing', 'Event', 'Retail'],
  settings: {
    bankName: 'BCA (Simulasi Demo)',
    bankAccountNumber: '0000000000',
    bankAccountHolder: 'LOKA Demo Platform',
    adminWhatsapp: '',
    depositInstruction:
      'Ini rekening simulasi demo. Di produksi, atur rekening asli melalui Admin Panel -> Rekening.',
  },
  workerProfile: {
    name: 'Dimas Pratama',
    city: 'Jakarta Selatan',
    phone: '0812-8890-1122',
    gender: 'Laki-laki',
    birthDate: '2001-05-14',
    bio: 'Pekerja berpengalaman di F&B, kasir, dan event. Disiplin waktu dan cepat beradaptasi dengan tim baru.',
    socials: { instagram: '@dimas.loka', tiktok: '@dimas.kerja', linkedin: '' },
    payoutType: 'bank',
    bankName: 'BCA',
    bankAccountNumber: '5510998877',
    bankAccountHolder: 'Dimas Pratama',
    isVerified: false,
    completedShifts: 18,
    completedToday: 2,
    attendanceRate: 98,
    totalEarned: 3420000,
    rating: 4.9,
    reviewCount: 16,
  },
  companyProfile: {
    name: 'Kopi Senja Kemang',
    category: 'Café',
    city: 'Jakarta Selatan',
    address: 'Jl. Kemang Raya No. 45, Bangka',
    pic: 'Raka Wijaya',
    phone: '0811-7766-5544',
    bio: 'Kedai kopi & eatery dengan jam ramai sore hingga malam. Suasana kerja suportif dan pembayaran cepat disetujui.',
    socials: { instagram: '@kopisenjakemang', tiktok: '', linkedin: '' },
    payoutType: 'bank',
    bankName: 'Mandiri',
    bankAccountNumber: '1240088221100',
    bankAccountHolder: 'Kopi Senja Kemang',
    isVerified: false,
    totalShiftsPosted: 42,
    totalHired: 86,
    rating: 4.8,
    reviewCount: 31,
  },
  workerBalanceActive: 350000,
  workerBalanceProcess: 0,
  companyBalanceActive: 1800000,
  companyBalanceProcess: 575000,
  shifts: [
    {
      id: 'sh-1',
      companyId: 'demo-co-1',
      title: 'Prasmanan & Waiter Malam',
      companyName: 'Dapur Nusantara SCBD',
      category: 'Restoran',
      city: 'Jakarta Selatan',
      area: 'SCBD • 1,2 km',
      date: '2026-12-18',
      startsIn: 'Mulai dalam 2j',
      startTime: '18:00',
      endTime: '23:00',
      hourlyPay: 60000,
      grossPay: 300000,
      spotsTotal: 4,
      spotsRemaining: 2,
      status: 'open',
      hasApplicants: false,
      description:
        'Membantu penyajian meja tamu, membersihkan area makan, dan koordinasi pesanan dengan tim dapur pada jam makan malam.',
      requirements:
        'Kemeja hitam polos, celana bahan gelap, sepatu tertutup, datang 15 menit lebih awal untuk briefing.',
      perks: ['Makan malam kru 1x', 'Air mineral bebas', 'Parkir gratis'],
    },
    {
      id: 'sh-2',
      companyId: 'demo-co-2',
      title: 'Barista & Kasir Sore',
      companyName: 'Kopi Senja Kemang',
      category: 'Café',
      city: 'Jakarta Selatan',
      area: 'Kemang • 2,4 km',
      date: '2026-12-18',
      startsIn: 'Mulai dalam 4j',
      startTime: '16:00',
      endTime: '21:00',
      hourlyPay: 55000,
      grossPay: 275000,
      spotsTotal: 3,
      spotsRemaining: 2,
      status: 'open',
      hasApplicants: true,
      description:
        'Mengoperasikan mesin espresso dasar, menerima pesanan di kasir POS, dan menjaga kebersihan bar area depan.',
      requirements:
        'Pengalaman minimal 3 bulan di F&B / kasir, ramah, dan terbiasa memakai sistem POS.',
      perks: ['Minuman kopi 1 cup', 'Ruang istirahat AC'],
    },
  ],
  bookings: [
    {
      id: 'bk-demo-1',
      shiftId: 'sh-2',
      workerId: 'demo-wk-1',
      companyId: 'demo-co-2',
      title: 'Barista & Kasir Sore',
      companyName: 'Kopi Senja Kemang',
      workerName: 'Bima Saputra',
      timeRange: '16:00–21:00',
      grossPay: 275000,
      status: 'waiting_approval',
      isApproved: true,
      completedDate: null,
      proofUrl: 'https://drive.google.com/drive/folders/demo-loka-bukti',
      proofNote: 'Dokumentasi closing bar & laporan kasir sudah diupload.',
      proofStatus: 'submitted',
      proofSubmittedAt: 'Hari ini',
      proofArchiveUntil: '',
    },
  ],
  verificationRequests: [],
  walletRequests: [],
  notifications: [
    {
      id: 'nt-1',
      title: 'Pekerjaan baru di dekatmu',
      body: 'Prasmanan & Waiter Malam (Rp 60rb/jam) baru saja dibuka di SCBD.',
      time: '10 mnt lalu',
      unread: true,
    },
  ],
  threads: [],
  ledger: [
    {
      id: 'tx-1',
      userId: 'demo-wk-me',
      owner: 'worker',
      type: 'release',
      gross: 250000,
      fee: 0,
      net: 250000,
      note: 'Pembayaran disetujui: Barista Pagi',
      createdAt: '16 Des 2026',
    },
  ],
  reviews: [
    {
      id: 'rev-1',
      target: 'worker',
      fromName: 'Kopi Senja Kemang',
      rating: 5,
      comment: 'Datang tepat waktu, kerja rapi, ramah ke pelanggan, dan cepat tanggap.',
      date: '14 Des 2026',
    },
  ],
}

const EMPTY_SB_STATE = {
  profile: null,
  settings: DEFAULT_SETTINGS,
  categories: ['Restoran', 'Café', 'Clothing', 'Event', 'Retail'],
  shifts: [],
  bookings: [],
  ledger: [],
  reviews: [],
  notifications: [],
  messages: [],
  walletRequests: [],
  verificationRequests: [],
  allProfiles: [],
  location: 'Jakarta Selatan',
}

function PasswordInput({ label, value, onChange, placeholder, required = true }) {
  const [show, setShow] = useState(false)
  return (
    <div className="space-y-1">
      <label className="block text-xs font-bold text-[#111111]">{label}</label>
      <div className="relative">
        <input
          type={show ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          required={required}
          className="w-full h-11 rounded-xl border border-[#E5E5E5] bg-white px-3.5 pr-11 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#737373] hover:text-[#111111]"
          aria-label="Tampilkan password"
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </div>
  )
}

export default function App() {
  const [isAdminRoute, setIsAdminRoute] = useState(checkIsAdminRoute)
  const [demoData, setDemoData] = useState(() => {
    try {
      const saved = localStorage.getItem(DEMO_STORAGE_KEY)
      return saved ? { ...DEMO_INITIAL_DATA, ...JSON.parse(saved) } : DEMO_INITIAL_DATA
    } catch {
      return DEMO_INITIAL_DATA
    }
  })

  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured)
  const [authMode, setAuthMode] = useState('none') // none | demo | supabase
  const [session, setSession] = useState(null)
  const [sbState, setSbState] = useState(EMPTY_SB_STATE)
  const [syncing, setSyncing] = useState(false)

  const [authView, setAuthView] = useState('login')
  const [rememberMe, setRememberMe] = useState(true)
  const [authNotice, setAuthNotice] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [demoRole, setDemoRole] = useState('worker')
  const [demoIsAdmin, setDemoIsAdmin] = useState(false)
  const [regRole, setRegRole] = useState('worker')
  const [activeTab, setActiveTab] = useState('home')
  const [toast, setToast] = useState('')

  // Admin UI state
  const [adminTab, setAdminTab] = useState('overview') // overview | proofs | deposit | withdraw | settings
  const [adminNotes, setAdminNotes] = useState({})
  const [settingsForm, setSettingsForm] = useState(DEFAULT_SETTINGS)

  // App UI state
  const [search, setSearch] = useState('')
  const [selectedDay, setSelectedDay] = useState('all')
  const [selectedCategory, setSelectedCategory] = useState('Semua')
  const [sortBy, setSortBy] = useState('highest')
  const [companyFilter, setCompanyFilter] = useState('all')

  const [selectedShift, setSelectedShift] = useState(null)
  const [showLocationModal, setShowLocationModal] = useState(false)
  const [showNotifDrawer, setShowNotifDrawer] = useState(false)

  // Finish shift with Google Drive proof modal
  const [proofModalBooking, setProofModalBooking] = useState(null)
  const [proofUrlDraft, setProofUrlDraft] = useState('')
  const [proofNoteDraft, setProofNoteDraft] = useState('')

  // Profile & flexible Bank / E-Wallet state
  const [isEditingProfile, setIsEditingProfile] = useState(false)
  const [profileForm, setProfileForm] = useState({
    bio: '',
    instagram: '',
    tiktok: '',
    linkedin: '',
    payoutType: 'bank',
    bankName: 'BCA',
    bankAccountNumber: '',
    bankAccountHolder: '',
  })

  // Wallet modal state
  const [walletModal, setWalletModal] = useState(null)
  const [walletAmount, setWalletAmount] = useState('10000')
  const [walletPayoutType, setWalletPayoutType] = useState('bank')
  const [walletBank, setWalletBank] = useState('BCA')
  const [walletAccNumber, setWalletAccNumber] = useState('')
  const [walletAccHolder, setWalletAccHolder] = useState('')
  const [walletNote, setWalletNote] = useState('')
  const [walletProof, setWalletProof] = useState('')
  const [proofLoading, setProofLoading] = useState(false)

  const [activeThread, setActiveThread] = useState(null)
  const [chatDraft, setChatDraft] = useState('')

  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [regForm, setRegForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    gender: 'laki-laki',
    birthDate: '',
    companyName: '',
    category: 'Café',
    address: '',
    city: 'Jakarta Selatan',
    picName: '',
    password: '',
    confirmPassword: '',
  })

  const [shiftForm, setShiftForm] = useState({
    title: '',
    category: 'Café',
    date: new Date().toISOString().slice(0, 10),
    startTime: '16:00',
    endTime: '21:00',
    grossPay: '250000',
    spots: '2',
    description: '',
    requirements: '',
  })

  const notify = useCallback((msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3200)
  }, [])

  const copyText = useCallback(
    async (text, label = 'Disalin') => {
      try {
        await navigator.clipboard.writeText(String(text || ''))
        notify(`${label}: ${text}`)
      } catch {
        notify('Gagal menyalin otomatis. Salin manual.')
      }
    },
    [notify]
  )

  useEffect(() => {
    const onRoute = () => setIsAdminRoute(checkIsAdminRoute())
    window.addEventListener('hashchange', onRoute)
    window.addEventListener('popstate', onRoute)
    return () => {
      window.removeEventListener('hashchange', onRoute)
      window.removeEventListener('popstate', onRoute)
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(demoData))
    } catch {
      // ignore storage quota errors
    }
  }, [demoData])

  const loadSupabaseData = useCallback(
    async (user) => {
      if (!isSupabaseConfigured || !user) return false
      setSyncing(true)
      try {
        let { data: prof, error: profErr } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle()

        if (profErr) {
          notify('Gagal baca profil: ' + profErr.message)
          return false
        }

        const queries = [
          supabase.from('shifts').select('*').order('created_at', { ascending: false }),
          supabase.from('shift_bookings').select('*').order('created_at', { ascending: false }),
          supabase.from('wallet_ledger').select('*').order('created_at', { ascending: false }),
          supabase.from('reviews').select('*').order('created_at', { ascending: false }),
          supabase
            .from('notifications')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false }),
          supabase
            .from('messages')
            .select('*')
            .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
            .order('created_at', { ascending: true }),
          supabase.from('platform_settings').select('*').eq('id', 1).maybeSingle(),
          supabase.from('wallet_requests').select('*').order('created_at', { ascending: false }),
          supabase.from('job_categories').select('*').order('sort_order', { ascending: true }),
          supabase.from('verification_requests').select('*').order('created_at', { ascending: false }),
        ]

        if (prof?.is_admin) {
          queries.push(
            supabase.from('profiles').select('*').order('created_at', { ascending: false })
          )
        }

        const [
          shiftsRes,
          bookingsRes,
          ledgerRes,
          reviewsRes,
          notifsRes,
          msgsRes,
          settingsRes,
          wrRes,
          catsRes,
          verRes,
          allProfRes,
        ] = await Promise.all(queries)

        const sRow = settingsRes?.data
        const loadedSettings = sRow
          ? {
              bankName: sRow.bank_name || '',
              bankAccountNumber: sRow.bank_account_number || '',
              bankAccountHolder: sRow.bank_account_holder || '',
              adminWhatsapp: sRow.admin_whatsapp || '',
              depositInstruction:
                sRow.deposit_instruction || DEFAULT_SETTINGS.depositInstruction,
            }
          : DEFAULT_SETTINGS

        const loadedCats =
          catsRes?.data && catsRes.data.length > 0
            ? catsRes.data.filter((c) => c.is_active !== false).map((c) => c.name)
            : ['Restoran', 'Café', 'Clothing', 'Event', 'Retail']

        setSettingsForm(loadedSettings)
        setSbState({
          profile: prof,
          settings: loadedSettings,
          categories: loadedCats,
          shifts: (shiftsRes?.data || []).map(normalizeShiftRow),
          bookings: (bookingsRes?.data || []).map(normalizeBookingRow),
          ledger: (ledgerRes?.data || []).map(normalizeLedgerRow),
          reviews: (reviewsRes?.data || []).map(normalizeReviewRow),
          notifications: (notifsRes?.data || []).map(normalizeNotifRow),
          messages: msgsRes?.data || [],
          walletRequests: (wrRes?.data || []).map(normalizeWalletReqRow),
          verificationRequests: verRes?.data || [],
          allProfiles: allProfRes?.data || [],
          location: prof?.city || 'Jakarta Selatan',
        })
        return true
      } finally {
        setSyncing(false)
      }
    },
    [notify]
  )

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setAuthLoading(false)
      return
    }
    let mounted = true
    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return
      if (data?.session?.user) {
        setSession(data.session)
        const ok = await loadSupabaseData(data.session.user)
        if (mounted && ok) setAuthMode('supabase')
      }
      if (mounted) setAuthLoading(false)
    })
    return () => {
      mounted = false
    }
  }, [loadSupabaseData])

  const isReal = authMode === 'supabase'
  const myUserId = isReal ? session?.user?.id || null : null
  const isAdminUser = isReal ? Boolean(sbState.profile?.is_admin) : demoIsAdmin
  const role = isReal ? sbState.profile?.role || 'worker' : demoRole
  const currentLocation = isReal ? sbState.location : demoData.location
  const platformSettings = isReal ? sbState.settings : demoData.settings || DEFAULT_SETTINGS

  const allShifts = isReal ? sbState.shifts : demoData.shifts
  const allBookings = isReal ? sbState.bookings : demoData.bookings
  const allLedger = isReal ? sbState.ledger : demoData.ledger
  const allWalletRequests = isReal ? sbState.walletRequests : demoData.walletRequests || []

  const myBookings = useMemo(() => {
    if (isReal && myUserId) {
      return allBookings.filter((b) => b.workerId === myUserId || b.companyId === myUserId)
    }
    return allBookings
  }, [isReal, allBookings, myUserId])

  const displayName = useMemo(() => {
    if (isReal && sbState.profile) {
      if (role === 'company') return sbState.profile.company_name || sbState.profile.full_name || 'Mitra Bisnis'
      return sbState.profile.full_name || session?.user?.email || 'Pekerja LOKA'
    }
    return role === 'worker' ? demoData.workerProfile.name : demoData.companyProfile.name
  }, [isReal, sbState.profile, role, session, demoData])

  const currentBankInfo = isReal
    ? {
        payoutType: sbState.profile?.payout_type || 'bank',
        bankName: sbState.profile?.bank_name || '',
        bankAccountNumber: sbState.profile?.bank_account_number || '',
        bankAccountHolder: sbState.profile?.bank_account_holder || '',
      }
    : role === 'worker'
      ? {
          payoutType: demoData.workerProfile.payoutType || 'bank',
          bankName: demoData.workerProfile.bankName || '',
          bankAccountNumber: demoData.workerProfile.bankAccountNumber || '',
          bankAccountHolder: demoData.workerProfile.bankAccountHolder || '',
        }
      : {
          payoutType: demoData.companyProfile.payoutType || 'bank',
          bankName: demoData.companyProfile.bankName || '',
          bankAccountNumber: demoData.companyProfile.bankAccountNumber || '',
          bankAccountHolder: demoData.companyProfile.bankAccountHolder || '',
        }

  const balanceActive = isReal
    ? Number(sbState.profile?.balance_active) || 0
    : role === 'worker'
      ? demoData.workerBalanceActive
      : demoData.companyBalanceActive

  const balanceProcess = isReal
    ? Number(sbState.profile?.balance_process) || 0
    : role === 'worker'
      ? demoData.workerBalanceProcess
      : demoData.companyBalanceProcess

  const myWalletRequests = useMemo(() => {
    if (isReal) return allWalletRequests.filter((r) => r.userId === myUserId)
    return allWalletRequests.filter((r) => r.ownerRole === role)
  }, [isReal, allWalletRequests, myUserId, role])

  const hasPendingWithdraw = useMemo(
    () => myWalletRequests.some((r) => r.reqType === 'withdraw' && r.status === 'pending'),
    [myWalletRequests]
  )

  const openShifts = useMemo(() => allShifts.filter((s) => s.status !== 'closed'), [allShifts])
  const filteredShifts = useMemo(() => {
    const list = openShifts.filter((s) => {
      const matchDay = selectedDay === 'all' || s.date === selectedDay
      const matchCat = selectedCategory === 'Semua' || s.category === selectedCategory
      const q = search.trim().toLowerCase()
      return (
        matchDay &&
        matchCat &&
        (!q ||
          s.title.toLowerCase().includes(q) ||
          s.companyName.toLowerCase().includes(q) ||
          s.city.toLowerCase().includes(q))
      )
    })
    return sortBy === 'highest' ? [...list].sort((a, b) => b.grossPay - a.grossPay) : list
  }, [openShifts, selectedDay, selectedCategory, search, sortBy])

  const bookingsWithProof = useMemo(
    () => allBookings.filter((b) => Boolean(b.proofUrl)),
    [allBookings]
  )

  // ==================== HANDLERS ====================
  const handleLogin = async (e) => {
    e.preventDefault()
    setAuthNotice(null)
    if (!isSupabaseConfigured) {
      setAuthNotice({ type: 'error', text: 'Supabase belum terhubung.' })
      return
    }
    setSubmitting(true)
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: loginEmail.trim(),
        password: loginPassword,
      })
      if (error) {
        setAuthNotice({ type: 'error', text: error.message })
        return
      }
      if (data?.user && data?.session) {
        setSession(data.session)
        const ok = await loadSupabaseData(data.user)
        if (ok) {
          setAuthMode('supabase')
          setActiveTab('home')
          notify('Berhasil masuk.')
        }
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleLogout = async () => {
    if (isReal && isSupabaseConfigured) await supabase.auth.signOut()
    setSession(null)
    setSbState(EMPTY_SB_STATE)
    setAuthMode('none')
    setDemoIsAdmin(false)
    notify('Berhasil keluar.')
  }

  const startEditProfile = () => {
    setProfileForm({
      bio: (isReal ? sbState.profile?.bio : role === 'worker' ? demoData.workerProfile.bio : demoData.companyProfile.bio) || '',
      instagram: (isReal ? sbState.profile?.social_links?.instagram : role === 'worker' ? demoData.workerProfile.socials?.instagram : demoData.companyProfile.socials?.instagram) || '',
      tiktok: (isReal ? sbState.profile?.social_links?.tiktok : role === 'worker' ? demoData.workerProfile.socials?.tiktok : demoData.companyProfile.socials?.tiktok) || '',
      linkedin: (isReal ? sbState.profile?.social_links?.linkedin : role === 'worker' ? demoData.workerProfile.socials?.linkedin : demoData.companyProfile.socials?.linkedin) || '',
      payoutType: currentBankInfo.payoutType || 'bank',
      bankName: currentBankInfo.bankName || '',
      bankAccountNumber: currentBankInfo.bankAccountNumber || '',
      bankAccountHolder: currentBankInfo.bankAccountHolder || displayName,
    })
    setIsEditingProfile(true)
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    const cleanProvider = profileForm.bankName.trim().toUpperCase()
    if (!hasPendingWithdraw && (!cleanProvider || !profileForm.bankAccountNumber.trim())) {
      return notify('Isi nama Bank/E-Wallet dan nomor rekening/HP terlebih dahulu.')
    }

    if (isReal && myUserId) {
      setSubmitting(true)
      try {
        const payload = {
          bio: profileForm.bio.trim().slice(0, 200),
          social_links: {
            instagram: profileForm.instagram.trim(),
            tiktok: profileForm.tiktok.trim(),
            linkedin: profileForm.linkedin.trim(),
          },
        }
        if (!hasPendingWithdraw) {
          payload.payout_type = profileForm.payoutType
          payload.bank_name = cleanProvider
          payload.bank_account_number = profileForm.bankAccountNumber.trim()
          payload.bank_account_holder = profileForm.bankAccountHolder.trim()
        }
        const { error } = await supabase.from('profiles').update(payload).eq('id', myUserId)
        if (error) return notify('Gagal menyimpan profil: ' + error.message)
        await loadSupabaseData(session.user)
        setIsEditingProfile(false)
        notify('Profil & metode pencairan disimpan.')
      } finally {
        setSubmitting(false)
      }
      return
    }

    setDemoData((prev) => ({
      ...prev,
      [role === 'worker' ? 'workerProfile' : 'companyProfile']: {
        ...prev[role === 'worker' ? 'workerProfile' : 'companyProfile'],
        bio: profileForm.bio.trim().slice(0, 200),
        socials: {
          instagram: profileForm.instagram.trim(),
          tiktok: profileForm.tiktok.trim(),
          linkedin: profileForm.linkedin.trim(),
        },
        ...(!hasPendingWithdraw
          ? {
              payoutType: profileForm.payoutType,
              bankName: cleanProvider,
              bankAccountNumber: profileForm.bankAccountNumber.trim(),
              bankAccountHolder: profileForm.bankAccountHolder.trim(),
            }
          : {}),
      },
    }))
    setIsEditingProfile(false)
    notify('Profil & metode pencairan diperbarui (Demo).')
  }

  const openFinishProofModal = (booking) => {
    setProofModalBooking(booking)
    setProofUrlDraft(booking.proofUrl || '')
    setProofNoteDraft(booking.proofNote || '')
  }

  const handleSubmitFinishWithProof = async (e) => {
    e.preventDefault()
    if (!proofModalBooking) return
    const cleanUrl = proofUrlDraft.trim()
    if (!isValidGoogleDriveUrl(cleanUrl)) {
      return notify('Gunakan link Google Drive yang valid (https://drive.google.com/... atau docs.google.com/...).')
    }

    if (isReal && session?.user) {
      setSubmitting(true)
      try {
        const { error } = await supabase.rpc('finish_shift_rpc', {
          p_booking_id: proofModalBooking.id,
          p_proof_url: cleanUrl,
          p_proof_note: proofNoteDraft.trim(),
        })
        if (error) return notify(error.message)
        await loadSupabaseData(session.user)
        setProofModalBooking(null)
        notify('Kerja selesai & link bukti Google Drive dikirim.')
      } finally {
        setSubmitting(false)
      }
      return
    }

    setDemoData((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === proofModalBooking.id
          ? {
              ...b,
              status: 'waiting_approval',
              proofUrl: cleanUrl,
              proofNote: proofNoteDraft.trim(),
              proofStatus: 'submitted',
              proofSubmittedAt: 'Baru saja',
            }
          : b
      ),
    }))
    setProofModalBooking(null)
    notify('Kerja selesai & link Google Drive dikirim (Demo).')
  }

  const handleUpdateProofStatus = async (bookingId, nextStatus) => {
    if (isReal && session?.user) {
      const { error } = await supabase.rpc('update_proof_status_rpc', {
        p_booking_id: bookingId,
        p_status: nextStatus,
      })
      if (error) return notify(error.message)
      await loadSupabaseData(session.user)
      notify(nextStatus === 'link_ok' ? 'Status bukti: Link OK.' : 'Ditandai: Perlu akses ulang.')
      return
    }
    setDemoData((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === bookingId ? { ...b, proofStatus: nextStatus } : b
      ),
    }))
    notify(nextStatus === 'link_ok' ? 'Status bukti: Link OK (Demo).' : 'Ditandai: Perlu akses ulang (Demo).')
  }

  const handleCompanyApprovePayment = async (booking) => {
    if (isReal && session?.user) {
      const { error } = await supabase.rpc('approve_shift_payment_rpc', {
        p_booking_id: booking.id,
      })
      if (error) return notify(error.message)
      await loadSupabaseData(session.user)
      notify('Pembayaran disetujui & bukti diarsipkan (retensi 14 hari).')
      return
    }
    setDemoData((prev) => ({
      ...prev,
      workerBalanceProcess: Math.max(0, prev.workerBalanceProcess - booking.grossPay),
      workerBalanceActive: prev.workerBalanceActive + booking.grossPay,
      companyBalanceProcess: Math.max(0, prev.companyBalanceProcess - booking.grossPay),
      bookings: prev.bookings.map((b) =>
        b.id === booking.id
          ? {
              ...b,
              status: 'approved',
              proofStatus: b.proofUrl ? 'archived' : b.proofStatus,
              proofArchiveUntil: '14 hari',
            }
          : b
      ),
    }))
    notify('Pembayaran disetujui & bukti diarsipkan 14 hari (Demo).')
  }

  const openWalletModal = (type, owner) => {
    setWalletModal({ type, owner })
    setWalletAmount(type === 'withdraw' ? '10000' : '500')
    setWalletPayoutType(currentBankInfo.payoutType || 'bank')
    setWalletBank(currentBankInfo.bankName || '')
    setWalletAccNumber(currentBankInfo.bankAccountNumber || '')
    setWalletAccHolder(currentBankInfo.bankAccountHolder || displayName)
    setWalletNote('')
    setWalletProof('')
  }

  const handleWalletSubmit = async (e) => {
    e.preventDefault()
    const amt = Math.round(Number(walletAmount) || 0)
    const cleanProvider = walletBank.trim().toUpperCase()
    if (walletModal.type === 'withdraw') {
      if (!cleanProvider || !walletAccNumber.trim() || !walletAccHolder.trim()) {
        return notify('Lengkapi nama Bank/E-Wallet, nomor, dan nama pemilik.')
      }
      if (amt > balanceActive) return notify('Saldo Aktif tidak cukup.')
    }

    if (isReal && session?.user) {
      setSubmitting(true)
      try {
        const { error } = await supabase.rpc('request_wallet_tx_rpc', {
          p_type: walletModal.type,
          p_amount: amt,
          p_bank_name: walletModal.type === 'deposit' ? platformSettings.bankName || 'Transfer' : cleanProvider,
          p_account_number: walletModal.type === 'withdraw' ? walletAccNumber.trim() : '',
          p_account_holder: walletAccHolder.trim(),
          p_proof_data: walletModal.type === 'deposit' ? walletProof : '',
          p_note: walletNote.trim(),
        })
        if (error) return notify(error.message)
        await loadSupabaseData(session.user)
        setWalletModal(null)
        notify('Pengajuan dana berhasil dikirim.')
      } finally {
        setSubmitting(false)
      }
      return
    }
    setWalletModal(null)
    notify('Pengajuan dana dikirim (Demo).')
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F7F7F7] flex flex-col items-center justify-center p-4 gap-3">
        <LokaMark squircle={true} size={48} />
        <p className="text-xs font-bold text-[#737373]">Memuat akun LOKA...</p>
      </div>
    )
  }

  // ==================== ADMIN PANEL ====================
  if (isAdminRoute && (isAdminUser || demoIsAdmin)) {
    return (
      <div className="min-h-screen bg-[#F7F7F7] pb-16">
        {toast && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-[#111111] text-white text-xs font-bold px-4 py-2.5 rounded-full">
            {toast}
          </div>
        )}
        <header className="sticky top-0 z-30 bg-[#111111] text-white">
          <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <LokaMark size={24} />
              <span className="text-sm font-extrabold">Admin LOKA</span>
            </div>
            <button
              type="button"
              onClick={() => {
                window.location.hash = ''
                setIsAdminRoute(false)
              }}
              className="px-3 py-1 rounded-full bg-white/10 text-xs font-bold"
            >
              Ke App
            </button>
          </div>
        </header>

        <main className="max-w-lg mx-auto px-4 pt-4 space-y-4">
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {[
              { id: 'proofs', label: `Cek Bukti Kerja (${bookingsWithProof.length})` },
              { id: 'overview', label: 'Ringkasan' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setAdminTab(t.id)}
                className={`px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap border ${
                  adminTab === t.id
                    ? 'bg-[#FF621E] text-white border-[#FF621E]'
                    : 'bg-white text-[#111111] border-[#E5E5E5]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {adminTab === 'proofs' && (
            <div className="space-y-3">
              {bookingsWithProof.length === 0 ? (
                <div className="bg-white border border-dashed border-[#E5E5E5] rounded-2xl p-6 text-center text-xs text-[#737373]">
                  Belum ada bukti kerja Google Drive yang masuk.
                </div>
              ) : (
                bookingsWithProof.map((bk) => {
                  const badge = getProofStatusBadge(bk.proofStatus)
                  return (
                    <div
                      key={bk.id}
                      className="bg-white border border-[#E5E5E5] rounded-2xl p-4 space-y-2.5 text-xs"
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <h3 className="font-extrabold text-sm">{bk.title}</h3>
                          <p className="text-[#737373]">
                            {bk.workerName} → {bk.companyName}
                          </p>
                        </div>
                        {badge && (
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${badge.cls}`}>
                            {badge.label}
                          </span>
                        )}
                      </div>
                      {bk.proofNote && (
                        <p className="text-[#525252] bg-[#F7F7F7] rounded-xl p-2.5">
                          {bk.proofNote}
                        </p>
                      )}
                      <a
                        href={bk.proofUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 font-bold text-[#FF621E] underline break-all"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" /> Buka Link Google Drive
                      </a>
                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#E5E5E5]">
                        <button
                          type="button"
                          onClick={() => handleUpdateProofStatus(bk.id, 'need_access')}
                          className="py-2 rounded-full border border-[#E5E5E5] font-bold"
                        >
                          Perlu Akses Ulang
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateProofStatus(bk.id, 'link_ok')}
                          className="py-2 rounded-full bg-[#111111] text-white font-bold"
                        >
                          Tandai Link OK
                        </button>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          )}
        </main>
      </div>
    )
  }

  // ==================== AUTH SCREEN ====================
  if (authMode === 'none') {
    return (
      <div className="min-h-screen bg-[#F7F7F7] flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border border-[#E5E5E5] rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-3">
            <LokaMark squircle={true} size={44} />
            <div>
              <h1 className="text-xl font-extrabold leading-none">LOKA</h1>
              <p className="text-xs font-semibold text-[#737373] mt-0.5">Lowongan Kerja</p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-3">
            <input
              type="email"
              required
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="nama@email.com"
              className="w-full h-11 rounded-xl border border-[#E5E5E5] px-3.5 text-sm"
            />
            <PasswordInput
              label="Password"
              value={loginPassword}
              onChange={setLoginPassword}
              placeholder="Masukkan password"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-full bg-[#FF621E] text-white text-sm font-extrabold"
            >
              {submitting ? 'Memproses...' : 'Masuk'}
            </button>
          </form>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#E5E5E5]">
            <button
              type="button"
              onClick={() => {
                setDemoRole('worker')
                setAuthMode('demo')
              }}
              className="py-2 rounded-full border border-[#E5E5E5] text-xs font-bold"
            >
              Demo Pekerja
            </button>
            <button
              type="button"
              onClick={() => {
                setDemoRole('company')
                setAuthMode('demo')
              }}
              className="py-2 rounded-full border border-[#E5E5E5] text-xs font-bold"
            >
              Demo Mitra
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ==================== MAIN APP ====================
  const waitingJobs = myBookings.filter((b) => b.status === 'waiting_approval')

  return (
    <div className="min-h-screen bg-[#F7F7F7] pb-28">
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-[#111111] text-white text-xs font-bold px-4 py-2.5 rounded-full">
          {toast}
        </div>
      )}

      <header className="sticky top-0 z-30 bg-[#F7F7F7]/95 backdrop-blur-sm border-b border-[#E5E5E5]/70">
        <div className="max-w-md mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <LokaMark size={26} />
            <span className="text-xs font-extrabold">{currentLocation}</span>
          </div>
          {isAdminUser && (
            <button
              type="button"
              onClick={() => {
                setAdminTab('proofs')
                window.location.hash = '#/admin-loka'
                setIsAdminRoute(true)
              }}
              className="px-3 py-1 rounded-full bg-[#111111] text-white text-[11px] font-bold"
            >
              Admin
            </button>
          )}
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 pt-4 space-y-4">
        {/* WORKER: SCHEDULE & UPLOAD GOOGLE DRIVE PROOF */}
        {role === 'worker' && activeTab === 'schedule' && (
          <div className="space-y-3">
            <h2 className="text-xl font-extrabold">Jadwal Kerja Saya</h2>
            {myBookings.map((bk) => {
              const badge = getProofStatusBadge(bk.proofStatus)
              return (
                <div key={bk.id} className="bg-white border border-[#E5E5E5] rounded-2xl p-4 space-y-3">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <h3 className="font-extrabold text-sm">{bk.title}</h3>
                      <p className="text-xs text-[#737373]">
                        {bk.companyName} • {bk.timeRange}
                      </p>
                    </div>
                    <span className="font-extrabold text-sm tabular-nums">{formatRp(bk.grossPay)}</span>
                  </div>

                  {bk.proofUrl && (
                    <div className="bg-[#F7F7F7] rounded-xl p-2.5 text-xs space-y-1">
                      <div className="flex justify-between items-center gap-2">
                        <a
                          href={bk.proofUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-bold text-[#FF621E] flex items-center gap-1 underline truncate"
                        >
                          <Link2 className="w-3.5 h-3.5 shrink-0" /> Bukti Google Drive
                        </a>
                        {badge && (
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${badge.cls}`}>
                            {badge.label}
                          </span>
                        )}
                      </div>
                      {bk.proofNote && <p className="text-[#525252]">{bk.proofNote}</p>}
                    </div>
                  )}

                  <div className="flex justify-between items-center pt-2 border-t border-[#E5E5E5]">
                    <span className="text-[11px] font-bold text-[#525252]">
                      {bk.status === 'booked' && 'Sedang Berjalan'}
                      {bk.status === 'waiting_approval' && 'Menunggu Persetujuan Mitra'}
                      {bk.status === 'approved' && 'Pembayaran Disetujui'}
                    </span>
                    {bk.status === 'booked' && (
                      <button
                        type="button"
                        onClick={() => openFinishProofModal(bk)}
                        className="px-3.5 py-1.5 rounded-full bg-[#FF621E] text-white text-xs font-bold"
                      >
                        Selesai &amp; Kirim Bukti
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* COMPANY: APPROVAL & CHECK DRIVE LINK */}
        {role === 'company' && activeTab === 'home' && (
          <div className="space-y-3">
            <h2 className="text-xl font-extrabold">Persetujuan Hasil Kerja</h2>
            {waitingJobs.length === 0 ? (
              <div className="bg-white border border-dashed border-[#E5E5E5] rounded-2xl p-6 text-center text-xs text-[#737373]">
                Tidak ada pekerjaan menunggu persetujuan.
              </div>
            ) : (
              waitingJobs.map((bk) => {
                const badge = getProofStatusBadge(bk.proofStatus)
                return (
                  <div key={bk.id} className="bg-white border border-[#E5E5E5] rounded-2xl p-4 space-y-3 text-xs">
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <p className="text-sm font-extrabold">{bk.title}</p>
                        <p className="text-[#737373]">
                          Pekerja: <strong>{bk.workerName}</strong> • {formatRp(bk.grossPay)}
                        </p>
                      </div>
                      {badge && (
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${badge.cls}`}>
                          {badge.label}
                        </span>
                      )}
                    </div>

                    {bk.proofUrl && (
                      <div className="bg-[#F7F7F7] rounded-xl p-3 space-y-1.5">
                        <a
                          href={bk.proofUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-bold text-[#FF621E] flex items-center gap-1.5 underline break-all"
                        >
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" /> Buka Bukti di Google Drive
                        </a>
                        {bk.proofNote && <p className="text-[#525252]">{bk.proofNote}</p>}
                        <div className="flex gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleUpdateProofStatus(bk.id, 'need_access')}
                            className="px-2.5 py-1 rounded-full border border-[#E5E5E5] bg-white text-[11px] font-bold"
                          >
                            Perlu Akses Ulang
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateProofStatus(bk.id, 'link_ok')}
                            className="px-2.5 py-1 rounded-full bg-[#111111] text-white text-[11px] font-bold"
                          >
                            Link OK
                          </button>
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => handleCompanyApprovePayment(bk)}
                      className="w-full py-2.5 rounded-full bg-[#FF621E] text-white font-extrabold flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Setujui &amp; Arsipkan Bukti
                    </button>
                  </div>
                )
              })
            )}
          </div>
        )}

        {/* PROFILE: FLEXIBLE BANK / E-WALLET */}
        {activeTab === 'profile' && (
          <div className="bg-white border border-[#E5E5E5] rounded-3xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-extrabold">{displayName}</h2>
                <p className="text-[#737373] capitalize">{role}</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={startEditProfile}
                  className="px-3 py-1.5 rounded-full border border-[#E5E5E5] font-bold"
                >
                  Edit Rekening / E-Wallet
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="p-2 rounded-full border border-[#E5E5E5]"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="bg-[#F7F7F7] rounded-2xl p-3.5 space-y-1">
              <p className="font-bold text-[#111111]">
                Metode Pencairan ({currentBankInfo.payoutType === 'ewallet' ? 'E-Wallet' : 'Bank'}):
              </p>
              <p className="text-[#525252]">
                {currentBankInfo.bankAccountNumber
                  ? `${currentBankInfo.bankName} • ${currentBankInfo.bankAccountNumber} (${currentBankInfo.bankAccountHolder})`
                  : 'Belum diatur'}
              </p>
            </div>
            <div className="bg-[#111111] text-white rounded-2xl p-4 space-y-2">
              <p className="text-white/60">Saldo Aktif</p>
              <p className="text-2xl font-extrabold tabular-nums">{formatRp(balanceActive)}</p>
              {role === 'worker' && (
                <button
                  type="button"
                  onClick={() => openWalletModal('withdraw', 'worker')}
                  className="w-full py-2 rounded-full bg-[#FF621E] text-white font-extrabold"
                >
                  Withdraw
                </button>
              )}
            </div>
          </div>
        )}
      </main>

      {/* BOTTOM NAV */}
      <nav className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-sm bg-[#111111] text-white rounded-full p-1.5 flex items-center justify-between z-40">
        {(role === 'worker'
          ? [
              { id: 'home', label: 'Cari', icon: Search },
              { id: 'schedule', label: 'Jadwal', icon: CalendarCheck2 },
              { id: 'profile', label: 'Profil', icon: User },
            ]
          : [
              { id: 'home', label: 'Persetujuan', icon: Building2 },
              { id: 'profile', label: 'Profil', icon: User },
            ]
        ).map((item) => {
          const Icon = item.icon
          const active = activeTab === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center justify-center gap-1.5 h-11 rounded-full text-xs font-bold transition ${
                active ? 'bg-[#FF621E] text-white px-4 flex-[1.5]' : 'text-white/65 flex-1'
              }`}
            >
              <Icon className="w-4 h-4" />
              {active && <span>{item.label}</span>}
            </button>
          )
        })}
      </nav>

      {/* MODAL: SELESAI KERJA + LINK GOOGLE DRIVE */}
      {proofModalBooking && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <form
            onSubmit={handleSubmitFinishWithProof}
            className="w-full max-w-sm bg-white rounded-3xl p-5 space-y-3 text-xs"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-sm">Kirim Bukti Kerja (Google Drive)</h3>
              <button type="button" onClick={() => setProofModalBooking(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[#525252] leading-relaxed">
              Upload foto/video bukti kerja ke <strong>Google Drive</strong>, pastikan aksesnya{' '}
              <strong>Siapa saja yang memiliki link dapat melihat</strong>, lalu tempel linknya di bawah.
            </p>
            <div className="space-y-1">
              <label className="font-bold">Link Google Drive *</label>
              <input
                type="url"
                required
                placeholder="https://drive.google.com/..."
                value={proofUrlDraft}
                onChange={(e) => setProofUrlDraft(e.target.value)}
                className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold">Catatan Hasil Kerja (opsional)</label>
              <textarea
                rows={2}
                placeholder="Contoh: Foto dokumentasi area & laporan closing sudah lengkap."
                value={proofNoteDraft}
                onChange={(e) => setProofNoteDraft(e.target.value)}
                className="w-full rounded-xl border border-[#E5E5E5] p-2.5 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full h-10 rounded-full bg-[#FF621E] text-white font-extrabold text-sm"
            >
              {submitting ? 'Mengirim...' : 'Kirim & Selesaikan Kerja'}
            </button>
          </form>
        </div>
      )}

      {/* MODAL: EDIT PROFIL & METODE PENCAIRAN BEBAS KETIK */}
      {isEditingProfile && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <form
            onSubmit={handleSaveProfile}
            className="w-full max-w-sm bg-white rounded-3xl p-5 space-y-3 text-xs"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-sm">Edit Profil &amp; Pencairan</h3>
              <button type="button" onClick={() => setIsEditingProfile(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={hasPendingWithdraw}
                onClick={() => setProfileForm({ ...profileForm, payoutType: 'bank', bankName: '' })}
                className={`py-2 rounded-full border font-bold ${
                  profileForm.payoutType === 'bank'
                    ? 'bg-[#111111] text-white border-[#111111]'
                    : 'bg-white text-[#525252] border-[#E5E5E5]'
                }`}
              >
                Bank
              </button>
              <button
                type="button"
                disabled={hasPendingWithdraw}
                onClick={() => setProfileForm({ ...profileForm, payoutType: 'ewallet', bankName: '' })}
                className={`py-2 rounded-full border font-bold ${
                  profileForm.payoutType === 'ewallet'
                    ? 'bg-[#111111] text-white border-[#111111]'
                    : 'bg-white text-[#525252] border-[#E5E5E5]'
                }`}
              >
                E-Wallet
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold">
                Nama {profileForm.payoutType === 'bank' ? 'Bank' : 'E-Wallet'} (ketik bebas)
              </label>
              <input
                disabled={hasPendingWithdraw}
                required
                placeholder={profileForm.payoutType === 'bank' ? 'Contoh: BCA, Mandiri, BRI' : 'Contoh: DANA, GoPay, OVO'}
                value={profileForm.bankName}
                onChange={(e) => setProfileForm({ ...profileForm, bankName: e.target.value })}
                className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-xs"
              />
              <div className="flex flex-wrap gap-1">
                {(profileForm.payoutType === 'bank' ? BANK_SUGGESTIONS : EWALLET_SUGGESTIONS).map((name) => (
                  <button
                    key={name}
                    type="button"
                    disabled={hasPendingWithdraw}
                    onClick={() => setProfileForm({ ...profileForm, bankName: name })}
                    className={`px-2.5 py-1 rounded-full border text-[10px] font-bold ${
                      profileForm.bankName.toUpperCase() === name.toUpperCase()
                        ? 'bg-[#FF621E] text-white border-[#FF621E]'
                        : 'bg-[#F7F7F7] text-[#525252] border-[#E5E5E5]'
                    }`}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>

            <input
              disabled={hasPendingWithdraw}
              required
              placeholder={profileForm.payoutType === 'bank' ? 'Nomor rekening' : 'Nomor HP e-wallet'}
              value={profileForm.bankAccountNumber}
              onChange={(e) => setProfileForm({ ...profileForm, bankAccountNumber: e.target.value })}
              className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-xs tabular-nums"
            />
            <input
              disabled={hasPendingWithdraw}
              required
              placeholder="Nama pemilik akun"
              value={profileForm.bankAccountHolder}
              onChange={(e) => setProfileForm({ ...profileForm, bankAccountHolder: e.target.value })}
              className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-xs"
            />

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-10 rounded-full bg-[#FF621E] text-white font-extrabold text-sm"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Metode Pencairan'}
            </button>
          </form>
        </div>
      )}

      {/* MODAL: WITHDRAW */}
      {walletModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <form
            onSubmit={handleWalletSubmit}
            className="w-full max-w-sm bg-white rounded-3xl p-5 space-y-3 text-xs"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-sm capitalize">{walletModal.type}</h3>
              <button type="button" onClick={() => setWalletModal(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="number"
              min="10000"
              step="100"
              required
              value={walletAmount}
              onChange={(e) => setWalletAmount(e.target.value)}
              className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm tabular-nums"
            />
            <input
              required
              placeholder="Nama Bank / E-Wallet"
              value={walletBank}
              onChange={(e) => setWalletBank(e.target.value)}
              className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-xs"
            />
            <input
              required
              placeholder="Nomor rekening / e-wallet"
              value={walletAccNumber}
              onChange={(e) => setWalletAccNumber(e.target.value)}
              className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-xs tabular-nums"
            />
            <input
              required
              placeholder="Nama pemilik akun"
              value={walletAccHolder}
              onChange={(e) => setWalletAccHolder(e.target.value)}
              className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-xs"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full h-10 rounded-full bg-[#FF621E] text-white font-extrabold text-sm"
            >
              Ajukan Withdraw
            </button>
          </form>
        </div>
      )}
    </div>
  )
}