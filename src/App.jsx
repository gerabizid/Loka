import React, { useEffect, useMemo, useState } from 'react'
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  CalendarCheck2,
  CheckCircle2,
  ChevronDown,
  Clock,
  Crosshair,
  Eye,
  EyeOff,
  FileText,
  LogOut,
  MapPin,
  MessageSquare,
  PlusCircle,
  Search,
  Send,
  SlidersHorizontal,
  Star,
  User,
  Wallet,
  X,
} from 'lucide-react'
import { isSupabaseConfigured, supabase } from './lib/supabase'

const STORAGE_KEY = 'loka_master_v4'
const CATEGORIES = ['Semua', 'Restoran', 'Café', 'Clothing', 'Event', 'Retail']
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
  { key: '2026-12-18', label: 'Jum', num: '18', count: 24 },
  { key: '2026-12-19', label: 'Sab', num: '19', count: 15 },
  { key: '2026-12-20', label: 'Min', num: '20', count: 9 },
  { key: '2026-12-21', label: 'Sen', num: '21', count: 21 },
  { key: '2026-12-22', label: 'Sel', num: '22', count: 7 },
  { key: '2026-12-23', label: 'Rab', num: '23', count: 12 },
]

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

const formatRp = (n) => 'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID')

const getNowTime = () => {
  const now = new Date()
  const hh = String(now.getHours()).padStart(2, '0')
  const mm = String(now.getMinutes()).padStart(2, '0')
  return `${hh}:${mm}`
}

