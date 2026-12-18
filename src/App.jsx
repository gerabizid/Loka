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
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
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

const DEMO_STORAGE_KEY = 'loka_demo_v7'
const DEFAULT_CATEGORIES = ['Semua', 'Restoran', 'Café', 'Clothing', 'Event', 'Retail']
const PAYOUT_BANKS = [
  'BCA',
  'Mandiri',
  'BRI',
  'BNI',
  'BSI',
  'CIMB Niaga',
  'Seabank',
  'Bank Jago',
  'GoPay',
  'OVO',
  'DANA',
  'ShopeePay',
  'Lainnya',
]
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
  if (!url || typeof url !== 'string') return false
  try {
    const parsed = new URL(url.trim())
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false
    const host = parsed.hostname.toLowerCase()
    return (
      host === 'drive.google.com' ||
      host.endsWith('.drive.google.com') ||
      host === 'docs.google.com'
    )
  } catch {
    return false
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
        <path
          d="M16 20l10 8v-8l10 8 12-8v24l-12-8v8l-10-8-10 8z"
          fill="#FF621E"
        />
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
      <path
        d="M10 16l13 10V16l13 10 18-10v32L36 38v10L23 38 10 48z"
        fill="#FF621E"
      />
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
  proofDriveUrl: b.proof_drive_url || '',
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
  adminProofData: r.admin_proof_data || '',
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
    {
      id: 'sh-3',
      companyId: 'demo-co-3',
      title: 'Crew Display & Stok Weekend',
      companyName: 'Rupa Sandang Blok M',
      category: 'Clothing',
      city: 'Jakarta Selatan',
      area: 'Blok M • 3,1 km',
      date: '2026-12-19',
      startsIn: 'Besok siang',
      startTime: '13:00',
      endTime: '18:00',
      hourlyPay: 45000,
      grossPay: 225000,
      spotsTotal: 2,
      spotsRemaining: 1,
      status: 'open',
      hasApplicants: false,
      description:
        'Membantu merapikan display pakaian, melipat stok ukuran baru, dan melayani pertanyaan pelanggan di lantai penjualan.',
      requirements:
        'Berpenampilan rapi, komunikatif, dan bersedia berdiri selama jam operasional.',
      perks: ['Snack & minum', 'Bonus lembur jika ada'],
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
      status: 'booked',
      isApproved: true,
      completedDate: null,
      proofDriveUrl: '',
    },
  ],
  verificationRequests: [],
  walletRequests: [
    {
      id: 'wr-demo-1',
      userId: 'demo-co-2',
      ownerRole: 'company',
      reqType: 'deposit',
      grossAmount: 500000,
      feeAmount: 7500,
      netAmount: 507500,
      bankName: 'BCA',
      accountNumber: '',
      accountHolder: 'Raka Wijaya',
      proofData: '',
      adminProofData: '',
      note: 'Transfer m-BCA untuk kerja akhir pekan',
      adminNote: '',
      status: 'pending',
      createdAt: 'Baru saja',
    },
  ],
  notifications: [
    {
      id: 'nt-1',
      title: 'Pekerjaan baru di dekatmu',
      body: 'Prasmanan & Waiter Malam (Rp 60rb/jam) baru saja dibuka di SCBD.',
      time: '10 mnt lalu',
      unread: true,
    },
    {
      id: 'nt-2',
      title: 'Pembayaran Disetujui',
      body: 'Saldo Aktif bertambah Rp 250.000 dari Barista Pagi.',
      time: '2 jam lalu',
      unread: true,
    },
  ],
  threads: [
    {
      id: 'demo-co-1',
      name: 'Dapur Nusantara SCBD',
      roleLabel: 'Mitra Restoran',
      unread: 1,
      isArchived: false,
      messages: [
        {
          id: 'm-1',
          sender: 'other',
          text: 'Halo! Untuk briefing hari ini kumpul di pintu samping jam 17:45 ya.',
          time: '15:40',
        },
        {
          id: 'm-2',
          sender: 'me',
          text: 'Siap kak, saya sudah jalan dari rumah. Terima kasih infonya!',
          time: '15:42',
        },
      ],
    },
  ],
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
    {
      id: 'tx-2',
      userId: 'demo-co-2',
      owner: 'company',
      type: 'deposit',
      gross: 1800000,
      fee: 27000,
      net: 1800000,
      note: 'Deposit disetujui (+1,5% biaya layanan)',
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
    {
      id: 'rev-2',
      target: 'company',
      fromName: 'Dimas Pratama',
      rating: 5,
      comment: 'Arahan jelas dari awal, tim ramah, pembayaran cepat disetujui begitu kerja selesai.',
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
  const [legalModal, setLegalModal] = useState(null) // 'privacy' | 'terms' | null
  const [authNotice, setAuthNotice] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [demoRole, setDemoRole] = useState('worker')
  const [demoIsAdmin, setDemoIsAdmin] = useState(false)
  const [regRole, setRegRole] = useState('worker')
  const [activeTab, setActiveTab] = useState('home')
  const [toast, setToast] = useState('')

  // Admin UI state
  const [adminTab, setAdminTab] = useState('overview') // overview | deposit | withdraw | verification | data | settings
  const [adminReqFilter, setAdminReqFilter] = useState('pending')
  const [adminNotes, setAdminNotes] = useState({})
  const [adminWithdrawProofs, setAdminWithdrawProofs] = useState({})
  const [adminReqPage, setAdminReqPage] = useState(1)
  const [adminUserSearch, setAdminUserSearch] = useState('')
  const [newCategoryName, setNewCategoryName] = useState('')
  const [workerPage, setWorkerPage] = useState(1)
  const [companyPage, setCompanyPage] = useState(1)
  const [activeShiftPage, setActiveShiftPage] = useState(1)
  const [editingCompanyId, setEditingCompanyId] = useState(null)
  const [editingCompanyForm, setEditingCompanyForm] = useState({
    company_name: '',
    business_category: '',
    city: '',
    address: '',
    pic_name: '',
  })
  const [previewProof, setPreviewProof] = useState(null)
  const [settingsForm, setSettingsForm] = useState(DEFAULT_SETTINGS)

  // App UI state
  const [search, setSearch] = useState('')
  const [selectedDay, setSelectedDay] = useState('all')
  const [selectedCategory, setSelectedCategory] = useState('Semua')
  const [sortBy, setSortBy] = useState('highest')
  const [companyFilter, setCompanyFilter] = useState('all')

  const [selectedShift, setSelectedShift] = useState(null)
  const [editingShift, setEditingShift] = useState(null)
  const [editShiftForm, setEditShiftForm] = useState({ description: '', requirements: '' })
  const [showLocationModal, setShowLocationModal] = useState(false)
  const [locLoading, setLocLoading] = useState(false)
  const [showNotifDrawer, setShowNotifDrawer] = useState(false)

  // Bukti pengerjaan Google Drive (Wajib saat pekerja selesaikan kerja)
  const [finishJobModal, setFinishJobModal] = useState(null)
  const [finishDriveUrl, setFinishDriveUrl] = useState('')

  // Profile & Verification state
  const [isEditingProfile, setIsEditingProfile] = useState(false)
  const [profileForm, setProfileForm] = useState({
    bio: '',
    instagram: '',
    tiktok: '',
    linkedin: '',
    bankName: 'BCA',
    bankAccountNumber: '',
    bankAccountHolder: '',
  })
  const [showVerifyForm, setShowVerifyForm] = useState(false)
  const [verifyFiles, setVerifyFiles] = useState({
    ktp: '',
    selfieKtp: '',
    siup: '',
  })

  // Pagination for wallet requests, ledger & reviews (max 5 per page)
  const [walletReqPage, setWalletReqPage] = useState(1)
  const [ledgerPage, setLedgerPage] = useState(1)
  const [reviewPage, setReviewPage] = useState(1)

  // Wallet request modal state
  const [walletModal, setWalletModal] = useState(null)
  const [walletAmount, setWalletAmount] = useState('10000')
  const [walletBank, setWalletBank] = useState('BCA')
  const [walletAccNumber, setWalletAccNumber] = useState('')
  const [walletAccHolder, setWalletAccHolder] = useState('')
  const [walletNote, setWalletNote] = useState('')
  const [walletProof, setWalletProof] = useState('')
  const [proofLoading, setProofLoading] = useState(false)

  const [reviewModal, setReviewModal] = useState(null)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewComment, setReviewComment] = useState('')

  const [activeThread, setActiveThread] = useState(null)
  const [chatDraft, setChatDraft] = useState('')

  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [forgotEmail, setForgotEmail] = useState('')
  const [regForm, setRegForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    gender: 'laki-laki',
    birthDate: '',
    companyName: '',
    category: 'Café',
    customCategory: '',
    address: '',
    city: 'Jakarta Selatan',
    picName: '',
    password: '',
    confirmPassword: '',
    referralCode: '',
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

  useEffect(() => {
    const handleBeforeUnload = () => {
      if (!rememberMe && isSupabaseConfigured) {
        supabase.auth.signOut().catch(() => {})
      }
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [rememberMe])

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
          notify('Gagal baca tabel profiles: ' + profErr.message)
          return false
        }

        if (!prof) {
          const meta = user.user_metadata || {}
          const fallbackRole = meta.role === 'company' ? 'company' : 'worker'
          const payload = {
            id: user.id,
            role: fallbackRole,
            full_name:
              meta.full_name || (user.email ? user.email.split('@')[0] : 'Pengguna LOKA'),
            email: user.email,
            phone_wa: meta.phone_wa || null,
            gender: fallbackRole === 'worker' ? meta.gender || null : null,
            birth_date: fallbackRole === 'worker' ? meta.birth_date || null : null,
            company_name: fallbackRole === 'company' ? meta.company_name || null : null,
            business_category:
              fallbackRole === 'company' ? meta.business_category || null : null,
            address: fallbackRole === 'company' ? meta.address || null : null,
            city: meta.city || 'Jakarta Selatan',
            pic_name: fallbackRole === 'company' ? meta.pic_name || null : null,
            referral_code: meta.referral_code || null,
          }
          const { data: created, error: insErr } = await supabase
            .from('profiles')
            .upsert(payload, { onConflict: 'id' })
            .select('*')
            .single()
          if (insErr) {
            notify('Gagal membuat profil: ' + insErr.message)
            return false
          }
          prof = created
        }

        const isAdmin = Boolean(prof.is_admin)

        const queries = [
          supabase.from('shifts').select('*').order('created_at', { ascending: false }),
          supabase
            .from('shift_bookings')
            .select('*')
            .order('created_at', { ascending: false }),
          supabase
            .from('wallet_ledger')
            .select('*')
            .order('created_at', { ascending: false }),
          supabase
            .from('reviews')
            .select('*')
            .order('created_at', { ascending: false }),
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
          supabase
            .from('wallet_requests')
            .select('*')
            .order('created_at', { ascending: false }),
          supabase
            .from('job_categories')
            .select('*')
            .order('sort_order', { ascending: true }),
          supabase
            .from('verification_requests')
            .select('*')
            .order('created_at', { ascending: false }),
        ]

        if (isAdmin) {
          queries.push(
            supabase.from('profiles').select('*').order('created_at', { ascending: false })
          )
        }

        const results = await Promise.all(queries)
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
        ] = results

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
          location: prof.city || 'Jakarta Selatan',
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
        if (mounted && ok) {
          setAuthMode('supabase')
        }
      }
      if (mounted) setAuthLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (!mounted) return
      if (event === 'SIGNED_OUT') {
        setSession(null)
        setSbState(EMPTY_SB_STATE)
        setAuthMode('none')
        setActiveThread(null)
      } else if (newSession) {
        setSession(newSession)
      }
    })

    return () => {
      mounted = false
      listener?.subscription?.unsubscribe()
    }
  }, [loadSupabaseData])

  const isDemo = authMode === 'demo'
  const isReal = authMode === 'supabase'
  const myUserId = isReal ? session?.user?.id || null : null
  const isAdminUser = isReal ? Boolean(sbState.profile?.is_admin) : demoIsAdmin
  const role = isReal ? sbState.profile?.role || 'worker' : demoRole
  const currentLocation = isReal ? sbState.location : demoData.location
  const platformSettings = isReal ? sbState.settings : demoData.settings || DEFAULT_SETTINGS

  // ==================== REALTIME CHAT SUBSCRIPTION (SUPABASE) ====================
  useEffect(() => {
    if (!isSupabaseConfigured || !isReal || !myUserId) return undefined

    const channel = supabase
      .channel(`loka-messages-${myUserId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages' },
        (payload) => {
          const row = payload.new
          if (!row) return
          if (row.sender_id !== myUserId && row.receiver_id !== myUserId) return
          setSbState((prev) => {
            const exists = prev.messages.some((m) => m.id === row.id)
            if (payload.eventType === 'INSERT') {
              if (exists) return prev
              return { ...prev, messages: [...prev.messages, row] }
            }
            if (payload.eventType === 'UPDATE') {
              return {
                ...prev,
                messages: prev.messages.map((m) => (m.id === row.id ? row : m)),
              }
            }
            return prev
          })
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [isReal, myUserId])

  const goToAdmin = () => {
    if (isDemo) setSettingsForm(demoData.settings || DEFAULT_SETTINGS)
    window.location.hash = '#/admin-loka'
    setIsAdminRoute(true)
  }

  const goToApp = () => {
    if (window.location.pathname.replace(/\/+$/, '').toLowerCase() === '/admin-loka') {
      window.history.replaceState({}, '', '/')
    } else {
      window.location.hash = ''
    }
    setIsAdminRoute(false)
  }

  const categoriesList = useMemo(() => {
    const base = isReal
      ? sbState.categories || []
      : demoData.categories || ['Restoran', 'Café', 'Clothing', 'Event', 'Retail']
    return ['Semua', ...base]
  }, [isReal, sbState.categories, demoData.categories])

  const allShifts = isReal ? sbState.shifts : demoData.shifts
  const allBookings = isReal ? sbState.bookings : demoData.bookings
  const allNotifications = isReal ? sbState.notifications : demoData.notifications
  const allLedger = isReal ? sbState.ledger : demoData.ledger
  const allReviews = isReal ? sbState.reviews : demoData.reviews
  const allWalletRequests = isReal
    ? sbState.walletRequests
    : demoData.walletRequests || []
  const allVerificationRequests = isReal
    ? sbState.verificationRequests || []
    : demoData.verificationRequests || []

  const myWalletRequests = useMemo(() => {
    if (isReal) return allWalletRequests.filter((r) => r.userId === myUserId)
    return allWalletRequests.filter((r) => r.ownerRole === role)
  }, [isReal, allWalletRequests, myUserId, role])

  const hasPendingWithdraw = useMemo(
    () =>
      myWalletRequests.some(
        (r) => r.reqType === 'withdraw' && r.status === 'pending'
      ),
    [myWalletRequests]
  )

  const myLedger = useMemo(() => {
    if (isReal) return allLedger.filter((l) => l.userId === myUserId)
    return allLedger.filter((l) => l.owner === role)
  }, [isReal, allLedger, myUserId, role])

  const myBookings = useMemo(() => {
    if (isReal && myUserId) {
      return allBookings.filter(
        (b) => b.workerId === myUserId || b.companyId === myUserId
      )
    }
    return allBookings
  }, [isReal, allBookings, myUserId])

  const todayKey = new Date().toISOString().slice(0, 10)
  const completedTodayCount = useMemo(() => {
    if (!isReal) {
      return role === 'worker' ? Number(demoData.workerProfile?.completedToday) || 0 : 0
    }
    return myBookings.filter(
      (b) =>
        b.workerId === myUserId &&
        b.status === 'approved' &&
        (b.completedDate === todayKey || !b.completedDate)
    ).length
  }, [isReal, role, demoData.workerProfile, myBookings, myUserId, todayKey])

  const dailyProgressPct = Math.min(100, Math.round((completedTodayCount / 5) * 100))

  const profileById = useMemo(() => {
    const map = {}
    if (isReal) {
      sbState.allProfiles.forEach((p) => {
        map[p.id] = p
      })
    } else {
      map['demo-co-2'] = {
        id: 'demo-co-2',
        full_name: demoData.companyProfile.pic,
        company_name: demoData.companyProfile.name,
        business_category: demoData.companyProfile.category,
        city: demoData.companyProfile.city,
        address: demoData.companyProfile.address,
        pic_name: demoData.companyProfile.pic,
        email: 'mitra-demo@loka.id',
        phone_wa: demoData.companyProfile.phone,
        role: 'company',
        is_verified: demoData.companyProfile.isVerified,
      }
      map['demo-wk-me'] = {
        id: 'demo-wk-me',
        full_name: demoData.workerProfile.name,
        city: demoData.workerProfile.city,
        email: 'pekerja-demo@loka.id',
        phone_wa: demoData.workerProfile.phone,
        role: 'worker',
        is_verified: demoData.workerProfile.isVerified,
      }
    }
    return map
  }, [isReal, sbState.allProfiles, demoData])

  const displayName = useMemo(() => {
    if (isReal && sbState.profile) {
      if (role === 'company') {
        return sbState.profile.company_name || sbState.profile.full_name || 'Mitra Bisnis'
      }
      return sbState.profile.full_name || session?.user?.email || 'Pekerja LOKA'
    }
    return role === 'worker' ? demoData.workerProfile.name : demoData.companyProfile.name
  }, [isReal, sbState.profile, role, session, demoData])

  const isCurrentVerified = isReal
    ? Boolean(sbState.profile?.is_verified)
    : role === 'worker'
      ? Boolean(demoData.workerProfile.isVerified)
      : Boolean(demoData.companyProfile.isVerified)

  const currentBio = isReal
    ? sbState.profile?.bio || ''
    : role === 'worker'
      ? demoData.workerProfile.bio || ''
      : demoData.companyProfile.bio || ''

  const currentSocials = isReal
    ? sbState.profile?.social_links || {}
    : role === 'worker'
      ? demoData.workerProfile.socials || {}
      : demoData.companyProfile.socials || {}

  const currentBankInfo = isReal
    ? {
        bankName: sbState.profile?.bank_name || 'BCA',
        bankAccountNumber: sbState.profile?.bank_account_number || '',
        bankAccountHolder: sbState.profile?.bank_account_holder || '',
      }
    : role === 'worker'
      ? {
          bankName: demoData.workerProfile.bankName || 'BCA',
          bankAccountNumber: demoData.workerProfile.bankAccountNumber || '',
          bankAccountHolder: demoData.workerProfile.bankAccountHolder || '',
        }
      : {
          bankName: demoData.companyProfile.bankName || 'BCA',
          bankAccountNumber: demoData.companyProfile.bankAccountNumber || '',
          bankAccountHolder: demoData.companyProfile.bankAccountHolder || '',
        }

  const canChatWithPeer = useCallback(
    (peerId) => {
      if (!isDemo && !peerId) return false
      if (!isReal) return true
      if (role === 'worker') {
        return myBookings.some(
          (b) =>
            b.workerId === myUserId &&
            b.companyId === peerId &&
            (b.isApproved || b.status === 'waiting_approval' || b.status === 'approved')
        )
      }
      return myBookings.some(
        (b) =>
          b.companyId === myUserId &&
          b.workerId === peerId &&
          (b.isApproved || b.status === 'waiting_approval' || b.status === 'approved')
      )
    },
    [isDemo, isReal, role, myBookings, myUserId]
  )

  const isThreadArchived = useCallback(
    (peerId) => {
      if (!peerId) return false
      if (!isReal) {
        const localThread = demoData.threads.find((t) => t.id === peerId)
        if (localThread?.isArchived) return true
        const pairBookings = demoData.bookings.filter(
          (b) => b.companyId === peerId || b.workerId === peerId
        )
        return (
          pairBookings.length > 0 &&
          pairBookings.every((b) => b.status === 'approved')
        )
      }
      const pairMsgs = sbState.messages.filter(
        (m) => m.sender_id === peerId || m.receiver_id === peerId
      )
      if (pairMsgs.length > 0 && pairMsgs.every((m) => Boolean(m.is_archived))) {
        return true
      }
      const pairBookings = myBookings.filter((b) =>
        role === 'worker' ? b.companyId === peerId : b.workerId === peerId
      )
      return (
        pairBookings.length > 0 &&
        pairBookings.every((b) => b.status === 'approved')
      )
    },
    [isReal, demoData.threads, demoData.bookings, sbState.messages, myBookings, role]
  )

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

  const sbThreads = useMemo(() => {
    if (!isReal || !myUserId) return []
    const map = new Map()
    sbState.messages.forEach((m) => {
      const isMe = m.sender_id === myUserId
      const peerId = isMe ? m.receiver_id : m.sender_id
      const peerName = (isMe ? m.receiver_name : m.sender_name) || 'Pengguna LOKA'
      if (!map.has(peerId)) {
        map.set(peerId, {
          id: peerId,
          name: peerName,
          roleLabel: role === 'worker' ? 'Mitra Bisnis' : 'Pekerja',
          unread: 0,
          isArchived: false,
          messages: [],
        })
      }
      const entry = map.get(peerId)
      if (!isMe && !m.is_read) entry.unread += 1
      if (m.is_archived) entry.isArchived = true
      entry.messages.push({
        id: m.id,
        sender: isMe ? 'me' : 'other',
        text: m.body,
        time: formatTimeLabel(m.created_at),
      })
    })
    return Array.from(map.values())
      .map((entry) => ({
        ...entry,
        isArchived: entry.isArchived || isThreadArchived(entry.id),
      }))
      .reverse()
  }, [isReal, myUserId, sbState.messages, role, isThreadArchived])

  const threads = isReal
    ? sbThreads
    : demoData.threads.map((t) => ({
        ...t,
        isArchived: t.isArchived || isThreadArchived(t.id),
      }))

  const activeThreadMessages = useMemo(() => {
    if (!activeThread) return []
    const found = threads.find((t) => t.id === activeThread.id)
    return found ? found.messages : []
  }, [activeThread, threads])

  const activeThreadArchived = activeThread
    ? isThreadArchived(activeThread.id)
    : false

  const unreadNotifCount = useMemo(
    () => allNotifications.filter((n) => n.unread).length,
    [allNotifications]
  )

  const unreadMsgCount = useMemo(
    () => threads.reduce((acc, t) => acc + (t.unread || 0), 0),
    [threads]
  )

  const openShifts = useMemo(
    () => allShifts.filter((s) => s.status !== 'closed'),
    [allShifts]
  )

  const companyShifts = useMemo(() => {
    if (isReal) return allShifts.filter((s) => s.companyId === myUserId)
    return allShifts
  }, [isReal, allShifts, myUserId])

  const filteredShifts = useMemo(() => {
    const list = openShifts.filter((s) => {
      const matchDay = selectedDay === 'all' || s.date === selectedDay
      const matchCat = selectedCategory === 'Semua' || s.category === selectedCategory
      const q = search.trim().toLowerCase()
      const matchQ =
        !q ||
        s.title.toLowerCase().includes(q) ||
        s.companyName.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q)
      return matchDay && matchCat && matchQ
    })
    return sortBy === 'highest'
      ? [...list].sort((a, b) => b.grossPay - a.grossPay)
      : list
  }, [openShifts, selectedDay, selectedCategory, search, sortBy])

  const categoryCounts = useMemo(() => {
    const map = { Semua: openShifts.length }
    openShifts.forEach((s) => {
      map[s.category] = (map[s.category] || 0) + 1
    })
    return map
  }, [openShifts])

  const dayCounts = useMemo(() => {
    const map = {}
    openShifts.forEach((s) => {
      map[s.date] = (map[s.date] || 0) + 1
    })
    return map
  }, [openShifts])

  const earningsSummary = useMemo(() => {
    const maxPay = openShifts.reduce((m, s) => Math.max(m, s.grossPay), 0)
    const uniquePlaces = new Set(openShifts.map((s) => s.companyName)).size
    const avgHourly =
      openShifts.length > 0
        ? Math.round(
            openShifts.reduce((sum, s) => sum + s.hourlyPay, 0) / openShifts.length
          )
        : 0
    return { maxPay, openCount: openShifts.length, uniquePlaces, avgHourly }
  }, [openShifts])

  const adminStats = useMemo(() => {
    const pendDep = allWalletRequests.filter(
      (r) => r.reqType === 'deposit' && r.status === 'pending'
    )
    const pendWd = allWalletRequests.filter(
      (r) => r.reqType === 'withdraw' && r.status === 'pending'
    )
    const pendVer = allVerificationRequests.filter((r) => r.status === 'pending')
    const totalFeeEarned = allLedger
      .filter((l) => l.type === 'deposit' || l.type === 'withdraw')
      .reduce((sum, l) => sum + (Number(l.fee) || 0), 0)
    const lockedFundsLiability = isReal
      ? sbState.allProfiles.reduce(
          (sum, p) =>
            sum + (Number(p.balance_active) || 0) + (Number(p.balance_process) || 0),
          0
        )
      : demoData.workerBalanceActive +
        demoData.workerBalanceProcess +
        demoData.companyBalanceActive +
        demoData.companyBalanceProcess
    const workers = isReal
      ? sbState.allProfiles.filter((p) => p.role === 'worker')
      : [profileById['demo-wk-me']].filter(Boolean)
    const companies = isReal
      ? sbState.allProfiles.filter((p) => p.role === 'company')
      : [profileById['demo-co-2']].filter(Boolean)
    return {
      pendDepCount: pendDep.length,
      pendDepSum: pendDep.reduce((s, r) => s + r.netAmount, 0),
      pendWdCount: pendWd.length,
      pendWdSum: pendWd.reduce((s, r) => s + r.netAmount, 0),
      pendVerCount: pendVer.length,
      totalFeeEarned,
      lockedFundsLiability,
      totalUsers: isReal ? sbState.allProfiles.length : 2,
      workers,
      companies,
      totalWorkers: workers.length,
      totalCompanies: companies.length,
      openShifts: openShifts.length,
    }
  }, [
    allWalletRequests,
    allVerificationRequests,
    allLedger,
    isReal,
    sbState.allProfiles,
    demoData,
    profileById,
    openShifts,
  ])

  // ==================== AUTH HANDLERS ====================
  const handleLogin = async (e) => {
    e.preventDefault()
    setAuthNotice(null)
    if (!isSupabaseConfigured) {
      setAuthNotice({
        type: 'error',
        text: 'Supabase belum terhubung di Vercel. Isi VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY lalu Redeploy.',
      })
      return
    }
    setSubmitting(true)
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: loginEmail.trim(),
        password: loginPassword,
      })
      if (error) {
        const msg = error.message.toLowerCase()
        if (msg.includes('invalid login')) {
          setAuthNotice({ type: 'error', text: 'Email atau password salah.' })
        } else if (msg.includes('email not confirmed')) {
          setAuthNotice({
            type: 'error',
            text: 'Email belum dikonfirmasi. Cek inbox email atau matikan Confirm email di Supabase.',
          })
        } else {
          setAuthNotice({ type: 'error', text: error.message })
        }
        return
      }
      if (data?.user && data?.session) {
        setSession(data.session)
        const ok = await loadSupabaseData(data.user)
        if (ok) {
          setAuthMode('supabase')
          setActiveTab('home')
          setActiveThread(null)
          notify('Berhasil masuk ke akun kamu.')
        }
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    setAuthNotice(null)
    if (!isSupabaseConfigured) {
      setAuthNotice({
        type: 'error',
        text: 'Supabase belum terhubung di Vercel. Cek Environment Variables lalu Redeploy.',
      })
      return
    }
    if (regForm.password.length < 6) {
      setAuthNotice({ type: 'error', text: 'Password minimal 6 karakter.' })
      return
    }
    if (regForm.password !== regForm.confirmPassword) {
      setAuthNotice({ type: 'error', text: 'Konfirmasi password tidak cocok.' })
      return
    }
    if (
      regRole === 'company' &&
      regForm.category === 'Lainnya' &&
      !regForm.customCategory.trim()
    ) {
      setAuthNotice({ type: 'error', text: 'Tulis kategori usaha kamu terlebih dahulu.' })
      return
    }

    const finalCat =
      regForm.category === 'Lainnya' ? regForm.customCategory.trim() : regForm.category

    const meta = {
      role: regRole,
      full_name: regRole === 'worker' ? regForm.fullName.trim() : regForm.picName.trim(),
      phone_wa: regForm.phone.trim(),
      gender: regRole === 'worker' ? regForm.gender : null,
      birth_date: regRole === 'worker' ? regForm.birthDate || null : null,
      company_name: regRole === 'company' ? regForm.companyName.trim() : null,
      business_category: regRole === 'company' ? finalCat : null,
      address: regRole === 'company' ? regForm.address.trim() : null,
      city:
        regRole === 'company'
          ? regForm.city.trim() || 'Jakarta Selatan'
          : 'Jakarta Selatan',
      pic_name: regRole === 'company' ? regForm.picName.trim() : null,
      referral_code: regForm.referralCode.trim() || null,
    }

    setSubmitting(true)
    try {
      const { data, error } = await supabase.auth.signUp({
        email: regForm.email.trim(),
        password: regForm.password,
        options: { data: meta, emailRedirectTo: window.location.origin },
      })
      if (error) {
        setAuthNotice({ type: 'error', text: error.message })
        return
      }
      if (!data?.session) {
        setLoginEmail(regForm.email.trim())
        setLoginPassword('')
        setAuthView('login')
        setAuthNotice({
          type: 'info',
          text: 'Akun berhasil dibuat! Cek email untuk konfirmasi, atau matikan "Confirm email" di Supabase.',
        })
        return
      }
      const { error: upsertErr } = await supabase
        .from('profiles')
        .upsert({ id: data.user.id, email: regForm.email.trim(), ...meta }, { onConflict: 'id' })
      if (upsertErr) {
        setAuthNotice({
          type: 'error',
          text: 'Akun dibuat, tapi gagal simpan profil: ' + upsertErr.message,
        })
        return
      }
      setSession(data.session)
      const ok = await loadSupabaseData(data.user)
      if (ok) {
        setAuthMode('supabase')
        setActiveTab('home')
        setActiveThread(null)
        notify('Pendaftaran berhasil! Selamat datang di LOKA.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleForgotPassword = async (e) => {
    e.preventDefault()
    setAuthNotice(null)
    if (!isSupabaseConfigured) {
      setAuthNotice({ type: 'error', text: 'Supabase belum terhubung.' })
      return
    }
    setSubmitting(true)
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(forgotEmail.trim(), {
        redirectTo: window.location.origin,
      })
      if (error) {
        setAuthNotice({ type: 'error', text: error.message })
        return
      }
      setAuthNotice({
        type: 'info',
        text: 'Tautan reset password dikirim ke ' + forgotEmail.trim(),
      })
      setAuthView('login')
    } finally {
      setSubmitting(false)
    }
  }

  const handleLogout = async () => {
    if (isReal && isSupabaseConfigured) {
      await supabase.auth.signOut()
    }
    setSession(null)
    setSbState(EMPTY_SB_STATE)
    setAuthMode('none')
    setDemoIsAdmin(false)
    setActiveTab('home')
    setActiveThread(null)
    setAuthNotice(null)
    notify('Berhasil keluar dari akun.')
  }

  // ==================== PROFILE, BANK & VERIFICATION HANDLERS ====================
  const startEditProfile = () => {
    setProfileForm({
      bio: currentBio.slice(0, 200),
      instagram: currentSocials.instagram || '',
      tiktok: currentSocials.tiktok || '',
      linkedin: currentSocials.linkedin || '',
      bankName: currentBankInfo.bankName || 'BCA',
      bankAccountNumber: currentBankInfo.bankAccountNumber || '',
      bankAccountHolder: currentBankInfo.bankAccountHolder || displayName,
    })
    setIsEditingProfile(true)
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    const cleanBio = String(profileForm.bio || '').slice(0, 200).trim()
    const nextSocials = {
      instagram: profileForm.instagram.trim(),
      tiktok: profileForm.tiktok.trim(),
      linkedin: profileForm.linkedin.trim(),
    }

    if (isReal && myUserId) {
      setSubmitting(true)
      try {
        const updatePayload = {
          bio: cleanBio,
          social_links: nextSocials,
        }
        if (!hasPendingWithdraw) {
          updatePayload.bank_name = profileForm.bankName
          updatePayload.bank_account_number = profileForm.bankAccountNumber.trim()
          updatePayload.bank_account_holder = profileForm.bankAccountHolder.trim()
        }
        const { error } = await supabase
          .from('profiles')
          .update(updatePayload)
          .eq('id', myUserId)
        if (error) return notify('Gagal menyimpan profil: ' + error.message)
        await loadSupabaseData(session.user)
        setIsEditingProfile(false)
        notify(
          hasPendingWithdraw
            ? 'Bio & sosial media disimpan (rekening dikunci karena ada withdraw pending).'
            : 'Profil & rekening bank/e-wallet berhasil disimpan.'
        )
      } finally {
        setSubmitting(false)
      }
      return
    }

    setDemoData((prev) => {
      if (role === 'worker') {
        return {
          ...prev,
          workerProfile: {
            ...prev.workerProfile,
            bio: cleanBio,
            socials: nextSocials,
            ...(!hasPendingWithdraw
              ? {
                  bankName: profileForm.bankName,
                  bankAccountNumber: profileForm.bankAccountNumber.trim(),
                  bankAccountHolder: profileForm.bankAccountHolder.trim(),
                }
              : {}),
          },
        }
      }
      return {
        ...prev,
        companyProfile: {
          ...prev.companyProfile,
          bio: cleanBio,
          socials: nextSocials,
          ...(!hasPendingWithdraw
            ? {
                bankName: profileForm.bankName,
                bankAccountNumber: profileForm.bankAccountNumber.trim(),
                bankAccountHolder: profileForm.bankAccountHolder.trim(),
              }
            : {}),
        },
      }
    })
    setIsEditingProfile(false)
    notify('Profil berhasil diperbarui.')
  }

  const handleVerifyFileChange = async (key, e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setProofLoading(true)
    try {
      const compressed = await compressProofImage(file)
      setVerifyFiles((prev) => ({ ...prev, [key]: compressed }))
      notify('Dokumen berhasil diunggah.')
    } catch (err) {
      notify(err.message || 'Gagal membaca dokumen.')
    } finally {
      setProofLoading(false)
    }
  }

  const handleSubmitVerification = async (e) => {
    e.preventDefault()
    if (role === 'worker') {
      if (!verifyFiles.ktp || !verifyFiles.selfieKtp) {
        return notify('Lengkapi foto KTP dan selfie bersama KTP.')
      }
    } else if (!verifyFiles.siup) {
      return notify('Unggah dokumen SIUP usaha terlebih dahulu.')
    }

    if (isReal && myUserId) {
      setSubmitting(true)
      try {
        const { error } = await supabase.from('verification_requests').insert({
          user_id: myUserId,
          role,
          ktp_path: role === 'worker' ? verifyFiles.ktp : null,
          selfie_ktp_path: role === 'worker' ? verifyFiles.selfieKtp : null,
          siup_path: role === 'company' ? verifyFiles.siup : null,
          status: 'pending',
        })
        if (error) return notify('Gagal mengajukan verifikasi: ' + error.message)
        await supabase
          .from('profiles')
          .update({ verification_status: 'pending' })
          .eq('id', myUserId)
        await loadSupabaseData(session.user)
        setShowVerifyForm(false)
        setVerifyFiles({ ktp: '', selfieKtp: '', siup: '' })
        notify('Pengajuan verifikasi badge terkirim ke admin.')
      } finally {
        setSubmitting(false)
      }
      return
    }

    const newReq = {
      id: 'vr-' + Date.now(),
      user_id: role === 'worker' ? 'demo-wk-me' : 'demo-co-2',
      role,
      ktp_path: role === 'worker' ? verifyFiles.ktp : null,
      selfie_ktp_path: role === 'worker' ? verifyFiles.selfieKtp : null,
      siup_path: role === 'company' ? verifyFiles.siup : null,
      status: 'pending',
      created_at: new Date().toISOString(),
    }
    setDemoData((prev) => ({
      ...prev,
      verificationRequests: [newReq, ...(prev.verificationRequests || [])],
    }))
    setShowVerifyForm(false)
    setVerifyFiles({ ktp: '', selfieKtp: '', siup: '' })
    notify('Pengajuan verifikasi terkirim (cek tab Verifikasi di Admin).')
  }

  const handleAdminVerificationDecision = async (req, decision) => {
    const reason = (adminNotes[req.id] || '').trim()
    if (isReal && session?.user) {
      setSubmitting(true)
      try {
        if (decision === 'approve') {
          await supabase
            .from('verification_requests')
            .update({
              status: 'approved',
              ktp_path: null,
              selfie_ktp_path: null,
              siup_path: null,
              reviewed_at: new Date().toISOString(),
            })
            .eq('id', req.id)
          await supabase
            .from('profiles')
            .update({
              is_verified: true,
              verified_at: new Date().toISOString(),
              verification_status: 'approved',
              verification_reject_reason: null,
            })
            .eq('id', req.user_id)
          notify('Verifikasi disetujui & dokumen sensitif telah dihapus.')
        } else {
          await supabase
            .from('verification_requests')
            .update({
              status: 'rejected',
              ktp_path: null,
              selfie_ktp_path: null,
              siup_path: null,
              reject_reason: reason || 'Dokumen tidak sesuai.',
              reviewed_at: new Date().toISOString(),
            })
            .eq('id', req.id)
          await supabase
            .from('profiles')
            .update({
              is_verified: false,
              verification_status: 'rejected',
              verification_reject_reason: reason || 'Dokumen tidak sesuai.',
            })
            .eq('id', req.user_id)
          notify('Verifikasi ditolak & dokumen dihapus.')
        }
        await loadSupabaseData(session.user)
        setAdminNotes((prev) => ({ ...prev, [req.id]: '' }))
      } finally {
        setSubmitting(false)
      }
      return
    }

    setDemoData((prev) => {
      const approved = decision === 'approve'
      return {
        ...prev,
        workerProfile:
          req.role === 'worker'
            ? { ...prev.workerProfile, isVerified: approved }
            : prev.workerProfile,
        companyProfile:
          req.role === 'company'
            ? { ...prev.companyProfile, isVerified: approved }
            : prev.companyProfile,
        verificationRequests: (prev.verificationRequests || []).map((item) =>
          item.id === req.id
            ? {
                ...item,
                status: approved ? 'approved' : 'rejected',
                ktp_path: null,
                selfie_ktp_path: null,
                siup_path: null,
              }
            : item
        ),
      }
    })
    notify(
      decision === 'approve'
        ? 'Badge Verified diberikan & file dihapus (Demo).'
        : 'Pengajuan verifikasi ditolak (Demo).'
    )
  }

  // ==================== WALLET HANDLERS ====================
  const openWalletModal = (type, owner) => {
    if (owner === 'worker' && type === 'deposit') {
      return notify('Pekerja hanya memiliki fitur Withdraw.')
    }
    if (owner === 'company' && type === 'withdraw') {
      return notify('Mitra hanya memiliki fitur Deposit.')
    }
    setWalletModal({ type, owner })
    setWalletAmount(type === 'withdraw' ? '10000' : '500')
    setWalletBank(currentBankInfo.bankName || 'BCA')
    setWalletAccNumber(currentBankInfo.bankAccountNumber || '')
    setWalletAccHolder(currentBankInfo.bankAccountHolder || displayName)
    setWalletNote('')
    setWalletProof('')
  }

  const handleProofFile = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setProofLoading(true)
    try {
      const dataUrl = await compressProofImage(file)
      setWalletProof(dataUrl)
      notify('Bukti transfer siap dikirim.')
    } catch (err) {
      notify(err.message || 'Gagal memproses gambar.')
    } finally {
      setProofLoading(false)
    }
  }

  const handleAdminWithdrawProofFile = async (reqId, e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setProofLoading(true)
    try {
      const dataUrl = await compressProofImage(file)
      setAdminWithdrawProofs((prev) => ({ ...prev, [reqId]: dataUrl }))
      notify('Bukti transfer admin siap dilampirkan.')
    } catch (err) {
      notify(err.message || 'Gagal memproses gambar bukti transfer.')
    } finally {
      setProofLoading(false)
    }
  }

  const handleWalletSubmit = async (e) => {
    e.preventDefault()
    const amt = Math.round(Number(walletAmount) || 0)
    const { type, owner } = walletModal

    if (type === 'deposit' && owner === 'company' && amt < 500) {
      return notify('Minimal deposit Mitra adalah Rp 500.')
    }
    if (type === 'withdraw' && owner === 'worker' && amt < 10000) {
      return notify('Minimal withdraw Pekerja adalah Rp 10.000.')
    }

    if (type === 'deposit' && isReal && !walletProof) {
      return notify('Unggah foto bukti transfer terlebih dahulu.')
    }
    if (type === 'withdraw') {
      if (!walletAccNumber.trim() || !walletAccHolder.trim()) {
        return notify('Lengkapi nomor rekening dan nama pemilik.')
      }
      if (amt > balanceActive) {
        return notify('Saldo Aktif tidak cukup.')
      }
    }

    if (isReal && session?.user) {
      setSubmitting(true)
      try {
        const { error } = await supabase.rpc('request_wallet_tx_rpc', {
          p_type: type,
          p_amount: amt,
          p_bank_name: type === 'deposit' ? platformSettings.bankName || 'Transfer Bank' : walletBank,
          p_account_number: type === 'withdraw' ? walletAccNumber.trim() : '',
          p_account_holder: walletAccHolder.trim(),
          p_proof_data: type === 'deposit' ? walletProof : '',
          p_note: walletNote.trim(),
        })
        if (error) return notify(error.message)
        await loadSupabaseData(session.user)
        setWalletModal(null)
        notify(
          type === 'deposit'
            ? 'Pengajuan deposit terkirim. Menunggu verifikasi admin.'
            : 'Pengajuan withdraw terkirim & saldo ditahan hingga admin transfer.'
        )
      } finally {
        setSubmitting(false)
      }
      return
    }

    const withdrawFeeRate = owner === 'company' ? 0.015 : 0.03
    const fee =
      type === 'deposit'
        ? owner === 'company'
          ? Math.round(amt * 0.015)
          : 0
        : Math.round(amt * withdrawFeeRate)
    const net = type === 'deposit' ? amt + fee : amt - fee
    const newReq = {
      id: 'wr-' + Date.now(),
      userId: owner === 'company' ? 'demo-co-2' : 'demo-wk-me',
      ownerRole: owner,
      reqType: type,
      grossAmount: amt,
      feeAmount: fee,
      netAmount: net,
      bankName: type === 'deposit' ? platformSettings.bankName : walletBank,
      accountNumber: type === 'withdraw' ? walletAccNumber.trim() : '',
      accountHolder: walletAccHolder.trim(),
      proofData: type === 'deposit' ? walletProof : '',
      adminProofData: '',
      note: walletNote.trim(),
      adminNote: '',
      status: 'pending',
      createdAt: 'Baru saja',
    }
    setDemoData((prev) => ({
      ...prev,
      workerBalanceActive:
        owner === 'worker' && type === 'withdraw'
          ? prev.workerBalanceActive - amt
          : prev.workerBalanceActive,
      walletRequests: [newReq, ...(prev.walletRequests || [])],
    }))
    setWalletModal(null)
    notify('Pengajuan dikirim (cek di Admin Panel -> Demo Admin).')
  }

  // ==================== ADMIN HANDLERS ====================
  const handleAdminReview = async (req, action) => {
    const note = (adminNotes[req.id] || '').trim()
    const adminProof = adminWithdrawProofs[req.id] || ''
    if (req.reqType === 'withdraw' && action === 'approve' && !adminProof) {
      return notify('Unggah bukti transfer admin terlebih dahulu sebelum menyetujui withdraw.')
    }
    if (isReal && session?.user) {
      setSubmitting(true)
      try {
        const { error } = await supabase.rpc('admin_review_wallet_request_rpc', {
          p_request_id: req.id,
          p_action: action,
          p_admin_note: note,
        })
        if (error) return notify(error.message)
        if (req.reqType === 'withdraw' && action === 'approve' && adminProof) {
          await supabase
            .from('wallet_requests')
            .update({ admin_proof_data: adminProof })
            .eq('id', req.id)
        }
        await loadSupabaseData(session.user)
        setAdminNotes((prev) => ({ ...prev, [req.id]: '' }))
        setAdminWithdrawProofs((prev) => ({ ...prev, [req.id]: '' }))
        notify(
          action === 'approve'
            ? `${req.reqType === 'deposit' ? 'Deposit' : 'Withdraw'} disetujui.`
            : `${req.reqType === 'deposit' ? 'Deposit' : 'Withdraw'} ditolak.`
        )
      } finally {
        setSubmitting(false)
      }
      return
    }

    setDemoData((prev) => {
      let wAct = prev.workerBalanceActive
      let cAct = prev.companyBalanceActive
      const nextLedger = [...prev.ledger]
      if (req.reqType === 'deposit' && action === 'approve') {
        if (req.ownerRole === 'company') cAct += req.grossAmount
        else wAct += req.grossAmount
        nextLedger.unshift({
          id: 'tx-' + Date.now(),
          userId: req.userId,
          owner: req.ownerRole,
          type: 'deposit',
          gross: req.grossAmount,
          fee: req.feeAmount,
          net: req.grossAmount,
          note: `Deposit disetujui admin (demo)`,
          createdAt: 'Hari ini',
        })
      } else if (req.reqType === 'withdraw' && action === 'approve') {
        nextLedger.unshift({
          id: 'tx-' + Date.now(),
          userId: req.userId,
          owner: req.ownerRole,
          type: 'withdraw',
          gross: req.grossAmount,
          fee: req.feeAmount,
          net: req.netAmount,
          note: `Withdraw dikirim ke ${req.bankName} ${req.accountNumber}`,
          createdAt: 'Hari ini',
        })
      } else if (req.reqType === 'withdraw' && action === 'reject') {
        if (req.ownerRole === 'company') cAct += req.grossAmount
        else wAct += req.grossAmount
        nextLedger.unshift({
          id: 'tx-' + Date.now(),
          userId: req.userId,
          owner: req.ownerRole,
          type: 'refund',
          gross: req.grossAmount,
          fee: 0,
          net: req.grossAmount,
          note: `Pengembalian withdraw ditolak (demo)`,
          createdAt: 'Hari ini',
        })
      }
      return {
        ...prev,
        workerBalanceActive: wAct,
        companyBalanceActive: cAct,
        ledger: nextLedger,
        walletRequests: (prev.walletRequests || []).map((r) =>
          r.id === req.id
            ? {
                ...r,
                status: action === 'approve' ? 'approved' : 'rejected',
                adminNote: note,
                adminProofData:
                  req.reqType === 'withdraw' && action === 'approve'
                    ? adminProof
                    : r.adminProofData || '',
              }
            : r
        ),
      }
    })
    setAdminNotes((prev) => ({ ...prev, [req.id]: '' }))
    setAdminWithdrawProofs((prev) => ({ ...prev, [req.id]: '' }))
    notify(action === 'approve' ? 'Pengajuan disetujui (Demo).' : 'Pengajuan ditolak (Demo).')
  }

  const handleAddCategory = async (e) => {
    e.preventDefault()
    const cleanName = newCategoryName.trim()
    if (!cleanName) return
    const currentCats = isReal ? sbState.categories : demoData.categories
    if (currentCats.some((c) => c.toLowerCase() === cleanName.toLowerCase())) {
      return notify('Kategori sudah ada.')
    }
    if (isReal && session?.user) {
      const { error } = await supabase.from('job_categories').insert({
        name: cleanName,
        is_active: true,
        sort_order: currentCats.length + 1,
      })
      if (error) return notify('Gagal tambah kategori: ' + error.message)
      await loadSupabaseData(session.user)
      setNewCategoryName('')
      notify('Kategori ditambahkan & tampil ke kedua user.')
      return
    }
    setDemoData((prev) => ({
      ...prev,
      categories: [...prev.categories, cleanName],
    }))
    setNewCategoryName('')
    notify('Kategori ditambahkan.')
  }

  const handleDeleteCategory = async (catName) => {
    if (isReal && session?.user) {
      const { error } = await supabase
        .from('job_categories')
        .delete()
        .eq('name', catName)
      if (error) return notify('Gagal hapus kategori: ' + error.message)
      await loadSupabaseData(session.user)
      notify(`Kategori ${catName} dihapus.`)
      return
    }
    setDemoData((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c !== catName),
    }))
    notify(`Kategori ${catName} dihapus.`)
  }

  const startEditCompanyInfo = (companyUser) => {
    setEditingCompanyId(companyUser.id)
    setEditingCompanyForm({
      company_name: companyUser.company_name || '',
      business_category: companyUser.business_category || 'Café',
      city: companyUser.city || 'Jakarta Selatan',
      address: companyUser.address || '',
      pic_name: companyUser.pic_name || '',
    })
  }

  const handleSaveCompanyInfoAdmin = async (e) => {
    e.preventDefault()
    if (!editingCompanyId) return
    if (isReal && session?.user) {
      const { error } = await supabase
        .from('profiles')
        .update({
          company_name: editingCompanyForm.company_name.trim(),
          business_category: editingCompanyForm.business_category.trim(),
          city: editingCompanyForm.city.trim(),
          address: editingCompanyForm.address.trim(),
          pic_name: editingCompanyForm.pic_name.trim(),
        })
        .eq('id', editingCompanyId)
      if (error) return notify('Gagal ubah info usaha: ' + error.message)
      await loadSupabaseData(session.user)
      setEditingCompanyId(null)
      notify('Informasi usaha mitra berhasil diperbarui.')
      return
    }
    setDemoData((prev) => ({
      ...prev,
      companyProfile: {
        ...prev.companyProfile,
        name: editingCompanyForm.company_name.trim() || prev.companyProfile.name,
        category: editingCompanyForm.business_category.trim() || prev.companyProfile.category,
        city: editingCompanyForm.city.trim() || prev.companyProfile.city,
        address: editingCompanyForm.address.trim() || prev.companyProfile.address,
        pic: editingCompanyForm.pic_name.trim() || prev.companyProfile.pic,
      },
    }))
    setEditingCompanyId(null)
    notify('Informasi usaha mitra diperbarui (Demo).')
  }

  const handleSaveSettings = async (e) => {
    e.preventDefault()
    if (isReal && session?.user) {
      setSubmitting(true)
      try {
        const { error } = await supabase.rpc('admin_update_settings_rpc', {
          p_bank_name: settingsForm.bankName,
          p_account_number: settingsForm.bankAccountNumber,
          p_account_holder: settingsForm.bankAccountHolder,
          p_admin_whatsapp: settingsForm.adminWhatsapp,
          p_instruction: settingsForm.depositInstruction,
        })
        if (error) return notify(error.message)
        await loadSupabaseData(session.user)
        notify('Rekening tujuan LOKA berhasil disimpan.')
      } finally {
        setSubmitting(false)
      }
      return
    }
    setDemoData((prev) => ({ ...prev, settings: { ...settingsForm } }))
    notify('Pengaturan rekening disimpan (Demo).')
  }

  const handleCloseShiftRefund = async (shift) => {
    if (isReal && session?.user) {
      const { error } = await supabase.rpc('close_shift_refund_rpc', {
        p_shift_id: shift.id,
      })
      if (error) return notify(error.message)
      await loadSupabaseData(session.user)
      notify('Pekerjaan ditutup & sisa slot direfund ke Saldo Aktif.')
      return
    }
    const refund = Math.max(0, shift.spotsRemaining) * shift.grossPay
    setDemoData((prev) => ({
      ...prev,
      companyBalanceProcess: Math.max(0, prev.companyBalanceProcess - refund),
      companyBalanceActive: prev.companyBalanceActive + refund,
      shifts: prev.shifts.map((s) =>
        s.id === shift.id ? { ...s, status: 'closed', spotsRemaining: 0 } : s
      ),
      ledger:
        refund > 0
          ? [
              {
                id: 'tx-' + Date.now(),
                userId: 'demo-co-2',
                owner: 'company',
                type: 'refund',
                gross: refund,
                fee: 0,
                net: refund,
                note: `Refund sisa slot: ${shift.title}`,
                createdAt: 'Hari ini',
              },
              ...prev.ledger,
            ]
          : prev.ledger,
    }))
    notify(
      refund > 0
        ? `Pekerjaan ditutup & ${formatRp(refund)} kembali ke Saldo Aktif.`
        : 'Pekerjaan ditutup.'
    )
  }

  // ==================== OTHER APP HANDLERS ====================
  const handleSelectCity = async (city) => {
    setShowLocationModal(false)
    if (isReal && myUserId) {
      setSbState((prev) => ({ ...prev, location: city }))
      await supabase.from('profiles').update({ city }).eq('id', myUserId)
    } else {
      setDemoData((prev) => ({ ...prev, location: city }))
    }
    notify(`Lokasi diubah ke ${city}.`)
  }

  const handleDetectLocation = () => {
    if (!navigator.geolocation) return notify('Browser tidak mendukung deteksi lokasi GPS.')
    setLocLoading(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const label = `GPS (${pos.coords.latitude.toFixed(2)}, ${pos.coords.longitude.toFixed(2)})`
        if (isReal) setSbState((prev) => ({ ...prev, location: label }))
        else setDemoData((prev) => ({ ...prev, location: label }))
        setLocLoading(false)
        setShowLocationModal(false)
        notify('Lokasi HP berhasil terdeteksi.')
      },
      () => {
        setLocLoading(false)
        notify('Izin lokasi ditolak. Pilih kota secara manual.')
      },
      { timeout: 8000 }
    )
  }

  const handleMarkAllNotifRead = async () => {
    if (isReal && myUserId) {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', myUserId)
        .eq('is_read', false)
      if (error) return notify(error.message)
      setSbState((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => ({ ...n, unread: false })),
      }))
    } else {
      setDemoData((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => ({ ...n, unread: false })),
      }))
    }
    notify('Semua notifikasi ditandai sudah dibaca.')
  }

  const handleOpenThread = async (peerId, name, roleLabel) => {
    if (!canChatWithPeer(peerId)) {
      return notify('Chat hanya bisa dikirim setelah Mitra menyetujui lamaran/pengajuan.')
    }
    setActiveThread({ id: peerId, name, roleLabel })
    setActiveTab('messages')
    if (isReal && myUserId) {
      await supabase
        .from('messages')
        .update({ is_read: true })
        .eq('sender_id', peerId)
        .eq('receiver_id', myUserId)
        .eq('is_read', false)
      setSbState((prev) => ({
        ...prev,
        messages: prev.messages.map((m) =>
          m.sender_id === peerId && m.receiver_id === myUserId
            ? { ...m, is_read: true }
            : m
        ),
      }))
    } else {
      setDemoData((prev) => {
        const exists = prev.threads.some((t) => t.id === peerId)
        return {
          ...prev,
          threads: exists
            ? prev.threads.map((t) => (t.id === peerId ? { ...t, unread: 0 } : t))
            : [{ id: peerId, name, roleLabel, unread: 0, isArchived: false, messages: [] }, ...prev.threads],
        }
      })
    }
  }

  const handleSendMessage = async (e) => {
    e.preventDefault()
    const text = chatDraft.trim()
    if (!text || !activeThread) return
    if (isThreadArchived(activeThread.id)) {
      return notify('Percakapan ini telah diarsipkan karena tugas sudah selesai & dibayar.')
    }
    if (!canChatWithPeer(activeThread.id)) {
      return notify('Chat hanya tersedia setelah di-approve oleh Mitra.')
    }
    if (isReal && myUserId) {
      const { data, error } = await supabase
        .from('messages')
        .insert({
          sender_id: myUserId,
          receiver_id: activeThread.id,
          sender_name: displayName,
          receiver_name: activeThread.name,
          body: text,
        })
        .select('*')
        .single()
      if (error) return notify('Gagal kirim pesan: ' + error.message)
      setSbState((prev) => ({
        ...prev,
        messages: prev.messages.some((m) => m.id === data.id)
          ? prev.messages
          : [...prev.messages, data],
      }))
      setChatDraft('')
      return
    }
    const newMsg = { id: 'm-' + Date.now(), sender: 'me', text, time: getNowTime() }
    setDemoData((prev) => ({
      ...prev,
      threads: prev.threads.map((t) =>
        t.id === activeThread.id ? { ...t, messages: [...t.messages, newMsg] } : t
      ),
    }))
    setChatDraft('')
  }

  const handleBookShift = async (shift) => {
    if (isReal && session?.user) {
      const { error } = await supabase.rpc('book_shift_rpc', { p_shift_id: shift.id })
      if (error) return notify(error.message)
      await loadSupabaseData(session.user)
      setSelectedShift(null)
      notify('Pekerjaan diambil & masuk ke tab Jadwal.')
      return
    }
    if (
      demoData.bookings.some(
        (b) => b.shiftId === shift.id && b.workerName === demoData.workerProfile.name
      )
    ) {
      return notify('Pekerjaan ini sudah kamu ambil.')
    }
    if (shift.spotsRemaining <= 0) return notify('Slot pekerjaan sudah penuh.')
    setDemoData((prev) => ({
      ...prev,
      workerBalanceProcess: prev.workerBalanceProcess + shift.grossPay,
      shifts: prev.shifts.map((s) =>
        s.id === shift.id
          ? { ...s, spotsRemaining: s.spotsRemaining - 1, hasApplicants: true }
          : s
      ),
      bookings: [
        {
          id: 'bk-' + Date.now(),
          shiftId: shift.id,
          workerId: 'demo-wk-me',
          companyId: shift.companyId,
          title: shift.title,
          companyName: shift.companyName,
          workerName: prev.workerProfile.name,
          timeRange: `${shift.startTime}–${shift.endTime}`,
          grossPay: shift.grossPay,
          status: 'booked',
          isApproved: true,
          completedDate: null,
          proofDriveUrl: '',
        },
        ...prev.bookings,
      ],
    }))
    setSelectedShift(null)
    notify('Pekerjaan diambil & masuk ke tab Jadwal.')
  }

  const openEditShiftModal = (shift) => {
    if (shift.hasApplicants) {
      return notify('Deskripsi & persyaratan tidak bisa diedit karena sudah ada pekerja yang apply.')
    }
    setEditingShift(shift)
    setEditShiftForm({
      description: shift.description || '',
      requirements: shift.requirements || '',
    })
  }

  const handleSaveEditedShift = async (e) => {
    e.preventDefault()
    if (!editingShift || editingShift.hasApplicants) return
    if (isReal && session?.user) {
      const { error } = await supabase
        .from('shifts')
        .update({
          description: editShiftForm.description.trim(),
          requirements: editShiftForm.requirements.trim(),
        })
        .eq('id', editingShift.id)
      if (error) return notify('Gagal edit pekerjaan: ' + error.message)
      await loadSupabaseData(session.user)
      setEditingShift(null)
      notify('Deskripsi & persyaratan pekerjaan diperbarui.')
      return
    }
    setDemoData((prev) => ({
      ...prev,
      shifts: prev.shifts.map((s) =>
        s.id === editingShift.id
          ? {
              ...s,
              description: editShiftForm.description.trim(),
              requirements: editShiftForm.requirements.trim(),
            }
          : s
      ),
    }))
    setEditingShift(null)
    notify('Deskripsi & persyaratan diperbarui.')
  }

  const handleOpenFinishJobModal = (booking) => {
    setFinishJobModal(booking)
    setFinishDriveUrl(booking.proofDriveUrl || '')
  }

  const handleWorkerFinishShift = async (e) => {
    e.preventDefault()
    if (!finishJobModal) return
    const cleanUrl = finishDriveUrl.trim()
    if (!isValidGoogleDriveUrl(cleanUrl)) {
      return notify('Wajib masukkan tautan Google Drive bukti pengerjaan yang valid (drive.google.com).')
    }

    const bookingId = finishJobModal.id
    if (isReal && session?.user) {
      setSubmitting(true)
      try {
        const { error } = await supabase.rpc('finish_shift_rpc', { p_booking_id: bookingId })
        if (error) return notify(error.message)
        await supabase
          .from('shift_bookings')
          .update({ proof_drive_url: cleanUrl })
          .eq('id', bookingId)
        await loadSupabaseData(session.user)
        setFinishJobModal(null)
        setFinishDriveUrl('')
        notify('Bukti terkirim & pekerjaan selesai. Menunggu Persetujuan Mitra.')
      } finally {
        setSubmitting(false)
      }
      return
    }
    setDemoData((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === bookingId
          ? { ...b, status: 'waiting_approval', proofDriveUrl: cleanUrl }
          : b
      ),
    }))
    setFinishJobModal(null)
    setFinishDriveUrl('')
    notify('Bukti terkirim & pekerjaan selesai. Menunggu Persetujuan Mitra.')
  }

  const handleCompanyApprovePayment = async (booking) => {
    if (isReal && session?.user) {
      const { error } = await supabase.rpc('approve_shift_payment_rpc', {
        p_booking_id: booking.id,
      })
      if (error) return notify(error.message)
      // Arsipkan chat antara mitra dan pekerja setelah pembayaran masuk saldo pekerja
      if (booking.workerId && booking.companyId) {
        await supabase
          .from('messages')
          .update({ is_archived: true, archived_at: new Date().toISOString() })
          .or(
            `and(sender_id.eq.${booking.workerId},receiver_id.eq.${booking.companyId}),and(sender_id.eq.${booking.companyId},receiver_id.eq.${booking.workerId})`
          )
      }
      await loadSupabaseData(session.user)
      notify('Pembayaran disetujui, cair ke pekerja & percakapan diarsipkan.')
      return
    }
    setDemoData((prev) => ({
      ...prev,
      workerBalanceProcess: Math.max(0, prev.workerBalanceProcess - booking.grossPay),
      workerBalanceActive: prev.workerBalanceActive + booking.grossPay,
      companyBalanceProcess: Math.max(0, prev.companyBalanceProcess - booking.grossPay),
      workerProfile: {
        ...prev.workerProfile,
        completedShifts: prev.workerProfile.completedShifts + 1,
        completedToday: Math.min(5, (prev.workerProfile.completedToday || 0) + 1),
        totalEarned: prev.workerProfile.totalEarned + booking.grossPay,
      },
      bookings: prev.bookings.map((b) =>
        b.id === booking.id
          ? { ...b, status: 'approved', completedDate: todayKey }
          : b
      ),
      threads: prev.threads.map((t) =>
        t.id === booking.workerId || t.id === booking.companyId
          ? { ...t, isArchived: true }
          : t
      ),
      ledger: [
        {
          id: 'tx-' + Date.now(),
          userId: 'demo-wk-me',
          owner: 'worker',
          type: 'release',
          gross: booking.grossPay,
          fee: 0,
          net: booking.grossPay,
          note: `Pembayaran disetujui: ${booking.title}`,
          createdAt: 'Hari ini',
        },
        ...prev.ledger,
      ],
    }))
    notify('Pembayaran disetujui, cair ke pekerja & percakapan diarsipkan.')
  }

  const handleCreateShift = async (e) => {
    e.preventDefault()
    const gross = Math.max(50000, Number(shiftForm.grossPay) || 0)
    const spots = Math.max(1, Number(shiftForm.spots) || 1)
    if (isReal && session?.user) {
      const { error } = await supabase.rpc('create_shift_rpc', {
        p_title: shiftForm.title.trim(),
        p_category: shiftForm.category,
        p_city: currentLocation,
        p_shift_date: shiftForm.date,
        p_start_time: shiftForm.startTime,
        p_end_time: shiftForm.endTime,
        p_gross_pay: gross,
        p_spots: spots,
        p_description: shiftForm.description.trim(),
        p_requirements: shiftForm.requirements.trim(),
      })
      if (error) return notify(error.message)
      await loadSupabaseData(session.user)
      setShiftForm({ ...shiftForm, title: '', description: '', requirements: '' })
      setActiveTab('home')
      notify('Pekerjaan berhasil tayang & dana masuk ke Saldo Proses.')
      return
    }
    const totalLock = gross * spots
    if (demoData.companyBalanceActive < totalLock) {
      return notify('Saldo Aktif perusahaan kurang. Silakan Deposit dahulu.')
    }
    const newShift = {
      id: 'sh-' + Date.now(),
      companyId: 'demo-co-2',
      title: shiftForm.title.trim(),
      companyName: demoData.companyProfile.name,
      category: shiftForm.category,
      city: currentLocation,
      area: `${currentLocation} • Baru`,
      date: shiftForm.date,
      startsIn: 'Baru tayang',
      startTime: shiftForm.startTime,
      endTime: shiftForm.endTime,
      hourlyPay: Math.round(gross / 5),
      grossPay: gross,
      spotsTotal: spots,
      spotsRemaining: spots,
      status: 'open',
      hasApplicants: false,
      description:
        shiftForm.description.trim() ||
        'Membantu operasional kerja sesuai arahan PIC di lokasi.',
      requirements:
        shiftForm.requirements.trim() ||
        'Berpakaian rapi dan datang 15 menit sebelum mulai.',
      perks: ['Air mineral', 'Pembayaran jelas'],
    }
    setDemoData((prev) => ({
      ...prev,
      companyBalanceActive: prev.companyBalanceActive - totalLock,
      companyBalanceProcess: prev.companyBalanceProcess + totalLock,
      shifts: [newShift, ...prev.shifts],
      ledger: [
        {
          id: 'tx-' + Date.now(),
          userId: 'demo-co-2',
          owner: 'company',
          type: 'lock',
          gross: totalLock,
          fee: 0,
          net: totalLock,
          note: `Saldo proses: ${newShift.title} (${spots} slot)`,
          createdAt: 'Hari ini',
        },
        ...prev.ledger,
      ],
    }))
    setShiftForm({ ...shiftForm, title: '', description: '', requirements: '' })
    setActiveTab('home')
    notify('Pekerjaan berhasil tayang & dana masuk ke Saldo Proses.')
  }

  const handleReviewSubmit = async (e) => {
    e.preventDefault()
    if (!reviewModal) return
    if (isReal && session?.user && reviewModal.targetId) {
      const { error } = await supabase.rpc('submit_review_rpc', {
        p_target_id: reviewModal.targetId,
        p_booking_id: reviewModal.bookingId || null,
        p_rating: reviewRating,
        p_comment: reviewComment.trim(),
      })
      if (error) return notify(error.message)
      await loadSupabaseData(session.user)
      setReviewComment('')
      setReviewRating(5)
      setReviewModal(null)
      notify('Ulasan & rating terkirim.')
      return
    }
    setDemoData((prev) => ({
      ...prev,
      reviews: [
        {
          id: 'rev-' + Date.now(),
          target: reviewModal.target,
          fromName: reviewModal.fromName,
          rating: reviewRating,
          comment: reviewComment.trim() || 'Kerja sama sangat baik.',
          date: 'Hari ini',
        },
        ...prev.reviews,
      ],
    }))
    setReviewComment('')
    setReviewRating(5)
    setReviewModal(null)
    notify('Ulasan & rating terkirim.')
  }

  // ==================== LOADING SCREEN ====================
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F7F7F7] flex flex-col items-center justify-center p-4 gap-3">
        <LokaMark squircle={true} size={48} />
        <p className="text-xs font-bold text-[#737373]">Memuat akun LOKA...</p>
      </div>
    )
  }

  // ==================== ADMIN PANEL ROUTE (#/admin-loka) ====================
  if (isAdminRoute) {
    if (authMode === 'none') {
      return (
        <div className="min-h-screen bg-[#F7F7F7] flex flex-col items-center justify-center p-4">
          {toast && (
            <div className="fixed top-4 z-50 bg-[#111111] text-white text-xs font-bold px-4 py-2.5 rounded-full">
              {toast}
            </div>
          )}
          <div className="w-full max-w-md bg-white border border-[#E5E5E5] rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <LokaMark squircle={true} size={42} />
                <div>
                  <h1 className="text-lg font-extrabold leading-none">LOKA Admin</h1>
                  <p className="text-xs text-[#737373] mt-0.5">Panel Verifikasi &amp; Moderasi</p>
                </div>
              </div>
              <button
                type="button"
                onClick={goToApp}
                className="text-xs font-bold text-[#737373] hover:text-[#111111]"
              >
                Ke App
              </button>
            </div>

            {authNotice && (
              <div className="rounded-2xl p-3 text-xs font-semibold border bg-[#FF621E]/10 border-[#FF621E]/40 text-[#111111]">
                {authNotice.text}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-3">
              <div className="space-y-1">
                <label className="block text-xs font-bold">Email Admin</label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="admin@email.com"
                  className="w-full h-11 rounded-xl border border-[#E5E5E5] px-3.5 text-sm"
                />
              </div>
              <PasswordInput
                label="Password"
                value={loginPassword}
                onChange={setLoginPassword}
                placeholder="Masukkan password admin"
              />
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-full bg-[#111111] text-white text-sm font-extrabold disabled:opacity-60"
              >
                {submitting ? 'Memverifikasi...' : 'Masuk Admin Panel'}
              </button>
            </form>

            <div className="pt-3 border-t border-[#E5E5E5] space-y-2">
              <button
                type="button"
                onClick={() => {
                  setDemoIsAdmin(true)
                  setAuthMode('demo')
                  setSettingsForm(demoData.settings || DEFAULT_SETTINGS)
                }}
                className="w-full py-2.5 rounded-full border border-[#E5E5E5] text-xs font-bold hover:bg-[#F7F7F7]"
              >
                Buka Mode Demo Admin
              </button>
            </div>
          </div>
        </div>
      )
    }

    if (!isAdminUser) {
      return (
        <div className="min-h-screen bg-[#F7F7F7] flex flex-col items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border border-[#E5E5E5] rounded-3xl p-6 space-y-4 text-center">
            <ShieldCheck className="w-10 h-10 text-[#FF621E] mx-auto" />
            <h2 className="text-lg font-extrabold">Akses Admin Ditolak</h2>
            <p className="text-xs text-[#525252] leading-relaxed">
              Akun <strong>{session?.user?.email || 'ini'}</strong> belum terdaftar sebagai
              admin (`is_admin = true`).
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={goToApp}
                className="py-2.5 rounded-full border border-[#E5E5E5] text-xs font-bold"
              >
                Kembali ke App
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="py-2.5 rounded-full bg-[#111111] text-white text-xs font-bold"
              >
                Keluar Akun
              </button>
            </div>
          </div>
        </div>
      )
    }

    const PAGE_SIZE_ADMIN = 5

    const filteredReqs = allWalletRequests.filter(
      (r) =>
        r.reqType === adminTab &&
        (adminReqFilter === 'all' || r.status === adminReqFilter)
    )
    const totalAdminReqPages = Math.max(
      1,
      Math.ceil(filteredReqs.length / PAGE_SIZE_ADMIN)
    )
    const visibleReqs = filteredReqs.slice(
      (adminReqPage - 1) * PAGE_SIZE_ADMIN,
      adminReqPage * PAGE_SIZE_ADMIN
    )

    const usersList = (isReal ? sbState.allProfiles : Object.values(profileById)).filter(
      (p) => {
        const q = adminUserSearch.trim().toLowerCase()
        if (!q) return true
        return (
          String(p.full_name || '').toLowerCase().includes(q) ||
          String(p.company_name || '').toLowerCase().includes(q) ||
          String(p.email || '').toLowerCase().includes(q)
        )
      }
    )

    const pagedWorkers = adminStats.workers.slice(
      (workerPage - 1) * PAGE_SIZE_ADMIN,
      workerPage * PAGE_SIZE_ADMIN
    )
    const totalWorkerPages = Math.max(
      1,
      Math.ceil(adminStats.workers.length / PAGE_SIZE_ADMIN)
    )

    const pagedCompanies = adminStats.companies.slice(
      (companyPage - 1) * PAGE_SIZE_ADMIN,
      companyPage * PAGE_SIZE_ADMIN
    )
    const totalCompanyPages = Math.max(
      1,
      Math.ceil(adminStats.companies.length / PAGE_SIZE_ADMIN)
    )

    const pagedActiveShifts = openShifts.slice(
      (activeShiftPage - 1) * PAGE_SIZE_ADMIN,
      activeShiftPage * PAGE_SIZE_ADMIN
    )
    const totalActiveShiftPages = Math.max(
      1,
      Math.ceil(openShifts.length / PAGE_SIZE_ADMIN)
    )

    return (
      <div className="min-h-screen bg-[#F7F7F7] pb-16">
        {toast && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-[#111111] text-white text-xs font-bold px-4 py-2.5 rounded-full whitespace-nowrap">
            {toast}
          </div>
        )}

        <header className="sticky top-0 z-30 bg-[#111111] text-white">
          <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <LokaMark size={26} />
              <div className="min-w-0">
                <p className="text-sm font-extrabold leading-none truncate">
                  Admin LOKA
                </p>
                <p className="text-[10px] text-white/60 mt-0.5 truncate">
                  {isDemo ? 'Mode Demo Admin' : session?.user?.email}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {isReal && (
                <button
                  type="button"
                  onClick={() => session?.user && loadSupabaseData(session.user)}
                  className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center"
                  aria-label="Muat ulang"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                </button>
              )}
              <button
                type="button"
                onClick={goToApp}
                className="px-2.5 py-1.5 rounded-full bg-white/10 text-[11px] font-bold"
              >
                App
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center"
                aria-label="Keluar"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-lg mx-auto px-4 pt-4 space-y-4">
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {[
              { id: 'overview', label: 'Ringkasan', icon: ShieldCheck },
              {
                id: 'verification',
                label: `Verifikasi (${adminStats.pendVerCount})`,
                icon: CheckCircle2,
              },
              {
                id: 'deposit',
                label: `Deposit (${adminStats.pendDepCount})`,
                icon: ArrowDownLeft,
              },
              {
                id: 'withdraw',
                label: `Withdraw (${adminStats.pendWdCount})`,
                icon: ArrowUpRight,
              },
              { id: 'data', label: 'User & Kerja', icon: Users },
              { id: 'settings', label: 'Rekening', icon: Settings },
            ].map((t) => {
              const Icon = t.icon
              const active = adminTab === t.id
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setAdminTab(t.id)
                    setAdminReqPage(1)
                  }}
                  className={`px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap flex items-center gap-1.5 border ${
                    active
                      ? 'bg-[#FF621E] text-white border-[#FF621E]'
                      : 'bg-white text-[#111111] border-[#E5E5E5]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" /> {t.label}
                </button>
              )
            })}
          </div>

          {adminTab === 'overview' && (
            <div className="space-y-4">
              <div className="bg-[#111111] text-white rounded-3xl p-5 space-y-2 tabular-nums">
                <p className="text-xs text-white/60">
                  Total Dana Terkunci Beredar (Wajib Ada di Rekening)
                </p>
                <p className="text-3xl font-extrabold">
                  {formatRp(adminStats.lockedFundsLiability)}
                </p>
                <p className="text-xs text-[#FF621E] font-bold pt-1">
                  Akumulasi Biaya Layanan Platform: {formatRp(adminStats.totalFeeEarned)}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 tabular-nums">
                <button
                  type="button"
                  onClick={() => {
                    setAdminTab('deposit')
                    setAdminReqFilter('pending')
                    setAdminReqPage(1)
                  }}
                  className="text-left bg-white border border-[#E5E5E5] rounded-2xl p-4 space-y-1 hover:border-[#FF621E]"
                >
                  <p className="text-[11px] font-bold text-[#737373]">Deposit Pending</p>
                  <p className="text-2xl font-extrabold text-[#FF621E]">
                    {adminStats.pendDepCount}
                  </p>
                  <p className="text-xs font-semibold text-[#111111]">
                    {formatRp(adminStats.pendDepSum)}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdminTab('withdraw')
                    setAdminReqFilter('pending')
                    setAdminReqPage(1)
                  }}
                  className="text-left bg-white border border-[#E5E5E5] rounded-2xl p-4 space-y-1 hover:border-[#FF621E]"
                >
                  <p className="text-[11px] font-bold text-[#737373]">Withdraw Pending</p>
                  <p className="text-2xl font-extrabold text-[#111111]">
                    {adminStats.pendWdCount}
                  </p>
                  <p className="text-xs font-semibold text-[#525252]">
                    {formatRp(adminStats.pendWdSum)}
                  </p>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
                <div className="bg-white border border-[#E5E5E5] rounded-2xl p-3">
                  <div className="text-lg font-extrabold">{adminStats.totalWorkers}</div>
                  <div className="text-[10px] text-[#737373]">Pekerja</div>
                </div>
                <div className="bg-white border border-[#E5E5E5] rounded-2xl p-3">
                  <div className="text-lg font-extrabold">{adminStats.totalCompanies}</div>
                  <div className="text-[10px] text-[#737373]">Mitra</div>
                </div>
                <div className="bg-white border border-[#E5E5E5] rounded-2xl p-3">
                  <div className="text-lg font-extrabold">{adminStats.openShifts}</div>
                  <div className="text-[10px] text-[#737373]">Kerja Aktif</div>
                </div>
              </div>

              <div className="bg-white border border-[#E5E5E5] rounded-2xl p-4 space-y-3 text-xs">
                <h3 className="text-sm font-extrabold">Edit Kategori Pekerjaan</h3>
                <form onSubmit={handleAddCategory} className="flex gap-2">
                  <input
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="Nama kategori baru (mis. Barista, Event Crew)"
                    className="flex-1 h-10 rounded-xl border border-[#E5E5E5] px-3 text-xs"
                  />
                  <button
                    type="submit"
                    className="px-4 h-10 rounded-full bg-[#FF621E] text-white font-bold shrink-0"
                  >
                    Tambah
                  </button>
                </form>
                <div className="flex flex-wrap gap-1.5">
                  {(isReal ? sbState.categories : demoData.categories).map((cat) => (
                    <span
                      key={cat}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F7F7F7] border border-[#E5E5E5] font-bold"
                    >
                      {cat}
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat)}
                        className="text-[#737373] hover:text-[#111111]"
                        aria-label={`Hapus ${cat}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#E5E5E5] rounded-2xl p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold">Tabel Pekerja</h3>
                  <span className="text-[11px] text-[#737373] tabular-nums">
                    Hal {workerPage}/{totalWorkerPages}
                  </span>
                </div>
                <div className="divide-y divide-[#E5E5E5]">
                  {pagedWorkers.map((w, i) => (
                    <div
                      key={w.id || i}
                      className="py-2 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-bold truncate">{w.full_name || 'Pekerja'}</p>
                        <p className="text-[10px] text-[#737373] truncate">
                          {w.email || '-'} • {w.city || 'Jakarta Selatan'}
                        </p>
                      </div>
                      <span className="font-bold text-[11px] tabular-nums shrink-0">
                        {formatRp(w.balance_active || 0)}
                      </span>
                    </div>
                  ))}
                </div>
                {totalWorkerPages > 1 && (
                  <div className="flex items-center gap-1 pt-2">
                    {Array.from({ length: totalWorkerPages }, (_, idx) => idx + 1).map(
                      (p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setWorkerPage(p)}
                          className={`w-7 h-7 rounded-full text-[11px] font-bold ${
                            workerPage === p
                              ? 'bg-[#111111] text-white'
                              : 'bg-[#F7F7F7] text-[#525252]'
                          }`}
                        >
                          {p}
                        </button>
                      )
                    )}
                  </div>
                )}
              </div>

              <div className="bg-white border border-[#E5E5E5] rounded-2xl p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold">Tabel Mitra</h3>
                  <span className="text-[11px] text-[#737373] tabular-nums">
                    Hal {companyPage}/{totalCompanyPages}
                  </span>
                </div>
                <div className="divide-y divide-[#E5E5E5]">
                  {pagedCompanies.map((c, i) => (
                    <div
                      key={c.id || i}
                      className="py-2 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-bold truncate">
                          {c.company_name || c.full_name || 'Mitra Bisnis'}
                        </p>
                        <p className="text-[10px] text-[#737373] truncate">
                          {c.business_category || 'Mitra'} • {c.city || 'Jakarta Selatan'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => startEditCompanyInfo(c)}
                        className="px-2.5 py-1 rounded-full border border-[#E5E5E5] text-[11px] font-bold shrink-0"
                      >
                        Edit Usaha
                      </button>
                    </div>
                  ))}
                </div>
                {totalCompanyPages > 1 && (
                  <div className="flex items-center gap-1 pt-2">
                    {Array.from({ length: totalCompanyPages }, (_, idx) => idx + 1).map(
                      (p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setCompanyPage(p)}
                          className={`w-7 h-7 rounded-full text-[11px] font-bold ${
                            companyPage === p
                              ? 'bg-[#111111] text-white'
                              : 'bg-[#F7F7F7] text-[#525252]'
                          }`}
                        >
                          {p}
                        </button>
                      )
                    )}
                  </div>
                )}
              </div>

              <div className="bg-white border border-[#E5E5E5] rounded-2xl p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold">Tabel Kerja Aktif</h3>
                  <span className="text-[11px] text-[#737373] tabular-nums">
                    Hal {activeShiftPage}/{totalActiveShiftPages}
                  </span>
                </div>
                {pagedActiveShifts.length === 0 ? (
                  <p className="text-[#737373]">Belum ada kerja aktif.</p>
                ) : (
                  <div className="divide-y divide-[#E5E5E5]">
                    {pagedActiveShifts.map((s) => (
                      <div
                        key={s.id}
                        className="py-2 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-bold truncate">{s.title}</p>
                          <p className="text-[10px] text-[#737373] truncate">
                            {s.companyName} • Sisa {s.spotsRemaining}/{s.spotsTotal} slot
                          </p>
                        </div>
                        <span className="font-extrabold text-[11px] tabular-nums shrink-0">
                          {formatRp(s.grossPay)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                {totalActiveShiftPages > 1 && (
                  <div className="flex items-center gap-1 pt-2">
                    {Array.from(
                      { length: totalActiveShiftPages },
                      (_, idx) => idx + 1
                    ).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setActiveShiftPage(p)}
                        className={`w-7 h-7 rounded-full text-[11px] font-bold ${
                          activeShiftPage === p
                            ? 'bg-[#111111] text-white'
                            : 'bg-[#F7F7F7] text-[#525252]'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {adminTab === 'verification' && (
            <div className="space-y-3">
              {allVerificationRequests.length === 0 ? (
                <div className="bg-white border border-dashed border-[#E5E5E5] rounded-2xl p-8 text-center text-xs text-[#737373]">
                  Belum ada pengajuan verifikasi badge.
                </div>
              ) : (
                allVerificationRequests.map((vr) => {
                  const prof = profileById[vr.user_id]
                  const userName =
                    prof?.company_name || prof?.full_name || 'Pengguna LOKA'
                  return (
                    <div
                      key={vr.id}
                      className="bg-white border border-[#E5E5E5] rounded-2xl p-4 space-y-3 text-xs"
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <span className="text-[10px] font-bold uppercase text-[#FF621E]">
                            {vr.role === 'company' ? 'Mitra Bisnis' : 'Pekerja'}
                          </span>
                          <h3 className="text-sm font-extrabold">{userName}</h3>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F7F7F7]">
                          {vr.status}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        {vr.ktp_path && (
                          <button
                            type="button"
                            onClick={() => setPreviewProof(vr.ktp_path)}
                            className="border border-[#E5E5E5] rounded-xl p-2 text-left"
                          >
                            <img
                              src={vr.ktp_path}
                              alt="KTP"
                              className="w-full h-24 object-cover rounded-lg mb-1"
                            />
                            <span className="font-bold">Foto KTP</span>
                          </button>
                        )}
                        {vr.selfie_ktp_path && (
                          <button
                            type="button"
                            onClick={() => setPreviewProof(vr.selfie_ktp_path)}
                            className="border border-[#E5E5E5] rounded-xl p-2 text-left"
                          >
                            <img
                              src={vr.selfie_ktp_path}
                              alt="Selfie KTP"
                              className="w-full h-24 object-cover rounded-lg mb-1"
                            />
                            <span className="font-bold">Selfie + KTP</span>
                          </button>
                        )}
                        {vr.siup_path && (
                          <button
                            type="button"
                            onClick={() => setPreviewProof(vr.siup_path)}
                            className="col-span-2 border border-[#E5E5E5] rounded-xl p-2 text-left"
                          >
                            <img
                              src={vr.siup_path}
                              alt="SIUP"
                              className="w-full h-28 object-cover rounded-lg mb-1"
                            />
                            <span className="font-bold">Dokumen SIUP</span>
                          </button>
                        )}
                      </div>

                      {vr.status === 'pending' && (
                        <div className="space-y-2 pt-2 border-t border-[#E5E5E5]">
                          <input
                            placeholder="Alasan jika ditolak (opsional)"
                            value={adminNotes[vr.id] || ''}
                            onChange={(e) =>
                              setAdminNotes((prev) => ({
                                ...prev,
                                [vr.id]: e.target.value,
                              }))
                            }
                            className="w-full h-9 rounded-xl border border-[#E5E5E5] px-3 text-xs"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => handleAdminVerificationDecision(vr, 'reject')}
                              className="py-2 rounded-full border border-[#E5E5E5] font-bold"
                            >
                              Tolak
                            </button>
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => handleAdminVerificationDecision(vr, 'approve')}
                              className="py-2 rounded-full bg-[#FF621E] text-white font-extrabold"
                            >
                              Setujui &amp; Hapus File
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })
              )}
            </div>
          )}

          {(adminTab === 'deposit' || adminTab === 'withdraw') && (
            <div className="space-y-3">
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {[
                  { id: 'pending', label: 'Menunggu' },
                  { id: 'approved', label: 'Disetujui' },
                  { id: 'rejected', label: 'Ditolak' },
                  { id: 'all', label: 'Semua' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setAdminReqFilter(f.id)
                      setAdminReqPage(1)
                    }}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
                      adminReqFilter === f.id
                        ? 'bg-[#111111] text-white border-[#111111]'
                        : 'bg-white text-[#525252] border-[#E5E5E5]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {visibleReqs.length === 0 ? (
                <div className="bg-white border border-dashed border-[#E5E5E5] rounded-2xl p-8 text-center text-xs text-[#737373]">
                  Tidak ada pengajuan {adminTab} di status ini.
                </div>
              ) : (
                visibleReqs.map((req) => {
                  const prof = profileById[req.userId]
                  const userLabel = prof
                    ? req.ownerRole === 'company'
                      ? prof.company_name || prof.full_name || 'Mitra Bisnis'
                      : prof.full_name || 'Pekerja'
                    : req.accountHolder || 'Pengguna LOKA'
                  const selectedAdminProof = adminWithdrawProofs[req.id] || ''
                  return (
                    <div
                      key={req.id}
                      className="bg-white border border-[#E5E5E5] rounded-2xl p-4 space-y-3 text-xs"
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <span className="text-[10px] font-bold uppercase text-[#FF621E]">
                            {req.ownerRole === 'company' ? 'Mitra Bisnis' : 'Pekerja'} •{' '}
                            {req.createdAt}
                          </span>
                          <h3 className="text-sm font-extrabold text-[#111111]">
                            {userLabel}
                          </h3>
                          {prof?.email && (
                            <p className="text-[11px] text-[#737373]">{prof.email}</p>
                          )}
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            req.status === 'pending'
                              ? 'bg-[#FF621E]/15 text-[#FF621E]'
                              : req.status === 'approved'
                                ? 'bg-[#111111] text-white'
                                : 'bg-[#E5E5E5] text-[#525252]'
                          }`}
                        >
                          {req.status === 'pending'
                            ? 'Menunggu'
                            : req.status === 'approved'
                              ? 'Disetujui'
                              : 'Ditolak'}
                        </span>
                      </div>

                      <div className="bg-[#F7F7F7] rounded-xl p-3 space-y-1 tabular-nums">
                        <div className="flex justify-between">
                          <span>Nominal saldo</span>
                          <strong>{formatRp(req.grossAmount)}</strong>
                        </div>
                        <div className="flex justify-between">
                          <span>Biaya layanan</span>
                          <strong>{formatRp(req.feeAmount)}</strong>
                        </div>
                        <div className="flex justify-between pt-1 border-t border-[#E5E5E5]">
                          <span>
                            {req.reqType === 'deposit'
                              ? 'Wajib masuk rekening'
                              : 'Wajib transfer bersih'}
                          </span>
                          <strong className="text-[#FF621E]">
                            {formatRp(req.netAmount)}
                          </strong>
                        </div>
                      </div>

                      {req.reqType === 'withdraw' && (
                        <div className="border border-[#E5E5E5] rounded-xl p-3 space-y-1">
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-[#111111]">
                              {req.bankName} — {req.accountNumber}
                            </span>
                            <button
                              type="button"
                              onClick={() => copyText(req.accountNumber, 'No. Rekening')}
                              className="text-[11px] font-bold text-[#FF621E] flex items-center gap-1"
                            >
                              <Copy className="w-3 h-3" /> Salin
                            </button>
                          </div>
                          <p className="text-[#525252]">a.n. {req.accountHolder}</p>
                        </div>
                      )}

                      {req.note && (
                        <p className="text-[#525252]">
                          <strong>Catatan user:</strong> {req.note}
                        </p>
                      )}

                      {req.proofData && (
                        <button
                          type="button"
                          onClick={() => setPreviewProof(req.proofData)}
                          className="w-full border border-[#E5E5E5] rounded-xl p-2 flex items-center gap-2 hover:border-[#111111]"
                        >
                          <img
                            src={req.proofData}
                            alt="Bukti transfer"
                            className="w-12 h-12 object-cover rounded-lg border border-[#E5E5E5]"
                          />
                          <span className="font-bold text-[#111111] flex items-center gap-1">
                            <ImageIcon className="w-3.5 h-3.5" /> Lihat Bukti Transfer User
                          </span>
                        </button>
                      )}

                      {req.adminProofData && (
                        <button
                          type="button"
                          onClick={() => setPreviewProof(req.adminProofData)}
                          className="w-full border border-[#E5E5E5] rounded-xl p-2 flex items-center gap-2 hover:border-[#111111]"
                        >
                          <img
                            src={req.adminProofData}
                            alt="Bukti transfer admin"
                            className="w-12 h-12 object-cover rounded-lg border border-[#E5E5E5]"
                          />
                          <span className="font-bold text-[#111111] flex items-center gap-1">
                            <ImageIcon className="w-3.5 h-3.5 text-[#FF621E]" /> Lihat Bukti Transfer Admin
                          </span>
                        </button>
                      )}

                      {req.adminNote && req.status !== 'pending' && (
                        <p className="text-[#525252]">
                          <strong>Catatan admin:</strong> {req.adminNote}
                        </p>
                      )}

                      {req.status === 'pending' && (
                        <div className="space-y-2 pt-2 border-t border-[#E5E5E5]">
                          {req.reqType === 'withdraw' && (
                            <div className="space-y-1.5">
                              <label className="cursor-pointer w-full py-2 px-3 rounded-xl border border-dashed border-[#111111]/40 bg-[#F7F7F7] flex items-center justify-center gap-2 text-[11px] font-bold text-[#111111]">
                                <Upload className="w-3.5 h-3.5 text-[#FF621E]" />
                                {proofLoading
                                  ? 'Mengompres bukti...'
                                  : selectedAdminProof
                                    ? 'Ganti Bukti Transfer Admin'
                                    : 'Unggah Bukti Transfer Admin (Wajib untuk Approve)'}
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => handleAdminWithdrawProofFile(req.id, e)}
                                  className="hidden"
                                />
                              </label>
                              {selectedAdminProof && (
                                <img
                                  src={selectedAdminProof}
                                  alt="Pratinjau bukti admin"
                                  className="w-full h-28 object-cover rounded-xl border border-[#E5E5E5]"
                                />
                              )}
                            </div>
                          )}
                          <input
                            placeholder="Catatan admin / alasan tolak / ref transfer (opsional)"
                            value={adminNotes[req.id] || ''}
                            onChange={(e) =>
                              setAdminNotes((prev) => ({
                                ...prev,
                                [req.id]: e.target.value,
                              }))
                            }
                            className="w-full h-9 rounded-xl border border-[#E5E5E5] px-3 text-xs"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => handleAdminReview(req, 'reject')}
                              className="py-2 rounded-full border border-[#E5E5E5] text-[#111111] font-bold flex items-center justify-center gap-1"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Tolak
                            </button>
                            <button
                              type="button"
                              disabled={submitting || proofLoading}
                              onClick={() => handleAdminReview(req, 'approve')}
                              className="py-2 rounded-full bg-[#FF621E] text-white font-extrabold flex items-center justify-center gap-1 disabled:opacity-60"
                            >
                              <Check className="w-3.5 h-3.5" />{' '}
                              {req.reqType === 'deposit' ? 'Setujui' : 'Sudah Transfer'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })
              )}

              {totalAdminReqPages > 1 && (
                <div className="flex items-center gap-1 pt-1">
                  {Array.from({ length: totalAdminReqPages }, (_, idx) => idx + 1).map(
                    (p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setAdminReqPage(p)}
                        className={`w-7 h-7 rounded-full text-[11px] font-bold ${
                          adminReqPage === p
                            ? 'bg-[#111111] text-white'
                            : 'bg-white border border-[#E5E5E5] text-[#525252]'
                        }`}
                      >
                        {p}
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          )}

          {adminTab === 'data' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <h2 className="text-sm font-extrabold">Pengguna Terdaftar</h2>
                <input
                  value={adminUserSearch}
                  onChange={(e) => setAdminUserSearch(e.target.value)}
                  placeholder="Cari nama / brand / email..."
                  className="w-full h-10 rounded-full border border-[#E5E5E5] bg-white px-4 text-xs"
                />
                <div className="space-y-2">
                  {usersList.map((u, idx) => (
                    <div
                      key={u.id || idx}
                      className="bg-white border border-[#E5E5E5] rounded-2xl p-3.5 flex justify-between items-center gap-2 text-xs tabular-nums"
                    >
                      <div className="min-w-0">
                        <p className="font-extrabold truncate">
                          {u.company_name || u.full_name || 'Pengguna'}
                          {u.is_admin ? ' (Admin)' : ''}
                        </p>
                        <p className="text-[11px] text-[#737373] truncate">
                          {u.role} • {u.email || '-'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {u.role === 'company' && (
                          <button
                            type="button"
                            onClick={() => startEditCompanyInfo(u)}
                            className="px-2.5 py-1 rounded-full border border-[#E5E5E5] text-[10px] font-bold"
                          >
                            Edit Usaha
                          </button>
                        )}
                        <div className="text-right">
                          <p className="font-extrabold">
                            {formatRp(u.balance_active || 0)}
                          </p>
                          <p className="text-[10px] text-[#737373]">
                            Proses: {formatRp(u.balance_process || 0)}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <h2 className="text-sm font-extrabold">Moderasi Kerja</h2>
                {allShifts.length === 0 ? (
                  <p className="text-xs text-[#737373] bg-white border border-[#E5E5E5] rounded-2xl p-4 text-center">
                    Belum ada data kerja.
                  </p>
                ) : (
                  allShifts.map((s) => (
                    <div
                      key={s.id}
                      className="bg-white border border-[#E5E5E5] rounded-2xl p-3.5 flex justify-between items-center gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-extrabold truncate">{s.title}</p>
                        <p className="text-[11px] text-[#737373]">
                          {s.companyName} • Sisa {s.spotsRemaining}/{s.spotsTotal} slot •{' '}
                          {s.status}
                        </p>
                      </div>
                      {s.status !== 'closed' && (
                        <button
                          type="button"
                          onClick={() => handleCloseShiftRefund(s)}
                          className="px-3 py-1.5 rounded-full border border-[#E5E5E5] font-bold shrink-0"
                        >
                          Tutup &amp; Refund
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {adminTab === 'settings' && (
            <form
              onSubmit={handleSaveSettings}
              className="bg-white border border-[#E5E5E5] rounded-3xl p-5 space-y-3 text-xs"
            >
              <h2 className="text-base font-extrabold">Rekening Penampungan LOKA</h2>
              <p className="text-[#737373] leading-relaxed">
                Informasi ini otomatis ditampilkan kepada Mitra di layar Deposit.
              </p>
              <div className="space-y-1">
                <label className="font-bold">Nama Bank / E-Wallet</label>
                <input
                  required
                  placeholder="Contoh: BCA"
                  value={settingsForm.bankName}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, bankName: e.target.value })
                  }
                  className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold">Nomor Rekening</label>
                <input
                  required
                  placeholder="Contoh: 1234567890"
                  value={settingsForm.bankAccountNumber}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      bankAccountNumber: e.target.value,
                    })
                  }
                  className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold">Nama Pemilik Rekening</label>
                <input
                  required
                  placeholder="Contoh: Geraldi Rizki Akbar"
                  value={settingsForm.bankAccountHolder}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      bankAccountHolder: e.target.value,
                    })
                  }
                  className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold">No. WhatsApp Admin (opsional)</label>
                <input
                  placeholder="Format 62812xxxxxxx"
                  value={settingsForm.adminWhatsapp}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, adminWhatsapp: e.target.value })
                  }
                  className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold">Instruksi Deposit</label>
                <textarea
                  rows={3}
                  value={settingsForm.depositInstruction}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      depositInstruction: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-[#E5E5E5] p-3 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-full bg-[#FF621E] text-white text-sm font-extrabold"
              >
                {submitting ? 'Menyimpan...' : 'Simpan Pengaturan Rekening'}
              </button>
            </form>
          )}
        </main>

        {editingCompanyId && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <form
              onSubmit={handleSaveCompanyInfoAdmin}
              className="w-full max-w-sm bg-white rounded-3xl p-5 space-y-3 text-xs"
            >
              <div className="flex justify-between items-center">
                <h3 className="font-extrabold text-sm">Edit Informasi Usaha Mitra</h3>
                <button
                  type="button"
                  onClick={() => setEditingCompanyId(null)}
                  aria-label="Tutup"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <input
                required
                placeholder="Nama usaha"
                value={editingCompanyForm.company_name}
                onChange={(e) =>
                  setEditingCompanyForm({
                    ...editingCompanyForm,
                    company_name: e.target.value,
                  })
                }
                className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm"
              />
              <input
                required
                placeholder="Kategori usaha"
                value={editingCompanyForm.business_category}
                onChange={(e) =>
                  setEditingCompanyForm({
                    ...editingCompanyForm,
                    business_category: e.target.value,
                  })
                }
                className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm"
              />
              <input
                required
                placeholder="Kota / Area"
                value={editingCompanyForm.city}
                onChange={(e) =>
                  setEditingCompanyForm({
                    ...editingCompanyForm,
                    city: e.target.value,
                  })
                }
                className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm"
              />
              <input
                required
                placeholder="Nama PIC"
                value={editingCompanyForm.pic_name}
                onChange={(e) =>
                  setEditingCompanyForm({
                    ...editingCompanyForm,
                    pic_name: e.target.value,
                  })
                }
                className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm"
              />
              <textarea
                rows={2}
                required
                placeholder="Alamat usaha"
                value={editingCompanyForm.address}
                onChange={(e) =>
                  setEditingCompanyForm({
                    ...editingCompanyForm,
                    address: e.target.value,
                  })
                }
                className="w-full rounded-xl border border-[#E5E5E5] p-3 text-sm"
              />
              <button
                type="submit"
                className="w-full h-10 rounded-full bg-[#FF621E] text-white font-extrabold text-sm"
              >
                Simpan Info Usaha
              </button>
            </form>
          </div>
        )}

        {previewProof && (
          <div
            onClick={() => setPreviewProof(null)}
            className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
          >
            <div className="max-w-md w-full space-y-2">
              <img
                src={previewProof}
                alt="Bukti dokumen penuh"
                className="w-full rounded-2xl border border-white/20"
              />
              <button
                type="button"
                onClick={() => setPreviewProof(null)}
                className="w-full py-2.5 rounded-full bg-white text-[#111111] text-xs font-bold"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </div>
    )
  }

  // ==================== AUTH SCREEN ====================
  if (authMode === 'none') {
    return (
      <div className="min-h-screen bg-[#F7F7F7] flex flex-col items-center justify-center p-4">
        {toast && (
          <div className="fixed top-4 z-50 bg-[#111111] text-white text-xs font-bold px-4 py-2.5 rounded-full">
            {toast}
          </div>
        )}
        <div className="w-full max-w-md bg-white border border-[#E5E5E5] rounded-3xl p-6">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <LokaMark squircle={true} size={44} />
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-[#111111] leading-none">
                  LOKA
                </h1>
                <p className="text-xs font-semibold text-[#737373] mt-0.5">
                  Lowongan Kerja
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 bg-[#F7F7F7] p-1 rounded-full border border-[#E5E5E5] mb-5">
            <button
              type="button"
              onClick={() => {
                setAuthView('login')
                setAuthNotice(null)
              }}
              className={`py-2 text-xs font-bold rounded-full transition ${
                authView === 'login' ? 'bg-[#111111] text-white' : 'text-[#525252]'
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthView('register')
                setAuthNotice(null)
              }}
              className={`py-2 text-xs font-bold rounded-full transition ${
                authView === 'register' ? 'bg-[#111111] text-white' : 'text-[#525252]'
              }`}
            >
              Daftar
            </button>
          </div>

          {authNotice && (
            <div
              className={`mb-4 rounded-2xl p-3 text-xs font-semibold leading-relaxed border ${
                authNotice.type === 'error'
                  ? 'bg-[#FF621E]/10 border-[#FF621E]/40 text-[#111111]'
                  : 'bg-[#F7F7F7] border-[#E5E5E5] text-[#111111]'
              }`}
            >
              {authNotice.text}
            </div>
          )}

          {authView === 'login' && (
            <form onSubmit={handleLogin} className="space-y-3.5">
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight leading-tight">
                  Cari kerja cepat,
                  <br />
                  <span className="text-[#FF621E]">pembayaran jelas.</span>
                </h2>
                <p className="text-xs text-[#737373] mt-1">
                  Masuk sebagai Pencari Kerja atau Mitra Bisnis dalam satu aplikasi.
                </p>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#111111]">Email</label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full h-11 rounded-xl border border-[#E5E5E5] px-3.5 text-sm focus:border-[#111111] focus:outline-none"
                />
              </div>
              <PasswordInput
                label="Password"
                value={loginPassword}
                onChange={setLoginPassword}
                placeholder="Masukkan password"
              />
              <div className="flex items-center justify-between text-xs">
                <label className="inline-flex items-center gap-2 font-bold text-[#111111] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-[#E5E5E5]"
                  />
                  Ingat saya
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setAuthView('forgot')
                    setAuthNotice(null)
                  }}
                  className="font-bold text-[#FF621E]"
                >
                  Lupa password?
                </button>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-full bg-[#FF621E] text-white text-sm font-extrabold disabled:opacity-60"
              >
                {submitting ? 'Memproses...' : 'Masuk'}
              </button>
            </form>
          )}

          {authView === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3">
              <div className="grid grid-cols-2 gap-2 mb-1">
                <button
                  type="button"
                  onClick={() => setRegRole('worker')}
                  className={`py-2.5 rounded-full border text-xs font-bold flex items-center justify-center gap-1.5 ${
                    regRole === 'worker'
                      ? 'border-[#111111] bg-[#111111] text-white'
                      : 'border-[#E5E5E5] text-[#525252]'
                  }`}
                >
                  <User className="w-3.5 h-3.5" /> Pencari Kerja
                </button>
                <button
                  type="button"
                  onClick={() => setRegRole('company')}
                  className={`py-2.5 rounded-full border text-xs font-bold flex items-center justify-center gap-1.5 ${
                    regRole === 'company'
                      ? 'border-[#111111] bg-[#111111] text-white'
                      : 'border-[#E5E5E5] text-[#525252]'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" /> Mitra Bisnis
                </button>
              </div>
              {regRole === 'worker' ? (
                <>
                  <input
                    required
                    placeholder="Nama lengkap"
                    value={regForm.fullName}
                    onChange={(e) => setRegForm({ ...regForm, fullName: e.target.value })}
                    className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm"
                  />
                  <input
                    type="email"
                    required
                    placeholder="Email aktif"
                    value={regForm.email}
                    onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                    className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm"
                  />
                  <input
                    required
                    placeholder="Nomor HP aktif (WhatsApp)"
                    value={regForm.phone}
                    onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                    className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={regForm.gender}
                      onChange={(e) => setRegForm({ ...regForm, gender: e.target.value })}
                      className="h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm bg-white"
                    >
                      <option value="laki-laki">Laki-laki</option>
                      <option value="perempuan">Perempuan</option>
                    </select>
                    <input
                      type="date"
                      required
                      value={regForm.birthDate}
                      onChange={(e) =>
                        setRegForm({ ...regForm, birthDate: e.target.value })
                      }
                      className="h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm"
                    />
                  </div>
                </>
              ) : (
                <>
                  <input
                    required
                    placeholder="Nama usaha / brand"
                    value={regForm.companyName}
                    onChange={(e) =>
                      setRegForm({ ...regForm, companyName: e.target.value })
                    }
                    className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm"
                  />
                  <select
                    value={regForm.category}
                    onChange={(e) => setRegForm({ ...regForm, category: e.target.value })}
                    className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm bg-white"
                  >
                    {[
                      ...(isReal ? sbState.categories : demoData.categories),
                      'Lainnya',
                    ].map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  {regForm.category === 'Lainnya' && (
                    <input
                      required
                      placeholder="Tulis kategori usaha sendiri"
                      value={regForm.customCategory}
                      onChange={(e) =>
                        setRegForm({ ...regForm, customCategory: e.target.value })
                      }
                      className="w-full h-10 rounded-xl border border-[#FF621E] px-3 text-sm"
                    />
                  )}
                  <input
                    type="email"
                    required
                    placeholder="Email perusahaan"
                    value={regForm.email}
                    onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                    className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm"
                  />
                  <input
                    required
                    placeholder="Nomor HP / WA aktif"
                    value={regForm.phone}
                    onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                    className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      required
                      placeholder="Kota / Area"
                      value={regForm.city}
                      onChange={(e) => setRegForm({ ...regForm, city: e.target.value })}
                      className="h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm"
                    />
                    <input
                      required
                      placeholder="Nama PIC"
                      value={regForm.picName}
                      onChange={(e) => setRegForm({ ...regForm, picName: e.target.value })}
                      className="h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm"
                    />
                  </div>
                  <input
                    required
                    placeholder="Alamat lengkap usaha"
                    value={regForm.address}
                    onChange={(e) => setRegForm({ ...regForm, address: e.target.value })}
                    className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm"
                  />
                </>
              )}
              <PasswordInput
                label="Password"
                value={regForm.password}
                onChange={(v) => setRegForm({ ...regForm, password: v })}
                placeholder="Minimal 6 karakter"
              />
              <PasswordInput
                label="Konfirmasi Password"
                value={regForm.confirmPassword}
                onChange={(v) => setRegForm({ ...regForm, confirmPassword: v })}
                placeholder="Ulangi password"
              />
              <input
                placeholder="Kode referral (opsional)"
                value={regForm.referralCode}
                onChange={(e) =>
                  setRegForm({ ...regForm, referralCode: e.target.value })
                }
                className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm"
              />
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-full bg-[#FF621E] text-white text-sm font-extrabold disabled:opacity-60"
              >
                {submitting
                  ? 'Mendaftarkan...'
                  : `Daftar sebagai ${regRole === 'worker' ? 'Pencari Kerja' : 'Mitra Bisnis'}`}
              </button>
              <p className="text-[11px] text-center text-[#737373] leading-relaxed pt-1">
                Dengan masuk, kamu setuju dengan{' '}
                <button
                  type="button"
                  onClick={() => setLegalModal('privacy')}
                  className="underline font-bold text-[#111111]"
                >
                  kebijakan privasi
                </button>{' '}
                dan{' '}
                <button
                  type="button"
                  onClick={() => setLegalModal('terms')}
                  className="underline font-bold text-[#111111]"
                >
                  ketentuan penggunaan
                </button>{' '}
                kita.
              </p>
            </form>
          )}

          {authView === 'forgot' && (
            <form onSubmit={handleForgotPassword} className="space-y-3.5">
              <p className="text-xs text-[#525252]">
                Masukkan email terdaftar untuk mengatur ulang password.
              </p>
              <input
                type="email"
                required
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full h-11 rounded-xl border border-[#E5E5E5] px-3.5 text-sm"
              />
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-full bg-[#111111] text-white text-sm font-bold disabled:opacity-60"
              >
                {submitting ? 'Mengirim...' : 'Kirim Tautan Reset'}
              </button>
              <button
                type="button"
                onClick={() => setAuthView('login')}
                className="w-full text-xs font-bold text-[#737373]"
              >
                Kembali ke Masuk
              </button>
            </form>
          )}
        </div>

        {legalModal && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-sm bg-white rounded-3xl p-5 space-y-3 text-xs">
              <div className="flex justify-between items-center">
                <h3 className="font-extrabold text-sm">
                  {legalModal === 'privacy'
                    ? 'Kebijakan Privasi LOKA'
                    : 'Ketentuan Penggunaan LOKA'}
                </h3>
                <button
                  type="button"
                  onClick={() => setLegalModal(null)}
                  aria-label="Tutup"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {legalModal === 'privacy' ? (
                <p className="text-[#525252] leading-relaxed">
                  Data akun dan transaksi digunakan untuk operasional LOKA. Dokumen
                  verifikasi (KTP, selfie KTP, atau SIUP) hanya dipakai saat proses
                  verifikasi badge dan langsung dihapus dari database setelah diverifikasi.
                </p>
              ) : (
                <p className="text-[#525252] leading-relaxed">
                  Pekerja memiliki fitur withdraw minimal Rp 10.000. Mitra memiliki fitur
                  deposit minimal Rp 500. Chat dibuka setelah pengajuan disetujui Mitra,
                  dan informasi usaha Mitra dikelola oleh admin.
                </p>
              )}
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="w-full h-10 rounded-full bg-[#111111] text-white font-bold"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
      </div>
    )
  }

  // ==================== MAIN APP ====================
  const heroShift = filteredShifts[0] || null
  const bookedJobs = myBookings.filter((b) => b.status === 'booked')
  const waitingJobs = myBookings.filter((b) => b.status === 'waiting_approval')
  const approvedJobs = myBookings.filter((b) => b.status === 'approved')

  const LEDGER_PAGE_SIZE = 5
  const totalWalletReqPages = Math.max(
    1,
    Math.ceil(myWalletRequests.length / LEDGER_PAGE_SIZE)
  )
  const pagedWalletRequests = myWalletRequests.slice(
    (walletReqPage - 1) * LEDGER_PAGE_SIZE,
    walletReqPage * LEDGER_PAGE_SIZE
  )

  const totalLedgerPages = Math.max(1, Math.ceil(myLedger.length / LEDGER_PAGE_SIZE))
  const pagedLedger = myLedger.slice(
    (ledgerPage - 1) * LEDGER_PAGE_SIZE,
    ledgerPage * LEDGER_PAGE_SIZE
  )

  const filteredReviews = allReviews.filter((r) => isReal || r.target === role)
  const totalReviewPages = Math.max(
    1,
    Math.ceil(filteredReviews.length / LEDGER_PAGE_SIZE)
  )
  const pagedReviews = filteredReviews.slice(
    (reviewPage - 1) * LEDGER_PAGE_SIZE,
    reviewPage * LEDGER_PAGE_SIZE
  )

  return (
    <div className="min-h-screen bg-[#F7F7F7] pb-28">
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-[#111111] text-white text-xs font-bold px-4 py-2.5 rounded-full whitespace-nowrap">
          {toast}
        </div>
      )}

      <header className="sticky top-0 z-30 bg-[#F7F7F7]/95 backdrop-blur-sm border-b border-[#E5E5E5]/70">
        <div className="max-w-md mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowLocationModal(true)}
            className="flex items-center gap-2 text-left min-w-0"
          >
            <LokaMark size={26} />
            <div className="min-w-0">
              <p className="text-[10px] font-semibold text-[#737373] leading-none">
                Kerja di sekitar
              </p>
              <p className="text-xs font-extrabold text-[#111111] flex items-center gap-0.5 mt-0.5 truncate">
                <MapPin className="w-3 h-3 text-[#FF621E] shrink-0" />
                <span className="truncate">{currentLocation}</span>
                <ChevronDown className="w-3 h-3 shrink-0" />
              </p>
            </div>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            {isReal && (
              <button
                type="button"
                onClick={() => session?.user && loadSupabaseData(session.user)}
                className="w-8 h-8 rounded-full bg-white border border-[#E5E5E5] flex items-center justify-center"
                aria-label="Muat ulang data"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 text-[#111111] ${syncing ? 'animate-spin' : ''}`}
                />
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowNotifDrawer(true)}
              className="w-8 h-8 rounded-full bg-white border border-[#E5E5E5] flex items-center justify-center relative"
              aria-label="Notifikasi"
            >
              <Bell className="w-4 h-4 text-[#111111]" />
              {unreadNotifCount > 0 && (
                <span className="w-2.5 h-2.5 rounded-full bg-[#FF621E] absolute top-1 right-1 border border-white" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 pt-4 space-y-5">
        {/* ==================== WORKER: HOME ==================== */}
        {role === 'worker' && activeTab === 'home' && (
          <>
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-[#111111] leading-[1.08]">
                Ambil kerja,
                <br />
                <span className="text-[#FF621E]">cuan cepat.</span>
              </h1>
              <p className="text-xs text-[#737373] mt-1.5 tabular-nums">
                {filteredShifts.length} lowongan terbuka di {currentLocation}.
              </p>
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#737373] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari posisi atau tempat..."
                  className="w-full h-11 rounded-full border border-[#E5E5E5] bg-white pl-10 pr-4 text-sm focus:border-[#111111] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = sortBy === 'highest' ? 'latest' : 'highest'
                  setSortBy(next)
                  notify(
                    next === 'highest'
                      ? 'Diurutkan: Bayaran tertinggi.'
                      : 'Diurutkan: Terbaru.'
                  )
                }}
                className="w-11 h-11 rounded-full bg-[#111111] text-white flex items-center justify-center shrink-0"
                aria-label="Urutkan"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-[#111111]">Minggu ini</h2>
                <button
                  type="button"
                  onClick={() => setSelectedDay('all')}
                  className="text-[11px] font-bold text-[#737373] flex items-center gap-1"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  {selectedDay === 'all' ? 'Semua tanggal' : 'Reset tanggal'}
                </button>
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {WEEK_DAYS.map((d) => {
                  const active = selectedDay === d.key
                  return (
                    <button
                      key={d.key}
                      type="button"
                      onClick={() =>
                        setSelectedDay((prev) => (prev === d.key ? 'all' : d.key))
                      }
                      className={`py-2.5 rounded-2xl flex flex-col items-center border transition tabular-nums ${
                        active
                          ? 'bg-[#111111] text-white border-[#111111]'
                          : 'bg-white text-[#111111] border-[#E5E5E5]'
                      }`}
                    >
                      <span
                        className={`text-[10px] font-semibold ${
                          active ? 'text-white/75' : 'text-[#737373]'
                        }`}
                      >
                        {d.label}
                      </span>
                      <span className="text-base font-extrabold leading-tight mt-0.5">
                        {d.num}
                      </span>
                      <span
                        className={`text-[10px] font-bold mt-1 px-1.5 py-0.5 rounded-full ${
                          active ? 'bg-[#FF621E] text-white' : 'text-[#737373]'
                        }`}
                      >
                        {dayCounts[d.key] || 0}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="bg-white border border-[#E5E5E5] rounded-2xl p-4 space-y-2 tabular-nums">
              <div className="flex items-center justify-between text-xs">
                <span className="font-extrabold text-[#111111]">
                  Target Kerja Selesai Hari Ini
                </span>
                <span className="font-extrabold text-[#FF621E]">
                  {completedTodayCount}/5 ({dailyProgressPct}%)
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[#F7F7F7] overflow-hidden border border-[#E5E5E5]">
                <div
                  className="h-full bg-[#FF621E] transition-all duration-300"
                  style={{ width: `${dailyProgressPct}%` }}
                />
              </div>
              <p className="text-[10px] text-[#737373]">
                Penuh (100%) saat 5 pekerjaan selesai dalam 1 hari; otomatis reset tiap hari.
              </p>
            </div>

            {heroShift ? (
              <div
                onClick={() => setSelectedShift(heroShift)}
                className="cursor-pointer bg-[#FF621E] text-white rounded-3xl p-5 space-y-4 border border-[#FF621E]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap gap-1.5">
                      <span className="bg-[#111111] text-white text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {heroShift.startsIn}
                      </span>
                      <span className="bg-white/25 text-white text-[10px] font-bold px-2.5 py-1 rounded-full">
                        {heroShift.spotsRemaining} slot tersisa
                      </span>
                    </div>
                    <div>
                      <h3 className="text-xl font-extrabold leading-tight">
                        {heroShift.title}
                      </h3>
                      <p className="text-xs text-white/90 flex items-center gap-1 mt-1">
                        <MapPin className="w-3 h-3" /> {heroShift.companyName} •{' '}
                        {heroShift.area}
                      </p>
                    </div>
                  </div>
                  <div className="w-16 h-16 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center shrink-0">
                    <Briefcase className="w-7 h-7 text-white" />
                  </div>
                </div>

                <div className="pt-3 border-t border-dashed border-white/35 flex items-end justify-between">
                  <div className="tabular-nums">
                    <div className="flex items-baseline gap-1">
                      <span className="text-2xl font-extrabold">
                        {formatRp(heroShift.hourlyPay)}
                      </span>
                      <span className="text-xs font-semibold text-white/85">/jam</span>
                    </div>
                    <p className="text-[11px] font-semibold text-white/90 mt-0.5">
                      {heroShift.startTime}–{heroShift.endTime} •{' '}
                      {formatRp(heroShift.grossPay)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleBookShift(heroShift)
                    }}
                    className="px-4 py-2 rounded-full bg-[#111111] text-white text-xs font-extrabold flex items-center gap-1"
                  >
                    Ambil <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white border border-dashed border-[#E5E5E5] rounded-3xl p-6 text-center space-y-1">
                <p className="text-sm font-extrabold text-[#111111]">
                  Belum ada lowongan tersedia
                </p>
                <p className="text-xs text-[#737373]">
                  Begitu Mitra Bisnis memasang kerja, lowongan langsung muncul di sini.
                </p>
              </div>
            )}

            <div className="bg-[#111111] text-white rounded-3xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white/90">Potensi Hari Ini</h3>
              </div>
              <div className="flex items-center gap-5">
                <div className="relative w-28 h-28 rounded-full border-[8px] border-white/10 flex flex-col items-center justify-center shrink-0">
                  <div className="absolute inset-[-8px] rounded-full border-[8px] border-[#FF621E] border-b-transparent border-l-transparent -rotate-45" />
                  <span className="text-base font-extrabold tabular-nums">
                    {formatCompactRp(earningsSummary.maxPay)}
                  </span>
                  <span className="text-[10px] text-white/60">maks / kerja</span>
                </div>
                <div className="space-y-2.5 flex-1 tabular-nums text-xs">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center">
                      <Briefcase className="w-3.5 h-3.5 text-[#FF621E]" />
                    </div>
                    <div>
                      <div className="font-extrabold">{earningsSummary.openCount}</div>
                      <div className="text-[10px] text-white/60">Lowongan terbuka</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center">
                      <MapPin className="w-3.5 h-3.5 text-[#FF621E]" />
                    </div>
                    <div>
                      <div className="font-extrabold">{earningsSummary.uniquePlaces}</div>
                      <div className="text-[10px] text-white/60">Tempat merekrut</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center">
                      <Wallet className="w-3.5 h-3.5 text-[#FF621E]" />
                    </div>
                    <div>
                      <div className="font-extrabold">
                        {formatCompactRp(earningsSummary.avgHourly)}
                      </div>
                      <div className="text-[10px] text-white/60">Rata-rata / jam</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">
              {categoriesList.map((cat) => {
                const active = selectedCategory === cat
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap border flex items-center gap-1.5 ${
                      active
                        ? 'bg-[#111111] text-white border-[#111111]'
                        : 'bg-white text-[#111111] border-[#E5E5E5]'
                    }`}
                  >
                    {cat}
                    <span
                      className={`text-[10px] tabular-nums ${
                        active ? 'text-[#FF621E]' : 'text-[#737373]'
                      }`}
                    >
                      {categoryCounts[cat] || 0}
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold">Lowongan tersedia</h2>
                <span className="text-xs font-bold text-[#737373]">
                  {sortBy === 'highest' ? 'Bayaran tertinggi' : 'Terbaru'}
                </span>
              </div>
              {filteredShifts.map((shift) => (
                <div
                  key={shift.id}
                  onClick={() => setSelectedShift(shift)}
                  className="cursor-pointer bg-white border border-[#E5E5E5] rounded-2xl p-4 space-y-2.5 hover:border-[#111111] transition"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold text-[#FF621E] flex items-center gap-1">
                        • {shift.startsIn}
                      </span>
                      <h3 className="text-base font-extrabold text-[#111111] mt-0.5">
                        {shift.title}
                      </h3>
                      <p className="text-xs text-[#737373] mt-0.5">
                        {formatRp(shift.hourlyPay)}/jam • {shift.companyName}
                      </p>
                    </div>
                    <div className="w-8 h-8 rounded-full bg-[#F7F7F7] flex items-center justify-center shrink-0">
                      <ArrowUpRight className="w-4 h-4 text-[#111111]" />
                    </div>
                  </div>
                  <p className="text-xs text-[#525252] line-clamp-2 leading-relaxed">
                    {shift.description}
                  </p>
                  <div className="flex items-center justify-between pt-2 border-t border-[#E5E5E5] text-xs tabular-nums">
                    <span className="font-semibold text-[#525252] flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {shift.startTime}–{shift.endTime}
                    </span>
                    <span className="font-extrabold text-[#111111]">
                      {formatRp(shift.grossPay)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ==================== WORKER: SCHEDULE ==================== */}
        {role === 'worker' && activeTab === 'schedule' && (
          <div className="space-y-3">
            <h2 className="text-xl font-extrabold">Jadwal Kerja Saya</h2>
            {myBookings.length === 0 ? (
              <div className="bg-white border border-dashed border-[#E5E5E5] rounded-2xl p-8 text-center text-xs text-[#737373]">
                Belum ada pekerjaan yang diambil. Pilih lowongan di tab Cari untuk mulai bekerja.
              </div>
            ) : (
              myBookings.map((bk) => (
                <div
                  key={bk.id}
                  className="bg-white border border-[#E5E5E5] rounded-2xl p-4 space-y-3"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-extrabold text-sm">{bk.title}</h3>
                      <p className="text-xs text-[#737373]">
                        {bk.companyName} • {bk.timeRange}
                      </p>
                    </div>
                    <span className="font-extrabold text-sm tabular-nums">
                      {formatRp(bk.grossPay)}
                    </span>
                  </div>
                  {bk.proofDriveUrl && (
                    <a
                      href={bk.proofDriveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FF621E] underline"
                    >
                      <FileText className="w-3 h-3" /> Bukti Google Drive Terkirim
                    </a>
                  )}
                  <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#E5E5E5]">
                    <span className="text-[11px] font-bold text-[#525252]">
                      {bk.status === 'booked' && 'Sedang Berjalan'}
                      {bk.status === 'waiting_approval' && 'Menunggu Persetujuan Mitra'}
                      {bk.status === 'approved' && 'Pembayaran Disetujui'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {bk.companyId && canChatWithPeer(bk.companyId) && (
                        <button
                          type="button"
                          onClick={() =>
                            handleOpenThread(bk.companyId, bk.companyName, 'Mitra Bisnis')
                          }
                          className="p-1.5 rounded-full border border-[#E5E5E5] text-[#111111]"
                          aria-label="Chat Mitra"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {bk.status === 'booked' && (
                        <button
                          type="button"
                          onClick={() => handleOpenFinishJobModal(bk)}
                          className="px-3.5 py-1.5 rounded-full bg-[#FF621E] text-white text-xs font-bold"
                        >
                          Selesaikan Kerja
                        </button>
                      )}
                      {bk.status === 'approved' && (
                        <button
                          type="button"
                          onClick={() =>
                            setReviewModal({
                              target: 'company',
                              targetId: bk.companyId,
                              bookingId: bk.id,
                              fromName: displayName,
                            })
                          }
                          className="px-3.5 py-1.5 rounded-full border border-[#E5E5E5] text-xs font-bold"
                        >
                          Beri Ulasan
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* ==================== COMPANY: MONITORING DASHBOARD ==================== */}
        {role === 'company' && activeTab === 'home' && (
          <div className="space-y-4">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-extrabold tracking-tight">{displayName}</h1>
                {isCurrentVerified && <VerifiedBadge />}
              </div>
              <p className="text-xs text-[#737373]">
                {isReal
                  ? `${sbState.profile?.business_category || 'Mitra Bisnis'} • ${
                      sbState.profile?.city || currentLocation
                    }`
                  : `${demoData.companyProfile.category} • ${demoData.companyProfile.city}`}
              </p>
            </div>

            <div className="bg-[#111111] text-white rounded-3xl p-5 space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs text-white/60">Saldo Aktif Mitra</p>
                  <p className="text-2xl font-extrabold tabular-nums mt-0.5">
                    {formatRp(balanceActive)}
                  </p>
                </div>
              </div>
              <p className="text-xs text-white/70 tabular-nums">
                Saldo Proses (Kerja Aktif):{' '}
                <strong className="text-white">{formatRp(balanceProcess)}</strong>
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => openWalletModal('deposit', 'company')}
                  className="w-full py-2.5 rounded-full bg-[#FF621E] text-white text-xs font-extrabold flex items-center justify-center gap-1"
                >
                  <ArrowDownLeft className="w-3.5 h-3.5" /> Deposit Saldo
                </button>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2 text-center tabular-nums">
              <div className="bg-white border border-[#E5E5E5] rounded-2xl p-2.5">
                <div className="text-lg font-extrabold text-[#111111]">
                  {companyShifts.filter((s) => s.status !== 'closed').length}
                </div>
                <div className="text-[10px] text-[#737373]">Kerja Aktif</div>
              </div>
              <div className="bg-white border border-[#E5E5E5] rounded-2xl p-2.5">
                <div className="text-lg font-extrabold text-[#111111]">
                  {bookedJobs.length}
                </div>
                <div className="text-[10px] text-[#737373]">Berjalan</div>
              </div>
              <div className="bg-white border border-[#E5E5E5] rounded-2xl p-2.5">
                <div className="text-lg font-extrabold text-[#FF621E]">
                  {waitingJobs.length}
                </div>
                <div className="text-[10px] text-[#737373]">Menunggu</div>
              </div>
              <div className="bg-white border border-[#E5E5E5] rounded-2xl p-2.5">
                <div className="text-lg font-extrabold text-[#111111]">
                  {approvedJobs.length}
                </div>
                <div className="text-[10px] text-[#737373]">Selesai</div>
              </div>
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {[
                { id: 'all', label: `Semua Kerja (${companyShifts.length})` },
                { id: 'booked', label: `Berjalan (${bookedJobs.length})` },
                { id: 'waiting_approval', label: `Menunggu (${waitingJobs.length})` },
                { id: 'approved', label: `Selesai (${approvedJobs.length})` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setCompanyFilter(t.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border ${
                    companyFilter === t.id
                      ? 'bg-[#111111] text-white border-[#111111]'
                      : 'bg-white text-[#525252] border-[#E5E5E5]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {companyFilter === 'all' && (
              <div className="space-y-2.5">
                {companyShifts.length === 0 ? (
                  <p className="text-xs text-[#737373] bg-white border border-dashed border-[#E5E5E5] rounded-2xl p-6 text-center">
                    Belum ada lowongan kerja. Deposit dulu lalu pasang kerja di tab Pasang.
                  </p>
                ) : (
                  companyShifts.map((shift) => (
                    <div
                      key={shift.id}
                      className="bg-white border border-[#E5E5E5] rounded-2xl p-4 space-y-2"
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <h3 className="text-sm font-extrabold text-[#111111]">
                            {shift.title}
                          </h3>
                          <p className="text-xs text-[#737373]">
                            {shift.startTime}–{shift.endTime} •{' '}
                            {formatRp(shift.grossPay)}/org
                          </p>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            shift.status === 'closed'
                              ? 'bg-[#E5E5E5] text-[#525252]'
                              : 'bg-[#FF621E]/10 text-[#FF621E]'
                          }`}
                        >
                          {shift.status === 'closed' ? 'Ditutup' : 'Tayang'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-[#E5E5E5] text-xs tabular-nums">
                        <span className="text-[#525252]">
                          Slot terisi:{' '}
                          <strong>
                            {shift.spotsTotal - shift.spotsRemaining}/{shift.spotsTotal}
                          </strong>
                        </span>
                        <div className="flex items-center gap-3">
                          {shift.status !== 'closed' && !shift.hasApplicants && (
                            <button
                              type="button"
                              onClick={() => openEditShiftModal(shift)}
                              className="text-xs font-bold text-[#FF621E]"
                            >
                              Edit Deskripsi/Syarat
                            </button>
                          )}
                          {shift.status !== 'closed' && (
                            <button
                              type="button"
                              onClick={() => handleCloseShiftRefund(shift)}
                              className="text-xs font-bold text-[#111111] underline"
                            >
                              {shift.spotsRemaining > 0
                                ? 'Tutup & Refund Sisa'
                                : 'Tutup kerja'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {companyFilter === 'booked' && (
              <div className="space-y-2.5">
                {bookedJobs.length === 0 ? (
                  <p className="text-xs text-[#737373] bg-white border border-[#E5E5E5] rounded-2xl p-5 text-center">
                    Belum ada pekerjaan yang sedang berjalan.
                  </p>
                ) : (
                  bookedJobs.map((bk) => (
                    <div
                      key={bk.id}
                      className="bg-white border border-[#E5E5E5] rounded-2xl p-4 flex justify-between items-center gap-2"
                    >
                      <div>
                        <p className="text-sm font-extrabold">{bk.title}</p>
                        <p className="text-xs text-[#737373]">
                          Pekerja: <strong>{bk.workerName}</strong> • {bk.timeRange}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {bk.workerId && canChatWithPeer(bk.workerId) && (
                          <button
                            type="button"
                            onClick={() =>
                              handleOpenThread(bk.workerId, bk.workerName, 'Pekerja')
                            }
                            className="p-2 rounded-full border border-[#E5E5E5]"
                            aria-label="Chat Pekerja"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#F7F7F7]">
                          Bertugas
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {companyFilter === 'waiting_approval' && (
              <div className="space-y-2.5">
                {waitingJobs.length === 0 ? (
                  <p className="text-xs text-[#737373] bg-white border border-[#E5E5E5] rounded-2xl p-5 text-center">
                    Tidak ada pengajuan menunggu persetujuan.
                  </p>
                ) : (
                  waitingJobs.map((bk) => (
                    <div
                      key={bk.id}
                      className="bg-white border border-[#E5E5E5] rounded-2xl p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-extrabold">{bk.title}</p>
                          <p className="text-xs text-[#737373] tabular-nums">
                            {bk.workerName} • {formatRp(bk.grossPay)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCompanyApprovePayment(bk)}
                          className="px-3.5 py-2 rounded-full bg-[#FF621E] text-white text-xs font-bold flex items-center gap-1 shrink-0"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Setujui
                        </button>
                      </div>
                      {bk.proofDriveUrl && (
                        <a
                          href={bk.proofDriveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#111111] bg-[#F7F7F7] border border-[#E5E5E5] px-3 py-1.5 rounded-xl hover:border-[#FF621E]"
                        >
                          <FileText className="w-3.5 h-3.5 text-[#FF621E]" /> Lihat Bukti Kerja (Google Drive)
                        </a>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {companyFilter === 'approved' && (
              <div className="space-y-2.5">
                {approvedJobs.length === 0 ? (
                  <p className="text-xs text-[#737373] bg-white border border-[#E5E5E5] rounded-2xl p-5 text-center">
                    Belum ada riwayat kerja selesai.
                  </p>
                ) : (
                  approvedJobs.map((bk) => (
                    <div
                      key={bk.id}
                      className="bg-white border border-[#E5E5E5] rounded-2xl p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-extrabold">{bk.title}</p>
                          <p className="text-xs text-[#737373]">
                            {bk.workerName} • Pembayaran Disetujui
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setReviewModal({
                              target: 'worker',
                              targetId: bk.workerId,
                              bookingId: bk.id,
                              fromName: displayName,
                            })
                          }
                          className="px-3 py-1.5 rounded-full border border-[#E5E5E5] text-xs font-bold"
                        >
                          Ulas
                        </button>
                      </div>
                      {bk.proofDriveUrl && (
                        <a
                          href={bk.proofDriveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FF621E] underline"
                        >
                          <FileText className="w-3 h-3" /> Bukti Google Drive
                        </a>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* ==================== COMPANY: POST SHIFT ==================== */}
        {role === 'company' && activeTab === 'post' && (
          <form
            onSubmit={handleCreateShift}
            className="bg-white border border-[#E5E5E5] rounded-3xl p-5 space-y-3"
          >
            <h2 className="text-lg font-extrabold">Pasang Lowongan Kerja</h2>
            <p className="text-[11px] text-[#737373] tabular-nums">
              Saldo Aktif tersedia: <strong>{formatRp(balanceActive)}</strong>
            </p>
            <input
              required
              placeholder="Nama posisi (mis. Barista Sore)"
              value={shiftForm.title}
              onChange={(e) => setShiftForm({ ...shiftForm, title: e.target.value })}
              className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={shiftForm.category}
                onChange={(e) => setShiftForm({ ...shiftForm, category: e.target.value })}
                className="h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm bg-white"
              >
                {categoriesList
                  .filter((c) => c !== 'Semua')
                  .map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
              </select>
              <input
                type="date"
                required
                value={shiftForm.date}
                onChange={(e) => setShiftForm({ ...shiftForm, date: e.target.value })}
                className="h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="time"
                required
                value={shiftForm.startTime}
                onChange={(e) =>
                  setShiftForm({ ...shiftForm, startTime: e.target.value })
                }
                className="h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm"
              />
              <input
                type="time"
                required
                value={shiftForm.endTime}
                onChange={(e) => setShiftForm({ ...shiftForm, endTime: e.target.value })}
                className="h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                required
                min="50000"
                step="5000"
                placeholder="Bayaran / orang"
                value={shiftForm.grossPay}
                onChange={(e) =>
                  setShiftForm({ ...shiftForm, grossPay: e.target.value })
                }
                className="h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm tabular-nums"
              />
              <input
                type="number"
                required
                min="1"
                placeholder="Jumlah slot"
                value={shiftForm.spots}
                onChange={(e) => setShiftForm({ ...shiftForm, spots: e.target.value })}
                className="h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm tabular-nums"
              />
            </div>
            <p className="text-[11px] text-[#525252] bg-[#F7F7F7] rounded-xl px-3 py-2 tabular-nums">
              Total dana masuk Saldo Proses:{' '}
              <strong>
                {formatRp((Number(shiftForm.grossPay) || 0) * (Number(shiftForm.spots) || 0))}
              </strong>
            </p>
            <textarea
              rows={3}
              placeholder="Deskripsi pekerjaan..."
              value={shiftForm.description}
              onChange={(e) =>
                setShiftForm({ ...shiftForm, description: e.target.value })
              }
              className="w-full rounded-xl border border-[#E5E5E5] p-3 text-sm"
            />
            <textarea
              rows={2}
              placeholder="Persyaratan / dresscode..."
              value={shiftForm.requirements}
              onChange={(e) =>
                setShiftForm({ ...shiftForm, requirements: e.target.value })
              }
              className="w-full rounded-xl border border-[#E5E5E5] p-3 text-sm"
            />
            <button
              type="submit"
              className="w-full h-11 rounded-full bg-[#FF621E] text-white text-sm font-extrabold"
            >
              Publikasikan Pekerjaan
            </button>
          </form>
        )}

        {/* ==================== SHARED: CHAT ==================== */}
        {activeTab === 'messages' && !activeThread && (
          <div className="space-y-3">
            <h2 className="text-xl font-extrabold">Pesan</h2>
            {threads.length === 0 ? (
              <div className="bg-white border border-dashed border-[#E5E5E5] rounded-2xl p-8 text-center text-xs text-[#737373]">
                Belum ada percakapan. Chat aktif setelah pengajuan disetujui Mitra.
              </div>
            ) : (
              threads.map((t) => {
                const lastMsg = t.messages[t.messages.length - 1]
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleOpenThread(t.id, t.name, t.roleLabel)}
                    className="w-full text-left bg-white border border-[#E5E5E5] rounded-2xl p-4 flex items-start gap-3 hover:border-[#111111] transition"
                  >
                    <div className="w-10 h-10 rounded-full bg-[#111111] text-white font-extrabold text-xs flex items-center justify-center shrink-0">
                      {getInitials(t.name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <h3 className="text-sm font-bold truncate">{t.name}</h3>
                          {t.isArchived && (
                            <span className="shrink-0 text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#E5E5E5] text-[#525252]">
                              Diarsipkan
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-[#737373] shrink-0">
                          {lastMsg ? lastMsg.time : ''}
                        </span>
                      </div>
                      <p className="text-xs text-[#525252] mt-0.5 line-clamp-1">
                        {lastMsg ? lastMsg.text : 'Mulai percakapan...'}
                      </p>
                    </div>
                    {t.unread > 0 && (
                      <span className="w-5 h-5 rounded-full bg-[#FF621E] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                        {t.unread}
                      </span>
                    )}
                  </button>
                )
              })
            )}
          </div>
        )}

        {activeTab === 'messages' && activeThread && (
          <div className="bg-white border border-[#E5E5E5] rounded-3xl overflow-hidden flex flex-col h-[68vh]">
            <div className="px-4 py-3 border-b border-[#E5E5E5] flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setActiveThread(null)}
                  className="p-1.5 rounded-full bg-[#F7F7F7]"
                  aria-label="Kembali"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-extrabold truncate">{activeThread.name}</h3>
                    {activeThreadArchived && (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#E5E5E5] text-[#525252]">
                        Arsip
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-[#737373]">{activeThread.roleLabel}</p>
                </div>
              </div>
              {isReal && (
                <button
                  type="button"
                  onClick={() => session?.user && loadSupabaseData(session.user)}
                  className="p-1.5 rounded-full bg-[#F7F7F7]"
                  aria-label="Muat ulang chat"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                </button>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-[#F7F7F7]">
              {activeThreadMessages.length === 0 ? (
                <p className="text-xs text-[#737373] text-center pt-6">
                  Belum ada pesan. Kirim pesan pertamamu di bawah.
                </p>
              ) : (
                activeThreadMessages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.sender === 'me' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                        m.sender === 'me'
                          ? 'bg-[#111111] text-white'
                          : 'bg-white border border-[#E5E5E5] text-[#111111]'
                      }`}
                    >
                      <p>{m.text}</p>
                      <p
                        className={`text-[9px] mt-1 text-right ${
                          m.sender === 'me' ? 'text-white/60' : 'text-[#737373]'
                        }`}
                      >
                        {m.time}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
            {activeThreadArchived ? (
              <div className="p-3 border-t border-[#E5E5E5] bg-[#F7F7F7] text-center text-[11px] font-bold text-[#737373]">
                Percakapan diarsipkan karena tugas telah selesai &amp; dana sudah masuk saldo pekerja.
              </div>
            ) : (
              <form
                onSubmit={handleSendMessage}
                className="p-3 border-t border-[#E5E5E5] bg-white flex items-center gap-2"
              >
                <input
                  type="text"
                  value={chatDraft}
                  onChange={(e) => setChatDraft(e.target.value)}
                  placeholder="Tulis pesan..."
                  className="flex-1 h-10 rounded-full border border-[#E5E5E5] px-4 text-sm focus:border-[#111111] focus:outline-none"
                />
                <button
                  type="submit"
                  className="w-10 h-10 rounded-full bg-[#FF621E] text-white flex items-center justify-center shrink-0"
                  aria-label="Kirim"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        )}

        {/* ==================== SHARED: PROFILE ==================== */}
        {activeTab === 'profile' && (
          <div className="space-y-4">
            <div className="bg-white border border-[#E5E5E5] rounded-3xl p-5 space-y-4">
              <div className="flex items-start gap-3.5">
                <div className="w-16 h-16 rounded-2xl bg-[#111111] text-white font-extrabold text-xl flex items-center justify-center shrink-0">
                  {getInitials(displayName)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h2 className="text-lg font-extrabold truncate">{displayName}</h2>
                    {isCurrentVerified && <VerifiedBadge />}
                  </div>
                  <p className="text-xs text-[#737373] truncate">
                    {isReal
                      ? role === 'worker'
                        ? `${sbState.profile?.city || currentLocation}${
                            sbState.profile?.gender ? ` • ${sbState.profile.gender}` : ''
                          }`
                        : `${sbState.profile?.business_category || 'Mitra Bisnis'} • ${
                            sbState.profile?.city || currentLocation
                          }`
                      : role === 'worker'
                        ? `${demoData.workerProfile.city} • ${demoData.workerProfile.gender}`
                        : `${demoData.companyProfile.category} • ${demoData.companyProfile.city}`}
                  </p>
                  <div className="flex items-center gap-1 mt-1 text-xs font-bold tabular-nums">
                    <Star className="w-3.5 h-3.5 text-[#FF621E] fill-[#FF621E]" />
                    <span>
                      {isReal
                        ? Number(sbState.profile?.review_count) > 0
                          ? Number(sbState.profile?.rating).toFixed(1)
                          : 'Baru'
                        : role === 'worker'
                          ? demoData.workerProfile.rating
                          : demoData.companyProfile.rating}
                    </span>
                    <span className="text-[#737373] font-medium">
                      (
                      {isReal
                        ? Number(sbState.profile?.review_count) || 0
                        : role === 'worker'
                          ? demoData.workerProfile.reviewCount
                          : demoData.companyProfile.reviewCount}{' '}
                      ulasan)
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={startEditProfile}
                    className="px-2.5 py-1.5 rounded-full border border-[#E5E5E5] text-[11px] font-bold"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="p-2 rounded-full border border-[#E5E5E5] text-[#737373]"
                    aria-label="Keluar"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {currentBio && (
                <p className="text-xs text-[#525252] leading-relaxed">{currentBio}</p>
              )}

              {(currentSocials.instagram ||
                currentSocials.tiktok ||
                currentSocials.linkedin) && (
                <div className="flex flex-wrap gap-1.5 text-[11px] font-bold text-[#111111]">
                  {currentSocials.instagram && (
                    <span className="px-2.5 py-1 rounded-full bg-[#F7F7F7] border border-[#E5E5E5]">
                      IG: {currentSocials.instagram}
                    </span>
                  )}
                  {currentSocials.tiktok && (
                    <span className="px-2.5 py-1 rounded-full bg-[#F7F7F7] border border-[#E5E5E5]">
                      TT: {currentSocials.tiktok}
                    </span>
                  )}
                  {currentSocials.linkedin && (
                    <span className="px-2.5 py-1 rounded-full bg-[#F7F7F7] border border-[#E5E5E5]">
                      IN: {currentSocials.linkedin}
                    </span>
                  )}
                </div>
              )}

              {!isCurrentVerified && (
                <div className="pt-2 border-t border-[#E5E5E5] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#525252]">
                      Badge Verified (Opsional)
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowVerifyForm((v) => !v)}
                      className="text-[11px] font-extrabold text-[#FF621E]"
                    >
                      {showVerifyForm ? 'Tutup Form' : 'Ajukan Verifikasi'}
                    </button>
                  </div>
                  {showVerifyForm && (
                    <form
                      onSubmit={handleSubmitVerification}
                      className="bg-[#F7F7F7] rounded-2xl p-3 space-y-2 text-xs"
                    >
                      {role === 'worker' ? (
                        <>
                          <label className="block font-bold">
                            Upload KTP
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleVerifyFileChange('ktp', e)}
                              className="block w-full text-[11px] mt-1"
                            />
                          </label>
                          <label className="block font-bold">
                            Upload Selfie dengan KTP
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleVerifyFileChange('selfieKtp', e)}
                              className="block w-full text-[11px] mt-1"
                            />
                          </label>
                        </>
                      ) : (
                        <label className="block font-bold">
                          Upload SIUP Usaha
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleVerifyFileChange('siup', e)}
                            className="block w-full text-[11px] mt-1"
                          />
                        </label>
                      )}
                      <p className="text-[10px] text-[#737373]">
                        Dokumen dihapus setelah verifikasi disetujui.
                      </p>
                      <button
                        type="submit"
                        disabled={submitting || proofLoading}
                        className="w-full h-9 rounded-full bg-[#111111] text-white font-bold"
                      >
                        Kirim Verifikasi
                      </button>
                    </form>
                  )}
                </div>
              )}

              {isAdminUser && (
                <button
                  type="button"
                  onClick={goToAdmin}
                  className="w-full py-2.5 rounded-full bg-[#111111] text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
                >
                  <ShieldCheck className="w-4 h-4 text-[#FF621E]" /> Buka Panel Admin LOKA
                </button>
              )}

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#E5E5E5] text-center tabular-nums">
                <div>
                  <div className="text-base font-extrabold">
                    {isReal
                      ? role === 'worker'
                        ? Number(sbState.profile?.completed_shifts) || 0
                        : companyShifts.length
                      : role === 'worker'
                        ? demoData.workerProfile.completedShifts
                        : demoData.companyProfile.totalShiftsPosted}
                  </div>
                  <div className="text-[10px] text-[#737373]">
                    {role === 'worker' ? 'Kerja Selesai' : 'Kerja Dibuka'}
                  </div>
                </div>
                <div>
                  <div className="text-base font-extrabold">
                    {isReal
                      ? role === 'worker'
                        ? `${Number(sbState.profile?.attendance_rate) || 100}%`
                        : myBookings.length
                      : role === 'worker'
                        ? `${demoData.workerProfile.attendanceRate}%`
                        : demoData.companyProfile.totalHired}
                  </div>
                  <div className="text-[10px] text-[#737373]">
                    {role === 'worker' ? 'Kehadiran' : 'Pekerja'}
                  </div>
                </div>
                <div>
                  <div className="text-base font-extrabold text-[#FF621E]">
                    {isReal
                      ? role === 'worker'
                        ? formatCompactRp(sbState.profile?.total_earned)
                        : Number(sbState.profile?.review_count) > 0
                          ? Number(sbState.profile?.rating).toFixed(1)
                          : '-'
                      : role === 'worker'
                        ? 'Rp 3,4jt'
                        : demoData.companyProfile.rating}
                  </div>
                  <div className="text-[10px] text-[#737373]">
                    {role === 'worker' ? 'Total Cuan' : 'Rating'}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-[#111111] text-white rounded-3xl p-5 space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs text-white/60">Saldo Aktif</p>
                  <p className="text-2xl font-extrabold tabular-nums mt-0.5">
                    {formatRp(balanceActive)}
                  </p>
                </div>
              </div>
              <p className="text-xs text-white/70 tabular-nums">
                Saldo Proses:{' '}
                <strong className="text-white">{formatRp(balanceProcess)}</strong>
              </p>
              <div className="pt-1">
                {role === 'worker' ? (
                  <button
                    type="button"
                    onClick={() => openWalletModal('withdraw', 'worker')}
                    className="w-full py-2.5 rounded-full bg-[#FF621E] text-white text-xs font-extrabold flex items-center justify-center gap-1"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" /> Withdraw
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => openWalletModal('deposit', 'company')}
                    className="w-full py-2.5 rounded-full bg-[#FF621E] text-white text-xs font-extrabold flex items-center justify-center gap-1"
                  >
                    <ArrowDownLeft className="w-3.5 h-3.5" /> Deposit
                  </button>
                )}
              </div>
            </div>

            {myWalletRequests.length > 0 && (
              <div className="bg-white border border-[#E5E5E5] rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold">Status Pengajuan Dana</h3>
                  <span className="text-[10px] text-[#737373] tabular-nums">
                    Hal {walletReqPage}/{totalWalletReqPages}
                  </span>
                </div>
                {pagedWalletRequests.map((r) => (
                  <div
                    key={r.id}
                    className="flex justify-between items-center pt-2 border-t border-[#E5E5E5] text-xs tabular-nums gap-2"
                  >
                    <div>
                      <p className="font-bold text-[#111111] capitalize">
                        {r.reqType} • {formatRp(r.grossAmount)}
                      </p>
                      <p className="text-[10px] text-[#737373]">
                        {r.createdAt}
                        {r.adminNote ? ` • ${r.adminNote}` : ''}
                      </p>
                      {r.adminProofData && (
                        <button
                          type="button"
                          onClick={() => setPreviewProof(r.adminProofData)}
                          className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-[#FF621E] underline"
                        >
                          <ImageIcon className="w-3 h-3" /> Bukti Transfer Admin
                        </button>
                      )}
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                        r.status === 'pending'
                          ? 'bg-[#FF621E]/15 text-[#FF621E]'
                          : r.status === 'approved'
                            ? 'bg-[#111111] text-white'
                            : 'bg-[#E5E5E5] text-[#525252]'
                      }`}
                    >
                      {r.status === 'pending'
                        ? 'Menunggu'
                        : r.status === 'approved'
                          ? 'Disetujui'
                          : 'Ditolak'}
                    </span>
                  </div>
                ))}
                {totalWalletReqPages > 1 && (
                  <div className="flex items-center gap-1 pt-2">
                    {Array.from(
                      { length: totalWalletReqPages },
                      (_, idx) => idx + 1
                    ).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setWalletReqPage(p)}
                        className={`w-7 h-7 rounded-full text-[11px] font-bold ${
                          walletReqPage === p
                            ? 'bg-[#111111] text-white'
                            : 'bg-[#F7F7F7] text-[#525252]'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="bg-white border border-[#E5E5E5] rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-[#FF621E]" />
                  {role === 'worker' ? 'Data Akun & Rekening' : 'Informasi Usaha'}
                </h3>
                <button
                  type="button"
                  onClick={startEditProfile}
                  className="text-[11px] font-bold text-[#FF621E]"
                >
                  Edit
                </button>
              </div>
              {role === 'worker' ? (
                <div className="text-xs text-[#525252] space-y-1">
                  <p>
                    <strong>Email:</strong>{' '}
                    {isReal
                      ? sbState.profile?.email || session?.user?.email || '-'
                      : 'demo@loka.id'}
                  </p>
                  <p>
                    <strong>No. WA:</strong>{' '}
                    {isReal
                      ? sbState.profile?.phone_wa || '-'
                      : demoData.workerProfile.phone}
                  </p>
                  <p>
                    <strong>Rekening WD:</strong>{' '}
                    {currentBankInfo.bankAccountNumber
                      ? `${currentBankInfo.bankName} ${currentBankInfo.bankAccountNumber} (${currentBankInfo.bankAccountHolder})`
                      : 'Belum diatur'}
                  </p>
                </div>
              ) : (
                <div className="text-xs text-[#525252] space-y-1">
                  <p>
                    <strong>PIC:</strong>{' '}
                    {isReal
                      ? sbState.profile?.pic_name || '-'
                      : demoData.companyProfile.pic}
                  </p>
                  <p>
                    <strong>WA:</strong>{' '}
                    {isReal
                      ? sbState.profile?.phone_wa || '-'
                      : demoData.companyProfile.phone}
                  </p>
                  <p>
                    <strong>Alamat:</strong>{' '}
                    {isReal
                      ? sbState.profile?.address || '-'
                      : demoData.companyProfile.address}
                  </p>
                  <p className="text-[10px] text-[#737373] pt-1">
                    Informasi usaha hanya dapat diubah oleh Admin.
                  </p>
                </div>
              )}
            </div>

            <div className="bg-white border border-[#E5E5E5] rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold">Riwayat Mutasi</h3>
                <span className="text-[10px] text-[#737373] tabular-nums">
                  Hal {ledgerPage}/{totalLedgerPages}
                </span>
              </div>
              {pagedLedger.length === 0 ? (
                <p className="text-xs text-[#737373]">Belum ada riwayat transaksi.</p>
              ) : (
                pagedLedger.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex justify-between items-center pt-2 border-t border-[#E5E5E5] text-xs tabular-nums gap-2"
                  >
                    <div>
                      <p className="font-bold text-[#111111]">{tx.note}</p>
                      <p className="text-[10px] text-[#737373]">{tx.createdAt}</p>
                    </div>
                    <span
                      className={`font-extrabold shrink-0 ${
                        tx.type === 'withdraw' ||
                        tx.type === 'withdraw_pending' ||
                        tx.type === 'lock'
                          ? 'text-[#111111]'
                          : 'text-[#FF621E]'
                      }`}
                    >
                      {tx.type === 'withdraw' ||
                      tx.type === 'withdraw_pending' ||
                      tx.type === 'lock'
                        ? '-'
                        : '+'}
                      {formatRp(tx.net)}
                    </span>
                  </div>
                ))
              )}
              {totalLedgerPages > 1 && (
                <div className="flex items-center gap-1 pt-2">
                  {Array.from({ length: totalLedgerPages }, (_, idx) => idx + 1).map(
                    (p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setLedgerPage(p)}
                        className={`w-7 h-7 rounded-full text-[11px] font-bold ${
                          ledgerPage === p
                            ? 'bg-[#111111] text-white'
                            : 'bg-[#F7F7F7] text-[#525252]'
                        }`}
                      >
                        {p}
                      </button>
                    )
                  )}
                </div>
              )}
            </div>

            <div className="bg-white border border-[#E5E5E5] rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold flex items-center gap-1.5">
                  <Star className="w-4 h-4 text-[#FF621E] fill-[#FF621E]" /> Ulasan &amp;
                  Rating
                </h3>
                <span className="text-[10px] text-[#737373] tabular-nums">
                  Hal {reviewPage}/{totalReviewPages}
                </span>
              </div>
              {pagedReviews.length === 0 ? (
                <p className="text-xs text-[#737373]">Belum ada ulasan masuk.</p>
              ) : (
                pagedReviews.map((rev) => (
                  <div key={rev.id} className="pt-2 border-t border-[#E5E5E5] text-xs">
                    <div className="flex justify-between font-bold">
                      <span>{rev.fromName}</span>
                      <span className="tabular-nums text-[#FF621E]">
                        {rev.rating}.0 ★
                      </span>
                    </div>
                    <p className="text-[#525252] mt-0.5">{rev.comment}</p>
                  </div>
                ))
              )}
              {totalReviewPages > 1 && (
                <div className="flex items-center gap-1 pt-2">
                  {Array.from({ length: totalReviewPages }, (_, idx) => idx + 1).map(
                    (p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setReviewPage(p)}
                        className={`w-7 h-7 rounded-full text-[11px] font-bold ${
                          reviewPage === p
                            ? 'bg-[#111111] text-white'
                            : 'bg-[#F7F7F7] text-[#525252]'
                        }`}
                      >
                        {p}
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <nav className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-sm bg-[#111111] text-white rounded-full p-1.5 flex items-center justify-between z-40">
        {(role === 'worker'
          ? [
              { id: 'home', label: 'Cari', icon: Search },
              { id: 'schedule', label: 'Jadwal', icon: CalendarCheck2 },
              {
                id: 'messages',
                label: 'Pesan',
                icon: MessageSquare,
                badge: unreadMsgCount,
              },
              { id: 'profile', label: 'Profil', icon: User },
            ]
          : [
              { id: 'home', label: 'Dashboard', icon: Building2 },
              { id: 'post', label: 'Pasang', icon: PlusCircle },
              {
                id: 'messages',
                label: 'Pesan',
                icon: MessageSquare,
                badge: unreadMsgCount,
              },
              { id: 'profile', label: 'Profil', icon: User },
            ]
        ).map((item) => {
          const Icon = item.icon
          const active = activeTab === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id)
                if (item.id !== 'messages') setActiveThread(null)
              }}
              className={`relative flex items-center justify-center gap-1.5 h-11 rounded-full text-xs font-bold transition ${
                active ? 'bg-[#FF621E] text-white px-4 flex-[1.5]' : 'text-white/65 flex-1'
              }`}
            >
              <Icon className="w-4 h-4" />
              {active && <span>{item.label}</span>}
              {!active && item.badge > 0 && (
                <span className="w-2 h-2 rounded-full bg-[#FF621E] absolute top-2.5 right-4" />
              )}
            </button>
          )
        })}
      </nav>

      {/* ==================== MODAL: SELESAIKAN KERJA (WAJIB LINK GOOGLE DRIVE) ==================== */}
      {finishJobModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <form
            onSubmit={handleWorkerFinishShift}
            className="w-full max-w-sm bg-white rounded-3xl p-5 space-y-3 text-xs"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-sm">Bukti Pengerjaan (Wajib)</h3>
              <button
                type="button"
                onClick={() => setFinishJobModal(null)}
                aria-label="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[#525252] leading-relaxed">
              Masukkan tautan <strong>Google Drive</strong> berisi bukti pengerjaan untuk{' '}
              <strong>{finishJobModal.title}</strong> agar Mitra dapat memeriksa dan menyetujui pembayaran.
            </p>
            <div className="space-y-1">
              <label className="font-bold text-[#111111]">Link Google Drive</label>
              <input
                type="url"
                required
                value={finishDriveUrl}
                onChange={(e) => setFinishDriveUrl(e.target.value)}
                placeholder="https://drive.google.com/..."
                className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-xs focus:border-[#111111] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full h-10 rounded-full bg-[#FF621E] text-white font-extrabold text-sm disabled:opacity-60"
            >
              {submitting ? 'Mengirim...' : 'Kirim Bukti & Selesaikan'}
            </button>
          </form>
        </div>
      )}

      {isEditingProfile && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <form
            onSubmit={handleSaveProfile}
            className="w-full max-w-sm bg-white rounded-3xl p-5 space-y-3 max-h-[88vh] overflow-y-auto text-xs"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-sm">Edit Profil &amp; Rekening</h3>
              <button
                type="button"
                onClick={() => setIsEditingProfile(false)}
                aria-label="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1">
              <label className="font-bold">Bio Singkat (maks. 200 karakter)</label>
              <textarea
                rows={2}
                maxLength={200}
                value={profileForm.bio}
                onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                className="w-full rounded-xl border border-[#E5E5E5] p-2.5 text-xs"
              />
            </div>
            <div className="grid grid-cols-1 gap-2">
              <input
                placeholder="Username Instagram (mis. @nama)"
                value={profileForm.instagram}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, instagram: e.target.value })
                }
                className="h-9 rounded-xl border border-[#E5E5E5] px-3 text-xs"
              />
              <input
                placeholder="Username TikTok (opsional)"
                value={profileForm.tiktok}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, tiktok: e.target.value })
                }
                className="h-9 rounded-xl border border-[#E5E5E5] px-3 text-xs"
              />
              <input
                placeholder="Username LinkedIn (opsional)"
                value={profileForm.linkedin}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, linkedin: e.target.value })
                }
                className="h-9 rounded-xl border border-[#E5E5E5] px-3 text-xs"
              />
            </div>

            <div className="pt-2 border-t border-[#E5E5E5] space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-extrabold">Bank / E-Wallet</span>
                {hasPendingWithdraw && (
                  <span className="text-[10px] font-bold text-[#FF621E]">
                    Terkunci (WD Pending)
                  </span>
                )}
              </div>
              <select
                disabled={hasPendingWithdraw}
                value={profileForm.bankName}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, bankName: e.target.value })
                }
                className="w-full h-9 rounded-xl border border-[#E5E5E5] px-3 text-xs bg-white disabled:opacity-60"
              >
                {PAYOUT_BANKS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
              <input
                disabled={hasPendingWithdraw}
                placeholder="Nomor rekening / e-wallet"
                value={profileForm.bankAccountNumber}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, bankAccountNumber: e.target.value })
                }
                className="w-full h-9 rounded-xl border border-[#E5E5E5] px-3 text-xs tabular-nums disabled:opacity-60"
              />
              <input
                disabled={hasPendingWithdraw}
                placeholder="Nama pemilik rekening"
                value={profileForm.bankAccountHolder}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, bankAccountHolder: e.target.value })
                }
                className="w-full h-9 rounded-xl border border-[#E5E5E5] px-3 text-xs disabled:opacity-60"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-10 rounded-full bg-[#FF621E] text-white font-extrabold text-sm"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </form>
        </div>
      )}

      {editingShift && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEditedShift}
            className="w-full max-w-sm bg-white rounded-3xl p-5 space-y-3 text-xs"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-sm">Edit Deskripsi &amp; Persyaratan</h3>
              <button
                type="button"
                onClick={() => setEditingShift(null)}
                aria-label="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1">
              <label className="font-bold">Deskripsi Pekerjaan</label>
              <textarea
                rows={3}
                required
                value={editShiftForm.description}
                onChange={(e) =>
                  setEditShiftForm({ ...editShiftForm, description: e.target.value })
                }
                className="w-full rounded-xl border border-[#E5E5E5] p-2.5 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold">Persyaratan</label>
              <textarea
                rows={2}
                required
                value={editShiftForm.requirements}
                onChange={(e) =>
                  setEditShiftForm({ ...editShiftForm, requirements: e.target.value })
                }
                className="w-full rounded-xl border border-[#E5E5E5] p-2.5 text-xs"
              />
            </div>
            <button
              type="submit"
              className="w-full h-10 rounded-full bg-[#FF621E] text-white font-extrabold text-sm"
            >
              Simpan Perubahan
            </button>
          </form>
        </div>
      )}

      {showLocationModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-3xl p-5 space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-base">Pilih Lokasi Kerja</h3>
              <button
                type="button"
                onClick={() => setShowLocationModal(false)}
                aria-label="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={handleDetectLocation}
              disabled={locLoading}
              className="w-full py-2.5 rounded-full bg-[#111111] text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Crosshair className="w-3.5 h-3.5 text-[#FF621E]" />
              {locLoading ? 'Mendeteksi lokasi...' : 'Gunakan Lokasi Saat Ini (GPS)'}
            </button>
            <div className="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto pt-1">
              {CITIES.map((city) => (
                <button
                  key={city}
                  type="button"
                  onClick={() => handleSelectCity(city)}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold text-left ${
                    currentLocation === city
                      ? 'border-[#FF621E] bg-[#FF621E]/10 text-[#FF621E]'
                      : 'border-[#E5E5E5] text-[#111111]'
                  }`}
                >
                  {city}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {showNotifDrawer && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-3xl p-5 space-y-3 max-h-[75vh] overflow-y-auto">
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-base">Notifikasi</h3>
              <div className="flex items-center gap-2">
                {unreadNotifCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllNotifRead}
                    className="text-[11px] font-bold text-[#FF621E]"
                  >
                    Tandai dibaca
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowNotifDrawer(false)}
                  aria-label="Tutup"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="space-y-2">
              {allNotifications.length === 0 ? (
                <p className="text-xs text-[#737373] py-4 text-center">
                  Belum ada notifikasi.
                </p>
              ) : (
                allNotifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-3 rounded-2xl border text-xs ${
                      n.unread
                        ? 'border-[#FF621E]/40 bg-[#FF621E]/5'
                        : 'border-[#E5E5E5] bg-white'
                    }`}
                  >
                    <div className="flex justify-between items-center gap-2">
                      <span className="font-extrabold text-[#111111]">{n.title}</span>
                      <span className="text-[10px] text-[#737373] shrink-0">
                        {n.time}
                      </span>
                    </div>
                    <p className="text-[#525252] mt-1">{n.body}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {selectedShift && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center p-3">
          <div className="w-full max-w-md bg-white rounded-3xl p-5 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[11px] font-bold text-[#FF621E]">
                  {selectedShift.category} • {selectedShift.spotsRemaining} slot tersisa
                </span>
                <h3 className="text-xl font-extrabold text-[#111111] mt-0.5">
                  {selectedShift.title}
                </h3>
                <p className="text-xs text-[#737373]">
                  {selectedShift.companyName} • {selectedShift.area}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedShift(null)}
                className="p-2 rounded-full bg-[#F7F7F7]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
              <div className="bg-[#F7F7F7] rounded-2xl p-3">
                <p className="text-[#737373]">Jam Kerja</p>
                <p className="font-extrabold mt-0.5">
                  {selectedShift.startTime}–{selectedShift.endTime}
                </p>
              </div>
              <div className="bg-[#F7F7F7] rounded-2xl p-3">
                <p className="text-[#737373]">Bayaran Kotor</p>
                <p className="font-extrabold mt-0.5 text-[#FF621E]">
                  {formatRp(selectedShift.grossPay)}
                </p>
              </div>
            </div>
            <div className="space-y-1.5 text-xs">
              <h4 className="font-extrabold text-[#111111]">Deskripsi Pekerjaan</h4>
              <p className="text-[#525252] leading-relaxed">
                {selectedShift.description}
              </p>
            </div>
            <div className="space-y-1.5 text-xs">
              <h4 className="font-extrabold text-[#111111]">Persyaratan</h4>
              <p className="text-[#525252] leading-relaxed">
                {selectedShift.requirements}
              </p>
            </div>
            {selectedShift.perks.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selectedShift.perks.map((p) => (
                  <span
                    key={p}
                    className="px-2.5 py-1 rounded-full bg-[#F7F7F7] border border-[#E5E5E5] text-[11px] font-bold"
                  >
                    {p}
                  </span>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              {selectedShift.companyId && canChatWithPeer(selectedShift.companyId) && (
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedShift
                    setSelectedShift(null)
                    handleOpenThread(target.companyId, target.companyName, 'Mitra Bisnis')
                  }}
                  className="h-12 px-4 rounded-full border border-[#E5E5E5] text-[#111111] text-sm font-bold flex items-center gap-1.5"
                >
                  <MessageSquare className="w-4 h-4" /> Chat
                </button>
              )}
              <button
                type="button"
                onClick={() => handleBookShift(selectedShift)}
                className="flex-1 h-12 rounded-full bg-[#FF621E] text-white text-sm font-extrabold"
              >
                Ambil Pekerjaan Ini
              </button>
            </div>
          </div>
        </div>
      )}

      {walletModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <form
            onSubmit={handleWalletSubmit}
            className="w-full max-w-sm bg-white rounded-3xl p-5 space-y-3 max-h-[88vh] overflow-y-auto"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-base capitalize">
                {walletModal.type}{' '}
                {walletModal.owner === 'worker' ? 'Pekerja' : 'Mitra'}
              </h3>
              <button type="button" onClick={() => setWalletModal(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold">
                Nominal (Rp) — Min.{' '}
                {walletModal.type === 'deposit' ? 'Rp 500' : 'Rp 10.000'}
              </label>
              <input
                type="number"
                min={walletModal.type === 'deposit' ? '500' : '10000'}
                step="100"
                required
                value={walletAmount}
                onChange={(e) => setWalletAmount(e.target.value)}
                className="w-full h-11 rounded-xl border border-[#E5E5E5] px-3.5 text-sm tabular-nums"
              />
            </div>

            {(() => {
              const amt = Number(walletAmount) || 0
              if (walletModal.type === 'deposit' && walletModal.owner === 'company') {
                const fee = Math.round(amt * 0.015)
                return (
                  <div className="bg-[#F7F7F7] rounded-xl p-3 text-xs space-y-1 tabular-nums">
                    <div className="flex justify-between">
                      <span>Saldo masuk</span>
                      <strong>{formatRp(amt)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Biaya layanan (+1,5%)</span>
                      <strong>+{formatRp(fee)}</strong>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-[#E5E5E5]">
                      <span>Total transfer</span>
                      <strong className="text-[#FF621E]">{formatRp(amt + fee)}</strong>
                    </div>
                  </div>
                )
              }
              if (walletModal.type === 'withdraw') {
                const isCompanyWd = walletModal.owner === 'company'
                const rate = isCompanyWd ? 0.015 : 0.03
                const fee = Math.round(amt * rate)
                return (
                  <div className="bg-[#F7F7F7] rounded-xl p-3 text-xs space-y-1 tabular-nums">
                    <div className="flex justify-between">
                      <span>Nominal tarik</span>
                      <strong>{formatRp(amt)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Potongan ({isCompanyWd ? '-1,5%' : '-3%'})</span>
                      <strong>-{formatRp(fee)}</strong>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-[#E5E5E5]">
                      <span>Bersih diterima</span>
                      <strong className="text-[#FF621E]">{formatRp(amt - fee)}</strong>
                    </div>
                  </div>
                )
              }
              return null
            })()}

            {walletModal.type === 'deposit' ? (
              <>
                <div className="border border-[#E5E5E5] rounded-2xl p-3 space-y-1.5 text-xs">
                  <p className="font-extrabold text-[#111111]">
                    Transfer ke Rekening LOKA
                  </p>
                  {platformSettings.bankAccountNumber ? (
                    <>
                      <div className="flex justify-between items-center gap-2">
                        <div>
                          <p className="font-bold text-[#111111]">
                            {platformSettings.bankName} •{' '}
                            <span className="tabular-nums">
                              {platformSettings.bankAccountNumber}
                            </span>
                          </p>
                          <p className="text-[#525252]">
                            a.n. {platformSettings.bankAccountHolder}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            copyText(platformSettings.bankAccountNumber, 'No. Rekening')
                          }
                          className="text-[11px] font-bold text-[#FF621E] flex items-center gap-1 shrink-0"
                        >
                          <Copy className="w-3.5 h-3.5" /> Salin
                        </button>
                      </div>
                      <p className="text-[11px] text-[#737373] leading-relaxed">
                        {platformSettings.depositInstruction}
                      </p>
                    </>
                  ) : (
                    <p className="text-[#737373]">
                      Rekening belum diatur admin. Minta admin mengisi rekening di panel
                      `#/admin-loka`.
                    </p>
                  )}
                </div>

                <input
                  placeholder="Nama pengirim di rekening (opsional)"
                  value={walletAccHolder}
                  onChange={(e) => setWalletAccHolder(e.target.value)}
                  className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-xs"
                />

                <div className="space-y-1.5">
                  <label className="text-xs font-bold block">
                    Bukti Transfer {isReal ? '(Wajib)' : '(Opsional di Demo)'}
                  </label>
                  <label className="cursor-pointer w-full py-2.5 rounded-xl border border-dashed border-[#E5E5E5] bg-[#F7F7F7] flex items-center justify-center gap-2 text-xs font-bold text-[#111111]">
                    <Upload className="w-4 h-4 text-[#FF621E]" />
                    {proofLoading
                      ? 'Mengompres gambar...'
                      : walletProof
                        ? 'Ganti Foto Bukti'
                        : 'Pilih Foto / Screenshot Bukti'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleProofFile}
                      className="hidden"
                    />
                  </label>
                  {walletProof && (
                    <img
                      src={walletProof}
                      alt="Pratinjau bukti"
                      className="w-full h-32 object-cover rounded-xl border border-[#E5E5E5]"
                    />
                  )}
                </div>
              </>
            ) : (
              <div className="space-y-2">
                <select
                  value={walletBank}
                  onChange={(e) => setWalletBank(e.target.value)}
                  className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-xs bg-white"
                >
                  {PAYOUT_BANKS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
                <input
                  required
                  placeholder="Nomor rekening / e-wallet"
                  value={walletAccNumber}
                  onChange={(e) => setWalletAccNumber(e.target.value)}
                  className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-xs tabular-nums"
                />
                <input
                  required
                  placeholder="Nama pemilik rekening"
                  value={walletAccHolder}
                  onChange={(e) => setWalletAccHolder(e.target.value)}
                  className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-xs"
                />
              </div>
            )}

            <input
              placeholder="Catatan tambahan (opsional)"
              value={walletNote}
              onChange={(e) => setWalletNote(e.target.value)}
              className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-xs"
            />

            <button
              type="submit"
              disabled={submitting || proofLoading}
              className="w-full h-11 rounded-full bg-[#FF621E] text-white text-sm font-extrabold disabled:opacity-60"
            >
              {submitting ? 'Mengirim...' : 'Kirim Pengajuan'}
            </button>
          </form>
        </div>
      )}

      {reviewModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <form
            onSubmit={handleReviewSubmit}
            className="w-full max-w-sm bg-white rounded-3xl p-5 space-y-3"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-base">Beri Rating &amp; Ulasan</h3>
              <button type="button" onClick={() => setReviewModal(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex gap-2 justify-center py-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setReviewRating(n)}
                  className="p-1"
                >
                  <Star
                    className={`w-7 h-7 ${
                      n <= reviewRating
                        ? 'text-[#FF621E] fill-[#FF621E]'
                        : 'text-[#E5E5E5]'
                    }`}
                  />
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              required
              placeholder="Ceritakan pengalaman kerja samamu..."
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              className="w-full rounded-xl border border-[#E5E5E5] p-3 text-sm"
            />
            <button
              type="submit"
              className="w-full h-11 rounded-full bg-[#111111] text-white text-sm font-bold"
            >
              Kirim Ulasan
            </button>
          </form>
        </div>
      )}

      {previewProof && (
        <div
          onClick={() => setPreviewProof(null)}
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full space-y-2">
            <img
              src={previewProof}
              alt="Bukti transfer penuh"
              className="w-full rounded-2xl border border-white/20"
            />
            <button
              type="button"
              onClick={() => setPreviewProof(null)}
              className="w-full py-2.5 rounded-full bg-white text-[#111111] text-xs font-bold"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  )
}