const INITIAL_DATA = {
  location: 'Jakarta Selatan',
  workerProfile: {
    name: 'Dimas Pratama',
    city: 'Jakarta Selatan',
    phone: '0812-8890-1122',
    gender: 'Laki-laki',
    birthDate: '2001-05-14',
    bio: 'Pekerja shift berpengalaman di F&B, kasir, dan event. Disiplin waktu dan cepat beradaptasi dengan tim baru.',
    skills: ['Barista', 'Kasir POS', 'Server Resto', 'Display Toko'],
    completedShifts: 18,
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
    bio: 'Kedai kopi & eatery dengan jam ramai sore hingga malam. Suasana kerja suportif dan pembayaran shift cepat disetujui.',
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
      description:
        'Membantu penyajian meja tamu, membersihkan area makan, dan koordinasi pesanan dengan tim dapur pada jam makan malam.',
      requirements:
        'Kemeja hitam polos, celana bahan gelap, sepatu tertutup, datang 15 menit lebih awal untuk briefing.',
      perks: ['Makan malam kru 1x', 'Air mineral bebas', 'Parkir gratis'],
    },
    {
      id: 'sh-2',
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
      description:
        'Mengoperasikan mesin espresso dasar, menerima pesanan di kasir POS, dan menjaga kebersihan bar area depan.',
      requirements:
        'Pengalaman minimal 3 bulan di F&B / kasir, ramah, dan terbiasa memakai sistem POS.',
      perks: ['Minuman kopi 1 cup', 'Ruang istirahat AC'],
    },
    {
      id: 'sh-3',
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
      title: 'Barista & Kasir Sore',
      companyName: 'Kopi Senja Kemang',
      workerName: 'Bima Saputra',
      timeRange: '16:00–21:00',
      grossPay: 275000,
      status: 'booked',
    },
  ],
  notifications: [
    {
      id: 'nt-1',
      title: 'Shift baru di dekatmu',
      body: 'Prasmanan & Waiter Malam (Rp 60rb/jam) baru saja dibuka di SCBD.',
      time: '10 mnt lalu',
      unread: true,
    },
    {
      id: 'nt-2',
      title: 'Pembayaran Disetujui',
      body: 'Saldo Aktif bertambah Rp 250.000 dari shift Barista Pagi.',
      time: '2 jam lalu',
      unread: true,
    },
    {
      id: 'nt-3',
      title: 'Pengingat Briefing',
      body: 'Pastikan hadir 15 menit lebih awal sebelum jam shift dimulai.',
      time: 'Kemarin',
      unread: false,
    },
  ],
  threads: [
    {
      id: 'th-1',
      name: 'Dapur Nusantara SCBD',
      roleLabel: 'Mitra Restoran',
      unread: 1,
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
    {
      id: 'th-2',
      name: 'Kopi Senja Kemang',
      roleLabel: 'Mitra Café',
      unread: 0,
      messages: [
        {
          id: 'm-3',
          sender: 'other',
          text: 'Terima kasih untuk shift kemarin, rating bintang 5 sudah kami kirim!',
          time: 'Kemarin',
        },
      ],
    },
  ],
  ledger: [
    {
      id: 'tx-1',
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
      owner: 'company',
      type: 'deposit',
      gross: 1800000,
      fee: 27000,
      net: 1827000,
      note: 'Deposit mitra (+1,5% biaya layanan)',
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
      comment: 'Arahan jelas dari awal, tim ramah, pembayaran cepat disetujui begitu shift selesai.',
      date: '14 Des 2026',
    },
  ],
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
  const [data, setData] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      return saved ? JSON.parse(saved) : INITIAL_DATA
    } catch {
      return INITIAL_DATA
    }
  })

  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [authView, setAuthView] = useState('login')
  const [role, setRole] = useState('worker')
  const [activeTab, setActiveTab] = useState('home')
  const [toast, setToast] = useState('')

  // Search & Filters
  const [search, setSearch] = useState('')
  const [selectedDay, setSelectedDay] = useState('2026-12-18')
  const [selectedCategory, setSelectedCategory] = useState('Semua')
  const [sortBy, setSortBy] = useState('highest') // highest | latest
  const [companyFilter, setCompanyFilter] = useState('all') // all | booked | waiting_approval | approved

  // Interactive Modals / Drawers
  const [selectedShift, setSelectedShift] = useState(null)
  const [showLocationModal, setShowLocationModal] = useState(false)
  const [locLoading, setLocLoading] = useState(false)
  const [showNotifDrawer, setShowNotifDrawer] = useState(false)
  const [walletModal, setWalletModal] = useState(null)
  const [walletAmount, setWalletAmount] = useState('100000')
  const [reviewModal, setReviewModal] = useState(null)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewComment, setReviewComment] = useState('')

  // Chat state
  const [activeThreadId, setActiveThreadId] = useState(null)
  const [chatDraft, setChatDraft] = useState('')

  // Auth form states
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

  // Company Post Shift state
  const [shiftForm, setShiftForm] = useState({
    title: '',
    category: 'Café',
    date: '2026-12-18',
    startTime: '16:00',
    endTime: '21:00',
    grossPay: '250000',
    spots: '2',
    description: '',
    requirements: '',
  })

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  }, [data])

  const notify = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 2600)
  }

  const unreadNotifCount = useMemo(
    () => data.notifications.filter((n) => n.unread).length,
    [data.notifications]
  )

  const unreadMsgCount = useMemo(
    () => data.threads.reduce((acc, t) => acc + (t.unread || 0), 0),
    [data.threads]
  )

  const filteredShifts = useMemo(() => {
    const list = data.shifts.filter((s) => {
      if (s.status === 'closed') return false
      const matchCat = selectedCategory === 'Semua' || s.category === selectedCategory
      const q = search.trim().toLowerCase()
      const matchQ =
        !q ||
        s.title.toLowerCase().includes(q) ||
        s.companyName.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
      return matchCat && matchQ
    })
    return sortBy === 'highest'
      ? [...list].sort((a, b) => b.grossPay - a.grossPay)
      : list
  }, [data.shifts, selectedCategory, search, sortBy])

  const categoryCounts = useMemo(() => {
    const map = { Semua: data.shifts.filter((s) => s.status !== 'closed').length }
    data.shifts.forEach((s) => {
      if (s.status !== 'closed') {
        map[s.category] = (map[s.category] || 0) + 1
      }
    })
    return map
  }, [data.shifts])

  const activeThread = useMemo(
    () => data.threads.find((t) => t.id === activeThreadId) || null,
    [data.threads, activeThreadId]
  )

  // ========== HANDLERS ==========
  const handleLogin = async (e) => {
    e.preventDefault()
    if (isSupabaseConfigured) {
      const { error } = await supabase.auth.signInWithPassword({
        email: loginEmail,
        password: loginPassword,
      })
      if (error) return notify(error.message)
    }
    setIsLoggedIn(true)
    setActiveTab('home')
    notify('Berhasil masuk ke LOKA.')
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    if (regForm.password !== regForm.confirmPassword) {
      return notify('Konfirmasi password tidak cocok.')
    }
    if (role === 'company' && regForm.category === 'Lainnya' && !regForm.customCategory.trim()) {
      return notify('Tulis kategori usaha kamu terlebih dahulu.')
    }
    const finalCat =
      regForm.category === 'Lainnya' ? regForm.customCategory.trim() : regForm.category

    if (isSupabaseConfigured) {
      const { data: authData, error } = await supabase.auth.signUp({
        email: regForm.email,
        password: regForm.password,
      })
      if (error) return notify(error.message)
      if (authData?.user) {
        await supabase.from('profiles').insert({
          id: authData.user.id,
          role,
          full_name: role === 'worker' ? regForm.fullName : regForm.picName,
          email: regForm.email,
          phone_wa: regForm.phone,
          gender: role === 'worker' ? regForm.gender : null,
          birth_date: role === 'worker' ? regForm.birthDate : null,
          company_name: role === 'company' ? regForm.companyName : null,
          business_category: role === 'company' ? finalCat : null,
          address: role === 'company' ? regForm.address : null,
          city: role === 'company' ? regForm.city : null,
          pic_name: role === 'company' ? regForm.picName : null,
          referral_code: regForm.referralCode || null,
        })
      }
    }
    setIsLoggedIn(true)
    setActiveTab('home')
    notify('Pendaftaran berhasil!')
  }

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      return notify('Browser tidak mendukung deteksi lokasi GPS.')
    }
    setLocLoading(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords
        const label = `Sekitar GPS (${latitude.toFixed(2)}, ${longitude.toFixed(2)})`
        setData((prev) => ({ ...prev, location: label }))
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

  const handleMarkAllNotifRead = () => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, unread: false })),
    }))
    notify('Semua notifikasi ditandai sudah dibaca.')
  }

  const handleOpenThread = (threadId) => {
    setActiveThreadId(threadId)
    setData((prev) => ({
      ...prev,
      threads: prev.threads.map((t) =>
        t.id === threadId ? { ...t, unread: 0 } : t
      ),
    }))
  }

  const handleSendMessage = (e) => {
    e.preventDefault()
    const text = chatDraft.trim()
    if (!text || !activeThreadId) return
    const newMsg = {
      id: 'm-' + Date.now(),
      sender: 'me',
      text,
      time: getNowTime(),
    }
    setData((prev) => ({
      ...prev,
      threads: prev.threads.map((t) =>
        t.id === activeThreadId
          ? { ...t, messages: [...t.messages, newMsg] }
          : t
      ),
    }))
    setChatDraft('')
  }

  const handleBookShift = (shift) => {
    if (data.bookings.some((b) => b.shiftId === shift.id && b.workerName === data.workerProfile.name)) {
      return notify('Shift ini sudah kamu ambil.')
    }
    if (shift.spotsRemaining <= 0) return notify('Slot shift sudah penuh.')

    setData((prev) => ({
      ...prev,
      workerBalanceProcess: prev.workerBalanceProcess + shift.grossPay,
      shifts: prev.shifts.map((s) =>
        s.id === shift.id ? { ...s, spotsRemaining: s.spotsRemaining - 1 } : s
      ),
      bookings: [
        {
          id: 'bk-' + Date.now(),
          shiftId: shift.id,
          title: shift.title,
          companyName: shift.companyName,
          workerName: prev.workerProfile.name,
          timeRange: `${shift.startTime}–${shift.endTime}`,
          grossPay: shift.grossPay,
          status: 'booked',
        },
        ...prev.bookings,
      ],
      notifications: [
        {
          id: 'nt-' + Date.now(),
          title: 'Shift berhasil diambil',
          body: `${shift.title} di ${shift.companyName} masuk ke tab Jadwal.`,
          time: 'Baru saja',
          unread: true,
        },
        ...prev.notifications,
      ],
    }))
    setSelectedShift(null)
    notify('Shift diambil & masuk ke tab Jadwal.')
  }

  const handleWorkerFinishShift = (bookingId) => {
    setData((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === bookingId ? { ...b, status: 'waiting_approval' } : b
      ),
      notifications: [
        {
          id: 'nt-' + Date.now(),
          title: 'Shift selesai diajukan',
          body: 'Status berubah menjadi Menunggu Persetujuan Mitra.',
          time: 'Baru saja',
          unread: true,
        },
        ...prev.notifications,
      ],
    }))
    notify('Shift selesai. Menunggu Persetujuan Mitra.')
  }

  const handleCompanyApprovePayment = (booking) => {
    setData((prev) => ({
      ...prev,
      workerBalanceProcess: Math.max(0, prev.workerBalanceProcess - booking.grossPay),
      workerBalanceActive: prev.workerBalanceActive + booking.grossPay,
      companyBalanceProcess: Math.max(0, prev.companyBalanceProcess - booking.grossPay),
      workerProfile: {
        ...prev.workerProfile,
        completedShifts: prev.workerProfile.completedShifts + 1,
        totalEarned: prev.workerProfile.totalEarned + booking.grossPay,
      },
      bookings: prev.bookings.map((b) =>
        b.id === booking.id ? { ...b, status: 'approved' } : b
      ),
      ledger: [
        {
          id: 'tx-' + Date.now(),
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
      notifications: [
        {
          id: 'nt-' + Date.now(),
          title: 'Pembayaran Disetujui',
          body: `${formatRp(booking.grossPay)} dari ${booking.title} sudah masuk Saldo Aktif.`,
          time: 'Baru saja',
          unread: true,
        },
        ...prev.notifications,
      ],
    }))
    notify('Pembayaran disetujui & cair ke Saldo Aktif pekerja.')
  }

  const handleToggleShiftStatus = (shiftId) => {
    setData((prev) => ({
      ...prev,
      shifts: prev.shifts.map((s) =>
        s.id === shiftId
          ? { ...s, status: s.status === 'closed' ? 'open' : 'closed' }
          : s
      ),
    }))
    notify('Status lowongan diperbarui.')
  }

  const handleCreateShift = (e) => {
    e.preventDefault()
    const gross = Math.max(50000, Number(shiftForm.grossPay) || 0)
    const spots = Math.max(1, Number(shiftForm.spots) || 1)
    const totalLock = gross * spots
    if (data.companyBalanceActive < totalLock) {
      return notify('Saldo Aktif perusahaan kurang. Silakan Deposit dahulu.')
    }
    const newShift = {
      id: 'sh-' + Date.now(),
      title: shiftForm.title,
      companyName: data.companyProfile.name,
      category: shiftForm.category,
      city: data.location,
      area: `${data.location} • Baru`,
      date: shiftForm.date,
      startsIn: 'Baru tayang',
      startTime: shiftForm.startTime,
      endTime: shiftForm.endTime,
      hourlyPay: Math.round(gross / 5),
      grossPay: gross,
      spotsTotal: spots,
      spotsRemaining: spots,
      status: 'open',
      description:
        shiftForm.description || 'Membantu operasional shift sesuai arahan PIC di lokasi.',
      requirements:
        shiftForm.requirements || 'Berpakaian rapi dan datang 15 menit sebelum mulai.',
      perks: ['Air mineral', 'Pembayaran jelas'],
    }
    setData((prev) => ({
      ...prev,
      companyBalanceActive: prev.companyBalanceActive - totalLock,
      companyBalanceProcess: prev.companyBalanceProcess + totalLock,
      shifts: [newShift, ...prev.shifts],
      companyProfile: {
        ...prev.companyProfile,
        totalShiftsPosted: prev.companyProfile.totalShiftsPosted + 1,
      },
      ledger: [
        {
          id: 'tx-' + Date.now(),
          owner: 'company',
          type: 'lock',
          gross: totalLock,
          fee: 0,
          net: totalLock,
          note: `Saldo proses shift: ${newShift.title} (${spots} slot)`,
          createdAt: 'Hari ini',
        },
        ...prev.ledger,
      ],
    }))
    setShiftForm({ ...shiftForm, title: '', description: '', requirements: '' })
    setActiveTab('home')
    notify('Shift berhasil tayang & dana masuk ke Saldo Proses.')
  }

  const handleWalletSubmit = (e) => {
    e.preventDefault()
    const amt = Math.max(10000, Number(walletAmount) || 0)
    const { type, owner } = walletModal

    if (owner === 'worker') {
      if (type === 'deposit') {
        setData((prev) => ({
          ...prev,
          workerBalanceActive: prev.workerBalanceActive + amt,
          ledger: [
            {
              id: 'tx-' + Date.now(),
              owner: 'worker',
              type: 'deposit',
              gross: amt,
              fee: 0,
              net: amt,
              note: 'Deposit saldo pekerja',
              createdAt: 'Hari ini',
            },
            ...prev.ledger,
          ],
        }))
        notify(`Deposit ${formatRp(amt)} berhasil.`)
      } else {
        if (amt > data.workerBalanceActive) return notify('Saldo Aktif tidak cukup.')
        const fee = Math.round(amt * 0.03)
        const net = amt - fee
        setData((prev) => ({
          ...prev,
          workerBalanceActive: prev.workerBalanceActive - amt,
          ledger: [
            {
              id: 'tx-' + Date.now(),
              owner: 'worker',
              type: 'withdraw',
              gross: amt,
              fee,
              net,
              note: 'Withdraw pekerja (potongan -3%)',
              createdAt: 'Hari ini',
            },
            ...prev.ledger,
          ],
        }))
        notify(`Withdraw diproses. Bersih diterima ${formatRp(net)}.`)
      }
    } else {
      if (type === 'deposit') {
        const fee = Math.round(amt * 0.015)
        const total = amt + fee
        setData((prev) => ({
          ...prev,
          companyBalanceActive: prev.companyBalanceActive + amt,
          ledger: [
            {
              id: 'tx-' + Date.now(),
              owner: 'company',
              type: 'deposit',
              gross: amt,
              fee,
              net: total,
              note: 'Deposit mitra (+1,5% biaya layanan)',
              createdAt: 'Hari ini',
            },
            ...prev.ledger,
          ],
        }))
        notify(`Deposit masuk ${formatRp(amt)} (total bayar ${formatRp(total)}).`)
      } else {
        if (amt > data.companyBalanceActive) return notify('Saldo Aktif tidak cukup.')
        const fee = Math.round(amt * 0.015)
        const net = amt - fee
        setData((prev) => ({
          ...prev,
          companyBalanceActive: prev.companyBalanceActive - amt,
          ledger: [
            {
              id: 'tx-' + Date.now(),
              owner: 'company',
              type: 'withdraw',
              gross: amt,
              fee,
              net,
              note: 'Withdraw mitra (potongan -1,5%)',
              createdAt: 'Hari ini',
            },
            ...prev.ledger,
          ],
        }))
        notify(`Withdraw diproses. Bersih diterima ${formatRp(net)}.`)
      }
    }
    setWalletModal(null)
  }

  const handleReviewSubmit = (e) => {
    e.preventDefault()
    if (!reviewModal) return
    setData((prev) => ({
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

  // ==================== AUTH SCREEN ====================
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-[#F7F7F7] flex flex-col items-center justify-center p-4">
        {toast && (
          <div className="fixed top-4 z-50 bg-[#111111] text-white text-xs font-bold px-4 py-2.5 rounded-full">
            {toast}
          </div>
        )}
        <div className="w-full max-w-md bg-white border border-[#E5E5E5] rounded-3xl p-6">
          <div className="flex items-center gap-3 mb-5">
            <LokaMark squircle={true} size={44} />
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-[#111111] leading-none">
                LOKA
              </h1>
              <p className="text-xs font-semibold text-[#737373] mt-0.5">Lowongan Kerja</p>
            </div>
          </div>

          <div className="grid grid-cols-2 bg-[#F7F7F7] p-1 rounded-full border border-[#E5E5E5] mb-5">
            <button
              type="button"
              onClick={() => setAuthView('login')}
              className={`py-2 text-xs font-bold rounded-full transition ${
                authView === 'login' ? 'bg-[#111111] text-white' : 'text-[#525252]'
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => setAuthView('register')}
              className={`py-2 text-xs font-bold rounded-full transition ${
                authView === 'register' ? 'bg-[#111111] text-white' : 'text-[#525252]'
              }`}
            >
              Daftar
            </button>
          </div>

          {authView === 'login' && (
            <form onSubmit={handleLogin} className="space-y-3.5">
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight leading-tight">
                  Cari shift cepat,
                  <br />
                  <span className="text-[#FF621E]">pembayaran jelas.</span>
                </h2>
                <p className="text-xs text-[#737373] mt-1">
                  Masuk sebagai Pencari Kerja atau Mitra Bisnis dalam satu aplikasi.
                </p>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#111111]">
                  Email atau No. WA
                </label>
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

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setAuthView('forgot')}
                  className="text-xs font-bold text-[#FF621E]"
                >
                  Lupa password?
                </button>
              </div>

              <button
                type="submit"
                className="w-full h-11 rounded-full bg-[#FF621E] text-white text-sm font-extrabold"
              >
                Masuk
              </button>

              <div className="pt-3 border-t border-[#E5E5E5] space-y-2">
                <p className="text-[11px] font-semibold text-center text-[#737373]">
                  Akses cepat demo
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRole('worker')
                      setIsLoggedIn(true)
                      setActiveTab('home')
                    }}
                    className="py-2.5 rounded-full border border-[#E5E5E5] text-xs font-bold hover:bg-[#F7F7F7]"
                  >
                    Demo Pekerja
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRole('company')
                      setIsLoggedIn(true)
                      setActiveTab('home')
                    }}
                    className="py-2.5 rounded-full border border-[#E5E5E5] text-xs font-bold hover:bg-[#F7F7F7]"
                  >
                    Demo Mitra
                  </button>
                </div>
              </div>
            </form>
          )}

          {authView === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3">
              <div className="grid grid-cols-2 gap-2 mb-1">
                <button
                  type="button"
                  onClick={() => setRole('worker')}
                  className={`py-2.5 rounded-full border text-xs font-bold flex items-center justify-center gap-1.5 ${
                    role === 'worker'
                      ? 'border-[#111111] bg-[#111111] text-white'
                      : 'border-[#E5E5E5] text-[#525252]'
                  }`}
                >
                  <User className="w-3.5 h-3.5" /> Pencari Kerja
                </button>
                <button
                  type="button"
                  onClick={() => setRole('company')}
                  className={`py-2.5 rounded-full border text-xs font-bold flex items-center justify-center gap-1.5 ${
                    role === 'company'
                      ? 'border-[#111111] bg-[#111111] text-white'
                      : 'border-[#E5E5E5] text-[#525252]'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" /> Mitra Bisnis
                </button>
              </div>

              {role === 'worker' ? (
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
                      onChange={(e) => setRegForm({ ...regForm, birthDate: e.target.value })}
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
                    onChange={(e) => setRegForm({ ...regForm, companyName: e.target.value })}
                    className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm"
                  />
                  <select
                    value={regForm.category}
                    onChange={(e) => setRegForm({ ...regForm, category: e.target.value })}
                    className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm bg-white"
                  >
                    {['Café', 'Restoran', 'Clothing', 'Event', 'Retail', 'Lainnya'].map((c) => (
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
                onChange={(e) => setRegForm({ ...regForm, referralCode: e.target.value })}
                className="w-full h-10 rounded-xl border border-[#E5E5E5] px-3 text-sm"
              />

              <button
                type="submit"
                className="w-full h-11 rounded-full bg-[#FF621E] text-white text-sm font-extrabold"
              >
                Daftar sebagai {role === 'worker' ? 'Pencari Kerja' : 'Mitra Bisnis'}
              </button>
            </form>
          )}

          {authView === 'forgot' && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                notify('Tautan reset password dikirim ke ' + forgotEmail)
                setAuthView('login')
              }}
              className="space-y-3.5"
            >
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
                className="w-full h-11 rounded-full bg-[#111111] text-white text-sm font-bold"
              >
                Kirim Tautan Reset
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
      </div>
    )
  }

  // ==================== MAIN APP ====================
  const heroShift = filteredShifts[0] || data.shifts[0]
  const bookedJobs = data.bookings.filter((b) => b.status === 'booked')
  const waitingJobs = data.bookings.filter((b) => b.status === 'waiting_approval')
  const approvedJobs = data.bookings.filter((b) => b.status === 'approved')

  return (
    <div className="min-h-screen bg-[#F7F7F7] pb-28">
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-[#111111] text-white text-xs font-bold px-4 py-2.5 rounded-full whitespace-nowrap">
          {toast}
        </div>
      )}

      {/* Global Interactive Header */}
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
                Shift di sekitar
              </p>
              <p className="text-xs font-extrabold text-[#111111] flex items-center gap-0.5 mt-0.5 truncate">
                <MapPin className="w-3 h-3 text-[#FF621E] shrink-0" />
                <span className="truncate">{data.location}</span>
                <ChevronDown className="w-3 h-3 shrink-0" />
              </p>
            </div>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setRole((r) => (r === 'worker' ? 'company' : 'worker'))
                setActiveTab('home')
                setActiveThreadId(null)
              }}
              className="px-2.5 py-1 rounded-full bg-white border border-[#E5E5E5] text-[11px] font-bold text-[#111111]"
            >
              {role === 'worker' ? 'Mode Mitra' : 'Mode Pekerja'}
            </button>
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
                Ambil shift,
                <br />
                <span className="text-[#FF621E]">cuan cepat.</span>
              </h1>
              <p className="text-xs text-[#737373] mt-1.5 tabular-nums">
                {filteredShifts.length} shift terbuka di {data.location} hari ini.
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
                  onClick={() => setActiveTab('schedule')}
                  className="text-[11px] font-bold text-[#737373] flex items-center gap-1"
                >
                  <Calendar className="w-3.5 h-3.5" /> Kalender penuh
                </button>
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {WEEK_DAYS.map((d) => {
                  const active = selectedDay === d.key
                  return (
                    <button
                      key={d.key}
                      type="button"
                      onClick={() => setSelectedDay(d.key)}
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
                        {d.count}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {heroShift && (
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
                      {formatRp(heroShift.grossPay)} malam ini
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
            )}

            <div className="bg-[#111111] text-white rounded-3xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white/90">Pendapatan Malam Ini</h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-[#FF621E]">
                  WD -3%
                </span>
              </div>
              <div className="flex items-center gap-5">
                <div className="relative w-28 h-28 rounded-full border-[8px] border-white/10 flex flex-col items-center justify-center shrink-0">
                  <div className="absolute inset-[-8px] rounded-full border-[8px] border-[#FF621E] border-b-transparent border-l-transparent -rotate-45" />
                  <span className="text-lg font-extrabold tabular-nums">Rp 300rb</span>
                  <span className="text-[10px] text-white/60">maks hari ini</span>
                </div>
                <div className="space-y-2.5 flex-1 tabular-nums text-xs">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center">
                      <Briefcase className="w-3.5 h-3.5 text-[#FF621E]" />
                    </div>
                    <div>
                      <div className="font-extrabold">24</div>
                      <div className="text-[10px] text-white/60">Shift terbuka</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center">
                      <MapPin className="w-3.5 h-3.5 text-[#FF621E]" />
                    </div>
                    <div>
                      <div className="font-extrabold">12</div>
                      <div className="text-[10px] text-white/60">Tempat merekrut</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center">
                      <Wallet className="w-3.5 h-3.5 text-[#FF621E]" />
                    </div>
                    <div>
                      <div className="font-extrabold">Rp 52rb</div>
                      <div className="text-[10px] text-white/60">Rata-rata / jam</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">
              {CATEGORIES.map((cat) => {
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
                <h2 className="text-base font-extrabold">Shift di dekatmu</h2>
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
            <h2 className="text-xl font-extrabold">Jadwal Shift Saya</h2>
            {data.bookings.length === 0 ? (
              <div className="bg-white border border-dashed border-[#E5E5E5] rounded-2xl p-8 text-center text-xs text-[#737373]">
                Belum ada shift yang diambil. Pilih shift di tab Cari untuk mulai bekerja.
              </div>
            ) : (
              data.bookings.map((bk) => (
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
                  <div className="flex items-center justify-between pt-2.5 border-t border-[#E5E5E5]">
                    <span className="text-[11px] font-bold text-[#525252]">
                      {bk.status === 'booked' && 'Sedang Berjalan'}
                      {bk.status === 'waiting_approval' && 'Menunggu Persetujuan Mitra'}
                      {bk.status === 'approved' && 'Pembayaran Disetujui'}
                    </span>
                    {bk.status === 'booked' && (
                      <button
                        type="button"
                        onClick={() => handleWorkerFinishShift(bk.id)}
                        className="px-3.5 py-1.5 rounded-full bg-[#FF621E] text-white text-xs font-bold"
                      >
                        Selesaikan Shift
                      </button>
                    )}
                    {bk.status === 'approved' && (
                      <button
                        type="button"
                        onClick={() =>
                          setReviewModal({
                            target: 'company',
                            fromName: data.workerProfile.name,
                          })
                        }
                        className="px-3.5 py-1.5 rounded-full border border-[#E5E5E5] text-xs font-bold"
                      >
                        Beri Ulasan
                      </button>
                    )}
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
              <h1 className="text-2xl font-extrabold tracking-tight">
                {data.companyProfile.name}
              </h1>
              <p className="text-xs text-[#737373]">
                {data.companyProfile.category} • {data.companyProfile.city}
              </p>
            </div>

            <div className="bg-[#111111] text-white rounded-3xl p-5 space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs text-white/60">Saldo Aktif Mitra</p>
                  <p className="text-2xl font-extrabold tabular-nums mt-0.5">
                    {formatRp(data.companyBalanceActive)}
                  </p>
                </div>
                <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-white/10 text-[#FF621E]">
                  Dep +1,5% • WD -1,5%
                </span>
              </div>
              <p className="text-xs text-white/70 tabular-nums">
                Saldo Proses (Shift Aktif):{' '}
                <strong className="text-white">
                  {formatRp(data.companyBalanceProcess)}
                </strong>
              </p>
              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setWalletModal({ type: 'deposit', owner: 'company' })}
                  className="py-2 rounded-full bg-white text-[#111111] text-xs font-extrabold flex items-center justify-center gap-1"
                >
                  <ArrowDownLeft className="w-3.5 h-3.5" /> Deposit
                </button>
                <button
                  type="button"
                  onClick={() => setWalletModal({ type: 'withdraw', owner: 'company' })}
                  className="py-2 rounded-full bg-[#FF621E] text-white text-xs font-extrabold flex items-center justify-center gap-1"
                >
                  <ArrowUpRight className="w-3.5 h-3.5" /> Withdraw
                </button>
              </div>
            </div>

            {/* 4 Ringkasan Monitoring */}
            <div className="grid grid-cols-4 gap-2 text-center tabular-nums">
              <div className="bg-white border border-[#E5E5E5] rounded-2xl p-2.5">
                <div className="text-lg font-extrabold text-[#111111]">
                  {data.shifts.filter((s) => s.status !== 'closed').length}
                </div>
                <div className="text-[10px] text-[#737373]">Shift Aktif</div>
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

            {/* Filter Tab Monitoring Pekerjaan */}
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {[
                { id: 'all', label: `Semua Shift (${data.shifts.length})` },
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

            {/* Konten Monitoring */}
            {companyFilter === 'all' && (
              <div className="space-y-2.5">
                {data.shifts.map((shift) => (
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
                          {shift.startTime}–{shift.endTime} • {formatRp(shift.grossPay)}/org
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
                      <button
                        type="button"
                        onClick={() => handleToggleShiftStatus(shift.id)}
                        className="text-xs font-bold text-[#111111] underline"
                      >
                        {shift.status === 'closed' ? 'Buka lagi' : 'Tutup shift'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {companyFilter === 'booked' && (
              <div className="space-y-2.5">
                {bookedJobs.length === 0 ? (
                  <p className="text-xs text-[#737373] bg-white border border-[#E5E5E5] rounded-2xl p-5 text-center">
                    Belum ada shift yang sedang berjalan.
                  </p>
                ) : (
                  bookedJobs.map((bk) => (
                    <div
                      key={bk.id}
                      className="bg-white border border-[#E5E5E5] rounded-2xl p-4 flex justify-between items-center"
                    >
                      <div>
                        <p className="text-sm font-extrabold">{bk.title}</p>
                        <p className="text-xs text-[#737373]">
                          Pekerja: <strong>{bk.workerName}</strong> • {bk.timeRange}
                        </p>
                      </div>
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#F7F7F7]">
                        Bertugas
                      </span>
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
                      className="bg-white border border-[#E5E5E5] rounded-2xl p-4 flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="text-sm font-extrabold">{bk.title}</p>
                        <p className="text-xs text-[#737373] tabular-nums">
                          {bk.workerName} • {formatRp(bk.grossPay)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCompanyApprovePayment(bk)}
                        className="px-3.5 py-2 rounded-full bg-[#FF621E] text-white text-xs font-bold flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Setujui
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}

            {companyFilter === 'approved' && (
              <div className="space-y-2.5">
                {approvedJobs.length === 0 ? (
                  <p className="text-xs text-[#737373] bg-white border border-[#E5E5E5] rounded-2xl p-5 text-center">
                    Belum ada riwayat shift selesai.
                  </p>
                ) : (
                  approvedJobs.map((bk) => (
                    <div
                      key={bk.id}
                      className="bg-white border border-[#E5E5E5] rounded-2xl p-4 flex items-center justify-between"
                    >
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
                            fromName: data.companyProfile.name,
                          })
                        }
                        className="px-3 py-1.5 rounded-full border border-[#E5E5E5] text-xs font-bold"
                      >
                        Ulas
                      </button>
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
            <h2 className="text-lg font-extrabold">Pasang Lowongan Shift</h2>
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
                {CATEGORIES.filter((c) => c !== 'Semua').map((c) => (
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
              Publikasikan Shift
            </button>
          </form>
        )}

        {/* ==================== SHARED: INTERACTIVE CHAT ==================== */}
        {activeTab === 'messages' && !activeThread && (
          <div className="space-y-3">
            <h2 className="text-xl font-extrabold">Pesan</h2>
            {data.threads.map((t) => {
              const lastMsg = t.messages[t.messages.length - 1]
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleOpenThread(t.id)}
                  className="w-full text-left bg-white border border-[#E5E5E5] rounded-2xl p-4 flex items-start gap-3 hover:border-[#111111] transition"
                >
                  <div className="w-10 h-10 rounded-full bg-[#111111] text-white font-extrabold text-xs flex items-center justify-center shrink-0">
                    {t.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center">
                      <h3 className="text-sm font-bold truncate">{t.name}</h3>
                      <span className="text-[10px] text-[#737373]">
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
            })}
          </div>
        )}

        {activeTab === 'messages' && activeThread && (
          <div className="bg-white border border-[#E5E5E5] rounded-3xl overflow-hidden flex flex-col h-[68vh]">
            <div className="px-4 py-3 border-b border-[#E5E5E5] flex items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveThreadId(null)}
                className="p-1.5 rounded-full bg-[#F7F7F7]"
                aria-label="Kembali"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold truncate">{activeThread.name}</h3>
                <p className="text-[10px] text-[#737373]">{activeThread.roleLabel}</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-[#F7F7F7]">
              {activeThread.messages.map((m) => (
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
              ))}
            </div>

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
          </div>
        )}

        {/* ==================== SHARED: PROFILE ==================== */}
        {activeTab === 'profile' && (
          <div className="space-y-4">
            <div className="bg-white border border-[#E5E5E5] rounded-3xl p-5 space-y-4">
              <div className="flex items-start gap-3.5">
                <div className="w-16 h-16 rounded-2xl bg-[#111111] text-white font-extrabold text-xl flex items-center justify-center shrink-0">
                  {role === 'worker' ? 'DP' : 'KS'}
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="text-lg font-extrabold truncate">
                    {role === 'worker'
                      ? data.workerProfile.name
                      : data.companyProfile.name}
                  </h2>
                  <p className="text-xs text-[#737373]">
                    {role === 'worker'
                      ? `${data.workerProfile.city} • ${data.workerProfile.gender}`
                      : `${data.companyProfile.category} • ${data.companyProfile.city}`}
                  </p>
                  <div className="flex items-center gap-1 mt-1 text-xs font-bold tabular-nums">
                    <Star className="w-3.5 h-3.5 text-[#FF621E] fill-[#FF621E]" />
                    <span>
                      {role === 'worker'
                        ? data.workerProfile.rating
                        : data.companyProfile.rating}
                    </span>
                    <span className="text-[#737373] font-medium">
                      (
                      {role === 'worker'
                        ? data.workerProfile.reviewCount
                        : data.companyProfile.reviewCount}{' '}
                      ulasan)
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsLoggedIn(false)}
                  className="p-2 rounded-full border border-[#E5E5E5] text-[#737373]"
                  aria-label="Keluar"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-[#525252] leading-relaxed">
                {role === 'worker' ? data.workerProfile.bio : data.companyProfile.bio}
              </p>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#E5E5E5] text-center tabular-nums">
                <div>
                  <div className="text-base font-extrabold">
                    {role === 'worker'
                      ? data.workerProfile.completedShifts
                      : data.companyProfile.totalShiftsPosted}
                  </div>
                  <div className="text-[10px] text-[#737373]">
                    {role === 'worker' ? 'Shift Selesai' : 'Shift Dibuka'}
                  </div>
                </div>
                <div>
                  <div className="text-base font-extrabold">
                    {role === 'worker'
                      ? `${data.workerProfile.attendanceRate}%`
                      : data.companyProfile.totalHired}
                  </div>
                  <div className="text-[10px] text-[#737373]">
                    {role === 'worker' ? 'Kehadiran' : 'Pekerja'}
                  </div>
                </div>
                <div>
                  <div className="text-base font-extrabold text-[#FF621E]">
                    {role === 'worker' ? 'Rp 3,4jt' : data.companyProfile.rating}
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
                    {formatRp(
                      role === 'worker'
                        ? data.workerBalanceActive
                        : data.companyBalanceActive
                    )}
                  </p>
                </div>
                <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-white/10 text-[#FF621E]">
                  {role === 'worker' ? 'WD -3%' : 'Dep +1,5% | WD -1,5%'}
                </span>
              </div>
              <p className="text-xs text-white/70 tabular-nums">
                Saldo Proses:{' '}
                <strong className="text-white">
                  {formatRp(
                    role === 'worker'
                      ? data.workerBalanceProcess
                      : data.companyBalanceProcess
                  )}
                </strong>
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setWalletModal({ type: 'deposit', owner: role })}
                  className="py-2 rounded-full bg-white text-[#111111] text-xs font-extrabold flex items-center justify-center gap-1"
                >
                  <ArrowDownLeft className="w-3.5 h-3.5" /> Deposit
                </button>
                <button
                  type="button"
                  onClick={() => setWalletModal({ type: 'withdraw', owner: role })}
                  className="py-2 rounded-full bg-[#FF621E] text-white text-xs font-extrabold flex items-center justify-center gap-1"
                >
                  <ArrowUpRight className="w-3.5 h-3.5" /> Withdraw
                </button>
              </div>
            </div>

            <div className="bg-white border border-[#E5E5E5] rounded-2xl p-4 space-y-2.5">
              <h3 className="text-sm font-extrabold flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-[#FF621E]" />
                {role === 'worker' ? 'Keahlian & Posisi' : 'Informasi Usaha'}
              </h3>
              {role === 'worker' ? (
                <div className="flex flex-wrap gap-1.5">
                  {data.workerProfile.skills.map((sk) => (
                    <span
                      key={sk}
                      className="px-3 py-1 rounded-full bg-[#F7F7F7] border border-[#E5E5E5] text-xs font-bold"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-[#525252] space-y-1">
                  <p>
                    <strong>PIC:</strong> {data.companyProfile.pic}
                  </p>
                  <p>
                    <strong>WA:</strong> {data.companyProfile.phone}
                  </p>
                  <p>
                    <strong>Alamat:</strong> {data.companyProfile.address}
                  </p>
                </div>
              )}
            </div>

            <div className="bg-white border border-[#E5E5E5] rounded-2xl p-4 space-y-2.5">
              <h3 className="text-sm font-extrabold">Riwayat Mutasi Terbaru</h3>
              {data.ledger
                .filter((l) => l.owner === role)
                .slice(0, 4)
                .map((tx) => (
                  <div
                    key={tx.id}
                    className="flex justify-between items-center pt-2 border-t border-[#E5E5E5] text-xs tabular-nums"
                  >
                    <div>
                      <p className="font-bold text-[#111111]">{tx.note}</p>
                      <p className="text-[10px] text-[#737373]">{tx.createdAt}</p>
                    </div>
                    <span
                      className={`font-extrabold ${
                        tx.type === 'withdraw' || tx.type === 'lock'
                          ? 'text-[#111111]'
                          : 'text-[#FF621E]'
                      }`}
                    >
                      {tx.type === 'withdraw' || tx.type === 'lock' ? '-' : '+'}
                      {formatRp(tx.net)}
                    </span>
                  </div>
                ))}
            </div>

            <div className="bg-white border border-[#E5E5E5] rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold flex items-center gap-1.5">
                  <Star className="w-4 h-4 text-[#FF621E] fill-[#FF621E]" /> Ulasan &amp;
                  Rating
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setReviewModal({
                      target: role,
                      fromName: role === 'worker' ? 'Mitra Bisnis' : 'Pekerja LOKA',
                    })
                  }
                  className="text-xs font-bold text-[#FF621E]"
                >
                  + Tulis
                </button>
              </div>
              {data.reviews
                .filter((r) => r.target === role)
                .map((rev) => (
                  <div key={rev.id} className="pt-2 border-t border-[#E5E5E5] text-xs">
                    <div className="flex justify-between font-bold">
                      <span>{rev.fromName}</span>
                      <span className="tabular-nums text-[#FF621E]">
                        {rev.rating}.0 ★
                      </span>
                    </div>
                    <p className="text-[#525252] mt-0.5">{rev.comment}</p>
                  </div>
                ))}
            </div>
          </div>
        )}
      </main>

      {/* Bottom Floating Pill Navigation (4 Tabs) */}
      <nav className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-sm bg-[#111111] text-white rounded-full p-1.5 flex items-center justify-between z-40">
        {(role === 'worker'
          ? [
              { id: 'home', label: 'Cari', icon: Search },
              { id: 'schedule', label: 'Jadwal', icon: CalendarCheck2 },
              { id: 'messages', label: 'Pesan', icon: MessageSquare, badge: unreadMsgCount },
              { id: 'profile', label: 'Profil', icon: User },
            ]
          : [
              { id: 'home', label: 'Dashboard', icon: Building2 },
              { id: 'post', label: 'Pasang', icon: PlusCircle },
              { id: 'messages', label: 'Pesan', icon: MessageSquare, badge: unreadMsgCount },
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
                if (item.id !== 'messages') setActiveThreadId(null)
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

      {/* Location Modal (Manual + GPS HP) */}
      {showLocationModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-3xl p-5 space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-base">Pilih Lokasi Shift</h3>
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
                  onClick={() => {
                    setData((prev) => ({ ...prev, location: city }))
                    setShowLocationModal(false)
                    notify(`Lokasi diubah ke ${city}.`)
                  }}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold text-left ${
                    data.location === city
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

      {/* Notification Drawer */}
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
              {data.notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-3 rounded-2xl border text-xs ${
                    n.unread
                      ? 'border-[#FF621E]/40 bg-[#FF621E]/5'
                      : 'border-[#E5E5E5] bg-white'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-extrabold text-[#111111]">{n.title}</span>
                    <span className="text-[10px] text-[#737373]">{n.time}</span>
                  </div>
                  <p className="text-[#525252] mt-1">{n.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Shift Detail Drawer */}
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

            <p className="text-[11px] text-[#737373] bg-[#F7F7F7] rounded-xl p-2.5 tabular-nums">
              Estimasi bersih jika ditarik (potongan WD -3%):{' '}
              <strong>{formatRp(selectedShift.grossPay * 0.97)}</strong>
            </p>

            <button
              type="button"
              onClick={() => handleBookShift(selectedShift)}
              className="w-full h-12 rounded-full bg-[#FF621E] text-white text-sm font-extrabold"
            >
              Ambil Shift Ini
            </button>
          </div>
        </div>
      )}

      {/* Wallet Modal */}
      {walletModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <form
            onSubmit={handleWalletSubmit}
            className="w-full max-w-sm bg-white rounded-3xl p-5 space-y-3"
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
            <input
              type="number"
              min="10000"
              step="1000"
              required
              value={walletAmount}
              onChange={(e) => setWalletAmount(e.target.value)}
              className="w-full h-11 rounded-xl border border-[#E5E5E5] px-3.5 text-sm tabular-nums"
            />
            {(() => {
              const amt = Number(walletAmount) || 0
              if (walletModal.owner === 'worker' && walletModal.type === 'withdraw') {
                const fee = Math.round(amt * 0.03)
                return (
                  <div className="bg-[#F7F7F7] rounded-xl p-3 text-xs space-y-1 tabular-nums">
                    <div className="flex justify-between">
                      <span>Nominal tarik</span>
                      <strong>{formatRp(amt)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Potongan (-3%)</span>
                      <strong>-{formatRp(fee)}</strong>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-[#E5E5E5]">
                      <span>Bersih diterima</span>
                      <strong className="text-[#FF621E]">
                        {formatRp(amt - fee)}
                      </strong>
                    </div>
                  </div>
                )
              }
              if (walletModal.owner === 'company' && walletModal.type === 'deposit') {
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
                      <span>Total bayar</span>
                      <strong className="text-[#FF621E]">
                        {formatRp(amt + fee)}
                      </strong>
                    </div>
                  </div>
                )
              }
              if (walletModal.owner === 'company' && walletModal.type === 'withdraw') {
                const fee = Math.round(amt * 0.015)
                return (
                  <div className="bg-[#F7F7F7] rounded-xl p-3 text-xs space-y-1 tabular-nums">
                    <div className="flex justify-between">
                      <span>Nominal tarik</span>
                      <strong>{formatRp(amt)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Biaya layanan (-1,5%)</span>
                      <strong>-{formatRp(fee)}</strong>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-[#E5E5E5]">
                      <span>Bersih diterima</span>
                      <strong className="text-[#FF621E]">
                        {formatRp(amt - fee)}
                      </strong>
                    </div>
                  </div>
                )
              }
              return null
            })()}
            <button
              type="submit"
              className="w-full h-11 rounded-full bg-[#FF621E] text-white text-sm font-extrabold"
            >
              Konfirmasi
            </button>
          </form>
        </div>
      )}

      {/* Review Modal */}
      {reviewModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <form
            onSubmit={handleReviewSubmit}
            className="w-full max-w-sm bg-white rounded-3xl p-5 space-y-3"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-base">Beri Ulasan &amp; Rating</h3>
              <button type="button" onClick={() => setReviewModal(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex gap-2 justify-center">
              {[1, 2, 3, 4, 5].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setReviewRating(num)}
                  className={`w-10 h-10 rounded-xl border text-sm font-extrabold ${
                    reviewRating >= num
                      ? 'bg-[#FF621E] text-white border-[#FF621E]'
                      : 'bg-white text-[#737373] border-[#E5E5E5]'
                  }`}
                >
                  {num}
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              required
              placeholder="Tulis pengalaman kerja sama..."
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
    </div>
  )
}
