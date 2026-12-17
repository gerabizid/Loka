import React, { useEffect, useMemo, useState } from 'react'
import {
  Building2,
  CalendarCheck2,
  CheckCircle2,
  Eye,
  EyeOff,
  LogOut,
  MapPin,
  PlusCircle,
  Search,
  Star,
  User,
  Wallet,
  X,
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
} from 'lucide-react'
import { isSupabaseConfigured, supabase } from './lib/supabase'

const STORAGE_KEY = 'loka_vite_state_v1'
const CATEGORIES = ['Café', 'Restaurant', 'Clothing', 'Event', 'Retail', 'Lainnya']

const LokaMark = ({ squircle = false, size = 32 }) => {
  if (squircle) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-label="LOKA">
        <rect width="64" height="64" rx="16" fill="#111111" />
        <path d="M16 20l10 8v-8l10 8 12-8v24l-12-8v8l-10-8-10 8z" fill="#FF621E" />
      </svg>
    )
  }
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-label="LOKA">
      <path d="M10 16l13 10V16l13 10 18-10v32L36 38v10L23 38 10 48z" fill="#FF621E" />
    </svg>
  )
}

const INITIAL_DATA = {
  workerBalanceActive: 350000,
  workerBalanceProcess: 0,
  companyBalanceActive: 1500000,
  companyBalanceProcess: 220000,
  workerRating: 4.9,
  companyRating: 4.8,
  shifts: [
    {
      id: 'sh-1',
      title: 'Barista & Kasir Sore',
      companyName: 'Kopi Senja Kemang',
      category: 'Café',
      city: 'Jakarta Selatan',
      date: '2026-12-17',
      startTime: '16:00',
      endTime: '21:00',
      grossPay: 220000,
      spotsTotal: 3,
      spotsRemaining: 2,
      notes: 'Pakaian rapi hitam, sepatu tertutup. Briefing 15 menit sebelum mulai.',
    },
    {
      id: 'sh-2',
      title: 'Runner & Server Resto',
      companyName: 'Dapur Nusantara SCBD',
      category: 'Restaurant',
      city: 'Jakarta Selatan',
      date: '2026-12-17',
      startTime: '17:00',
      endTime: '22:00',
      grossPay: 190000,
      spotsTotal: 4,
      spotsRemaining: 3,
      notes: 'Disediakan makan kru 1x.',
    },
    {
      id: 'sh-3',
      title: 'Crew Display & Stok',
      companyName: 'Rupa Sandang Blok M',
      category: 'Clothing',
      city: 'Jakarta Selatan',
      date: '2026-12-18',
      startTime: '13:00',
      endTime: '18:00',
      grossPay: 170000,
      spotsTotal: 2,
      spotsRemaining: 1,
      notes: 'Bantu display katalog akhir pekan & cek stok ukuran.',
    },
  ],
  bookings: [],
  ledger: [
    {
      id: 'tx-1',
      owner: 'company',
      type: 'deposit',
      gross: 1500000,
      fee: 22500,
      net: 1500000,
      note: 'Deposit awal (+1,5% biaya layanan)',
      createdAt: '17 Des 2026',
    },
  ],
  reviews: [
    {
      id: 'rev-1',
      target: 'worker',
      fromName: 'Kopi Senja Kemang',
      rating: 5,
      comment: 'Datang tepat waktu, kerja rapi dan cepat tanggap.',
      date: '14 Des 2026',
    },
    {
      id: 'rev-2',
      target: 'company',
      fromName: 'Dimas Pratama',
      rating: 5,
      comment: 'Arahan jelas, pembayaran cepat disetujui setelah shift selesai.',
      date: '14 Des 2026',
    },
  ],
}

const formatRp = (n) => 'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID')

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
          className="w-full h-11 rounded-xl border border-[#E5E5E5] bg-white px-3.5 pr-11 text-sm focus:border-[#111111] focus:outline-none"
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#737373] hover:text-[#111111]"
          aria-label="Tampilkan atau sembunyikan password"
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

  // Auth & Navigation
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [authView, setAuthView] = useState('login') // login | register | forgot
  const [role, setRole] = useState('worker') // worker | company
  const [activeTab, setActiveTab] = useState('home')
  const [toast, setToast] = useState('')

  // Auth Forms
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

  // Filters & Modals
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('Semua')
  const [walletModal, setWalletModal] = useState(null) // null | { type: 'deposit' | 'withdraw', owner: 'worker' | 'company' }
  const [walletAmount, setWalletAmount] = useState('100000')
  const [reviewModal, setReviewModal] = useState(null) // null | { target: 'worker' | 'company', fromName: string }
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewComment, setReviewComment] = useState('')

  // Company Post Shift Form
  const [shiftForm, setShiftForm] = useState({
    title: '',
    category: 'Café',
    date: '2026-12-18',
    startTime: '16:00',
    endTime: '21:00',
    grossPay: '200000',
    spots: '2',
    notes: '',
  })

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  }, [data])

  const notify = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 2600)
  }

  const filteredShifts = useMemo(() => {
    return data.shifts.filter((s) => {
      const matchCat = selectedCategory === 'Semua' || s.category === selectedCategory
      const q = search.trim().toLowerCase()
      const matchQ =
        !q ||
        s.title.toLowerCase().includes(q) ||
        s.companyName.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
      return matchCat && matchQ
    })
  }, [data.shifts, selectedCategory, search])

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

    const finalCategory =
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
          business_category: role === 'company' ? finalCategory : null,
          address: role === 'company' ? regForm.address : null,
          city: role === 'company' ? regForm.city : null,
          pic_name: role === 'company' ? regForm.picName : null,
          referral_code: regForm.referralCode || null,
        })
      }
    }

    setIsLoggedIn(true)
    setActiveTab('home')
    notify(`Pendaftaran ${role === 'worker' ? 'Pencari Kerja' : 'Mitra Bisnis'} berhasil.`)
  }

  const handleBookShift = (shift) => {
    if (data.bookings.some((b) => b.shiftId === shift.id && b.status !== 'cancelled')) {
      return notify('Shift ini sudah kamu ambil.')
    }
    if (shift.spotsRemaining <= 0) {
      return notify('Slot shift sudah penuh.')
    }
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
          timeRange: `${shift.startTime}–${shift.endTime}`,
          grossPay: shift.grossPay,
          status: 'booked', // booked | waiting_approval | approved
        },
        ...prev.bookings,
      ],
    }))
    notify('Shift berhasil diambil & masuk Jadwal.')
  }

  const handleWorkerFinishShift = (bookingId) => {
    setData((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === bookingId ? { ...b, status: 'waiting_approval' } : b
      ),
    }))
    notify('Pengajuan selesai dikirim. Menunggu Persetujuan Mitra.')
  }

  const handleCompanyApprovePayment = (booking) => {
    setData((prev) => ({
      ...prev,
      workerBalanceProcess: Math.max(0, prev.workerBalanceProcess - booking.grossPay),
      workerBalanceActive: prev.workerBalanceActive + booking.grossPay,
      companyBalanceProcess: Math.max(0, prev.companyBalanceProcess - booking.grossPay),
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
    }))
    notify('Pembayaran disetujui. Dana cair ke Saldo Aktif pekerja.')
  }

  const handleCreateShift = (e) => {
    e.preventDefault()
    const gross = Math.max(50000, Number(shiftForm.grossPay) || 0)
    const spots = Math.max(1, Number(shiftForm.spots) || 1)
    const totalLock = gross * spots

    if (data.companyBalanceActive < totalLock) {
      return notify('Saldo Aktif perusahaan tidak cukup. Silakan Deposit terlebih dahulu.')
    }

    const newShift = {
      id: 'sh-' + Date.now(),
      title: shiftForm.title,
      companyName: regForm.companyName || 'Mitra Bisnis LOKA',
      category: shiftForm.category,
      city: regForm.city || 'Jakarta Selatan',
      date: shiftForm.date,
      startTime: shiftForm.startTime,
      endTime: shiftForm.endTime,
      grossPay: gross,
      spotsTotal: spots,
      spotsRemaining: spots,
      notes: shiftForm.notes || 'Info detail menyusul di pesan koordinasi.',
    }

    setData((prev) => ({
      ...prev,
      companyBalanceActive: prev.companyBalanceActive - totalLock,
      companyBalanceProcess: prev.companyBalanceProcess + totalLock,
      shifts: [newShift, ...prev.shifts],
      ledger: [
        {
          id: 'tx-' + Date.now(),
          owner: 'company',
          type: 'lock',
          gross: totalLock,
          fee: 0,
          net: totalLock,
          note: `Dana proses shift: ${newShift.title} (${spots} slot)`,
          createdAt: 'Hari ini',
        },
        ...prev.ledger,
      ],
    }))
    setShiftForm({ ...shiftForm, title: '', notes: '' })
    notify('Shift tayang & dana masuk ke Saldo Proses.')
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
        if (amt > data.workerBalanceActive) return notify('Saldo Aktif tidak mencukupi.')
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
        notify(`Withdraw diproses. Bersih diterima: ${formatRp(net)}.`)
      }
    } else {
      if (type === 'deposit') {
        const fee = Math.round(amt * 0.015)
        const totalBill = amt + fee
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
              net: totalBill,
              note: 'Deposit perusahaan (+1,5% biaya layanan)',
              createdAt: 'Hari ini',
            },
            ...prev.ledger,
          ],
        }))
        notify(`Deposit ${formatRp(amt)} masuk (total bayar ${formatRp(totalBill)}).`)
      } else {
        if (amt > data.companyBalanceActive) return notify('Saldo Aktif tidak mencukupi.')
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
              note: 'Withdraw perusahaan (potongan -1,5%)',
              createdAt: 'Hari ini',
            },
            ...prev.ledger,
          ],
        }))
        notify(`Withdraw diproses. Bersih diterima: ${formatRp(net)}.`)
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
    notify('Ulasan & rating berhasil dikirim.')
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

        <div className="w-full max-w-md bg-white border border-[#E5E5E5] rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-5">
            <LokaMark squircle size={42} />
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-[#111111] leading-none">LOKA</h1>
              <p className="text-xs font-semibold text-[#737373] mt-0.5">Lowongan Kerja</p>
            </div>
          </div>

          <div className="grid grid-cols-2 bg-[#F7F7F7] p-1 rounded-xl border border-[#E5E5E5] mb-5">
            <button
              type="button"
              onClick={() => setAuthView('login')}
              className={`py-2 text-xs font-bold rounded-lg transition ${
                authView === 'login' ? 'bg-[#111111] text-white' : 'text-[#525252]'
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => setAuthView('register')}
              className={`py-2 text-xs font-bold rounded-lg transition ${
                authView === 'register' ? 'bg-[#111111] text-white' : 'text-[#525252]'
              }`}
            >
              Daftar
            </button>
          </div>

          {authView === 'login' && (
            <form onSubmit={handleLogin} className="space-y-3.5">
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
                className="w-full h-11 rounded-xl bg-[#FF621E] text-white text-sm font-extrabold hover:opacity-95"
              >
                Masuk
              </button>

              <div className="pt-3 border-t border-[#E5E5E5] grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRole('worker')
                    setIsLoggedIn(true)
                    setActiveTab('home')
                  }}
                  className="py-2 rounded-xl border border-[#E5E5E5] text-xs font-bold hover:bg-[#F7F7F7]"
                >
                  Demo Pencari Kerja
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRole('company')
                    setIsLoggedIn(true)
                    setActiveTab('home')
                  }}
                  className="py-2 rounded-xl border border-[#E5E5E5] text-xs font-bold hover:bg-[#F7F7F7]"
                >
                  Demo Mitra Bisnis
                </button>
              </div>
            </form>
          )}

          {authView === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3">
              <div className="grid grid-cols-2 gap-2 mb-2">
                <button
                  type="button"
                  onClick={() => setRole('worker')}
                  className={`py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 ${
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
                  className={`py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 ${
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
                    {CATEGORIES.map((c) => (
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
                      onChange={(e) => setRegForm({ ...regForm, customCategory: e.target.value })}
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
                className="w-full h-11 rounded-xl bg-[#FF621E] text-white text-sm font-extrabold"
              >
                Daftar sebagai {role === 'worker' ? 'Pencari Kerja' : 'Mitra Bisnis'}
              </button>
            </form>
          )}

          {authView === 'forgot' && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                notify('Tautan reset password telah dikirim ke ' + forgotEmail)
                setAuthView('login')
              }}
              className="space-y-3.5"
            >
              <p className="text-xs text-[#525252]">
                Masukkan email terdaftar untuk menerima tautan pengaturan ulang password.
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
                className="w-full h-11 rounded-xl bg-[#111111] text-white text-sm font-bold"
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
  const pendingApprovals = data.bookings.filter((b) => b.status === 'waiting_approval')

  return (
    <div className="min-h-screen bg-[#F7F7F7] pb-24">
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-[#111111] text-white text-xs font-bold px-4 py-2.5 rounded-full whitespace-nowrap">
          {toast}
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#E5E5E5]">
        <div className="max-w-md mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <LokaMark size={26} />
            <span className="font-extrabold text-base tracking-tight text-[#111111]">LOKA</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setRole((r) => (r === 'worker' ? 'company' : 'worker'))
                setActiveTab('home')
              }}
              className="px-2.5 py-1 rounded-full border border-[#E5E5E5] text-[11px] font-bold text-[#111111]"
            >
              {role === 'worker' ? 'Ke Mitra' : 'Ke Pekerja'}
            </button>
            <button
              type="button"
              onClick={() => setIsLoggedIn(false)}
              className="p-1.5 text-[#737373] hover:text-[#111111]"
              aria-label="Keluar"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 pt-4">
        {/* WORKER UI */}
        {role === 'worker' && activeTab === 'home' && (
          <div className="space-y-4">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#111111]">
                Ambil shift, <span className="text-[#FF621E]">cuan jelas.</span>
              </h1>
              <p className="text-xs text-[#737373] mt-0.5">
                Lowongan shift harian di sekitarmu. Withdraw dikenakan potongan 3%.
              </p>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#737373] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari posisi, kafe, resto, atau event..."
                className="w-full h-11 rounded-full border border-[#E5E5E5] bg-white pl-10 pr-4 text-sm focus:border-[#111111] focus:outline-none"
              />
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">
              {['Semua', 'Café', 'Restaurant', 'Clothing', 'Event'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border ${
                    selectedCategory === cat
                      ? 'bg-[#111111] text-white border-[#111111]'
                      : 'bg-white text-[#525252] border-[#E5E5E5]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {filteredShifts.map((shift, idx) => (
                <div
                  key={shift.id}
                  className={`rounded-2xl p-4 border ${
                    idx === 0
                      ? 'bg-[#FF621E] text-white border-[#FF621E]'
                      : 'bg-white text-[#111111] border-[#E5E5E5]'
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <span
                        className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full mb-1.5 ${
                          idx === 0 ? 'bg-black/20 text-white' : 'bg-[#F7F7F7] text-[#525252]'
                        }`}
                      >
                        {shift.category} • {shift.spotsRemaining} slot
                      </span>
                      <h3 className="font-extrabold text-base leading-tight">{shift.title}</h3>
                      <p className={`text-xs mt-0.5 ${idx === 0 ? 'text-white/90' : 'text-[#525252]'}`}>
                        {shift.companyName} • {shift.city}
                      </p>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="font-extrabold text-base">{formatRp(shift.grossPay)}</div>
                      <div className={`text-[10px] ${idx === 0 ? 'text-white/80' : 'text-[#737373]'}`}>
                        Bersih ~{formatRp(shift.grossPay * 0.97)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-current/15">
                    <span className="text-xs font-semibold flex items-center gap-1 tabular-nums">
                      <Clock className="w-3.5 h-3.5" /> {shift.startTime}–{shift.endTime}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleBookShift(shift)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${
                        idx === 0 ? 'bg-[#111111] text-white' : 'bg-[#FF621E] text-white'
                      }`}
                    >
                      Ambil Shift
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {role === 'worker' && activeTab === 'schedule' && (
          <div className="space-y-3">
            <h2 className="text-lg font-extrabold">Jadwal Shift Saya</h2>
            {data.bookings.length === 0 ? (
              <div className="bg-white border border-dashed border-[#E5E5E5] rounded-2xl p-6 text-center text-xs text-[#737373]">
                Belum ada shift yang diambil.
              </div>
            ) : (
              data.bookings.map((bk) => (
                <div key={bk.id} className="bg-white border border-[#E5E5E5] rounded-2xl p-4 space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-bold text-sm">{bk.title}</h3>
                      <p className="text-xs text-[#737373]">
                        {bk.companyName} • {bk.timeRange}
                      </p>
                    </div>
                    <span className="font-extrabold text-sm tabular-nums">{formatRp(bk.grossPay)}</span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[#E5E5E5]">
                    <span className="text-[11px] font-bold text-[#525252]">
                      {bk.status === 'booked' && 'Sedang Berjalan'}
                      {bk.status === 'waiting_approval' && 'Menunggu Persetujuan Mitra'}
                      {bk.status === 'approved' && 'Pembayaran Disetujui'}
                    </span>
                    {bk.status === 'booked' && (
                      <button
                        type="button"
                        onClick={() => handleWorkerFinishShift(bk.id)}
                        className="px-3 py-1.5 rounded-full bg-[#FF621E] text-white text-xs font-bold"
                      >
                        Selesaikan Shift
                      </button>
                    )}
                    {bk.status === 'approved' && (
                      <button
                        type="button"
                        onClick={() => setReviewModal({ target: 'company', fromName: bk.companyName })}
                        className="px-3 py-1.5 rounded-full border border-[#E5E5E5] text-xs font-bold"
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

        {/* COMPANY UI */}
        {role === 'company' && activeTab === 'home' && (
          <div className="space-y-4">
            <h2 className="text-lg font-extrabold">Dashboard Mitra Bisnis</h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white border border-[#E5E5E5] rounded-2xl p-4">
                <p className="text-[11px] font-semibold text-[#737373]">Saldo Aktif</p>
                <p className="text-lg font-extrabold tabular-nums mt-0.5">
                  {formatRp(data.companyBalanceActive)}
                </p>
              </div>
              <div className="bg-[#111111] text-white rounded-2xl p-4">
                <p className="text-[11px] font-semibold text-white/70">Saldo Proses</p>
                <p className="text-lg font-extrabold tabular-nums mt-0.5 text-[#FF621E]">
                  {formatRp(data.companyBalanceProcess)}
                </p>
              </div>
            </div>

            <div className="bg-white border border-[#E5E5E5] rounded-2xl p-4 space-y-2.5">
              <h3 className="font-extrabold text-sm">Menunggu Persetujuan Pembayaran</h3>
              {pendingApprovals.length === 0 ? (
                <p className="text-xs text-[#737373]">Belum ada shift yang diajukan selesai.</p>
              ) : (
                pendingApprovals.map((bk) => (
                  <div
                    key={bk.id}
                    className="flex items-center justify-between gap-2 pt-2 border-t border-[#E5E5E5]"
                  >
                    <div>
                      <p className="text-xs font-bold">{bk.title}</p>
                      <p className="text-[11px] text-[#737373] tabular-nums">{formatRp(bk.grossPay)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCompanyApprovePayment(bk)}
                      className="px-3 py-1.5 rounded-full bg-[#FF621E] text-white text-xs font-bold flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Setujui Pembayaran
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {role === 'company' && activeTab === 'post' && (
          <form onSubmit={handleCreateShift} className="bg-white border border-[#E5E5E5] rounded-2xl p-4 space-y-3">
            <h2 className="text-base font-extrabold">Pasang Lowongan Shift Baru</h2>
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
                {CATEGORIES.filter((c) => c !== 'Lainnya').map((c) => (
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
                onChange={(e) => setShiftForm({ ...shiftForm, startTime: e.target.value })}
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
                placeholder="Bayaran / pekerja"
                value={shiftForm.grossPay}
                onChange={(e) => setShiftForm({ ...shiftForm, grossPay: e.target.value })}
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
              rows={2}
              placeholder="Catatan singkat (seragam, titik kumpul, dll.)"
              value={shiftForm.notes}
              onChange={(e) => setShiftForm({ ...shiftForm, notes: e.target.value })}
              className="w-full rounded-xl border border-[#E5E5E5] p-3 text-sm"
            />
            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#FF621E] text-white text-sm font-extrabold"
            >
              Publikasikan Shift
            </button>
          </form>
        )}

        {/* SHARED PROFILE (USER & COMPANY) */}
        {activeTab === 'profile' && (
          <div className="space-y-4">
            <div className="bg-[#111111] text-white rounded-2xl p-5 space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs text-white/70 font-semibold">Saldo Aktif</p>
                  <p className="text-2xl font-extrabold tabular-nums mt-0.5">
                    {formatRp(role === 'worker' ? data.workerBalanceActive : data.companyBalanceActive)}
                  </p>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/10">
                  {role === 'worker' ? 'WD -3%' : 'Dep +1,5% | WD -1,5%'}
                </span>
              </div>
              <p className="text-xs text-white/70 tabular-nums">
                Saldo Proses:{' '}
                <strong className="text-white">
                  {formatRp(role === 'worker' ? data.workerBalanceProcess : data.companyBalanceProcess)}
                </strong>
              </p>
              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setWalletModal({ type: 'deposit', owner: role })}
                  className="py-2 rounded-xl bg-white text-[#111111] text-xs font-extrabold flex items-center justify-center gap-1"
                >
                  <ArrowDownLeft className="w-3.5 h-3.5" /> Deposit
                </button>
                <button
                  type="button"
                  onClick={() => setWalletModal({ type: 'withdraw', owner: role })}
                  className="py-2 rounded-xl bg-[#FF621E] text-white text-xs font-extrabold flex items-center justify-center gap-1"
                >
                  <ArrowUpRight className="w-3.5 h-3.5" /> Withdraw
                </button>
              </div>
            </div>

            <div className="bg-white border border-[#E5E5E5] rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-sm flex items-center gap-1.5">
                  <Star className="w-4 h-4 text-[#FF621E] fill-[#FF621E]" />
                  Ulasan &amp; Rating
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
                  + Tambah
                </button>
              </div>
              {data.reviews
                .filter((r) => r.target === role)
                .map((rev) => (
                  <div key={rev.id} className="pt-2.5 border-t border-[#E5E5E5] text-xs">
                    <div className="flex justify-between font-bold">
                      <span>{rev.fromName}</span>
                      <span className="tabular-nums">{rev.rating}.0 ★</span>
                    </div>
                    <p className="text-[#525252] mt-0.5">{rev.comment}</p>
                  </div>
                ))}
            </div>
          </div>
        )}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-sm bg-[#111111] text-white rounded-full p-1.5 flex items-center justify-between z-40">
        {role === 'worker' ? (
          <>
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className={`flex-1 py-2 rounded-full text-[11px] font-bold flex flex-col items-center gap-0.5 ${
                activeTab === 'home' ? 'bg-[#FF621E] text-white' : 'text-white/60'
              }`}
            >
              <Search className="w-4 h-4" /> Cari
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('schedule')}
              className={`flex-1 py-2 rounded-full text-[11px] font-bold flex flex-col items-center gap-0.5 ${
                activeTab === 'schedule' ? 'bg-[#FF621E] text-white' : 'text-white/60'
              }`}
            >
              <CalendarCheck2 className="w-4 h-4" /> Jadwal
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className={`flex-1 py-2 rounded-full text-[11px] font-bold flex flex-col items-center gap-0.5 ${
                activeTab === 'profile' ? 'bg-[#FF621E] text-white' : 'text-white/60'
              }`}
            >
              <Wallet className="w-4 h-4" /> Profil
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className={`flex-1 py-2 rounded-full text-[11px] font-bold flex flex-col items-center gap-0.5 ${
                activeTab === 'home' ? 'bg-[#FF621E] text-white' : 'text-white/60'
              }`}
            >
              <Building2 className="w-4 h-4" /> Dashboard
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('post')}
              className={`flex-1 py-2 rounded-full text-[11px] font-bold flex flex-col items-center gap-0.5 ${
                activeTab === 'post' ? 'bg-[#FF621E] text-white' : 'text-white/60'
              }`}
            >
              <PlusCircle className="w-4 h-4" /> Pasang
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className={`flex-1 py-2 rounded-full text-[11px] font-bold flex flex-col items-center gap-0.5 ${
                activeTab === 'profile' ? 'bg-[#FF621E] text-white' : 'text-white/60'
              }`}
            >
              <Wallet className="w-4 h-4" /> Profil
            </button>
          </>
        )}
      </nav>

      {/* Wallet Modal */}
      {walletModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <form
            onSubmit={handleWalletSubmit}
            className="w-full max-w-sm bg-white rounded-2xl p-5 space-y-3"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-base capitalize">
                {walletModal.type} {walletModal.owner === 'worker' ? 'Pekerja' : 'Mitra'}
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
                    <div className="flex justify-between"><span>Nominal tarik</span><strong>{formatRp(amt)}</strong></div>
                    <div className="flex justify-between"><span>Potongan (-3%)</span><strong>-{formatRp(fee)}</strong></div>
                    <div className="flex justify-between pt-1 border-t border-[#E5E5E5]"><span>Bersih diterima</span><strong className="text-[#FF621E]">{formatRp(amt - fee)}</strong></div>
                  </div>
                )
              }
              if (walletModal.owner === 'company' && walletModal.type === 'deposit') {
                const fee = Math.round(amt * 0.015)
                return (
                  <div className="bg-[#F7F7F7] rounded-xl p-3 text-xs space-y-1 tabular-nums">
                    <div className="flex justify-between"><span>Saldo masuk</span><strong>{formatRp(amt)}</strong></div>
                    <div className="flex justify-between"><span>Biaya layanan (+1,5%)</span><strong>+{formatRp(fee)}</strong></div>
                    <div className="flex justify-between pt-1 border-t border-[#E5E5E5]"><span>Total dibayar</span><strong className="text-[#FF621E]">{formatRp(amt + fee)}</strong></div>
                  </div>
                )
              }
              if (walletModal.owner === 'company' && walletModal.type === 'withdraw') {
                const fee = Math.round(amt * 0.015)
                return (
                  <div className="bg-[#F7F7F7] rounded-xl p-3 text-xs space-y-1 tabular-nums">
                    <div className="flex justify-between"><span>Nominal tarik</span><strong>{formatRp(amt)}</strong></div>
                    <div className="flex justify-between"><span>Biaya layanan (-1,5%)</span><strong>-{formatRp(fee)}</strong></div>
                    <div className="flex justify-between pt-1 border-t border-[#E5E5E5]"><span>Bersih diterima</span><strong className="text-[#FF621E]">{formatRp(amt - fee)}</strong></div>
                  </div>
                )
              }
              return null
            })()}
            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#FF621E] text-white text-sm font-extrabold"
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
            className="w-full max-w-sm bg-white rounded-2xl p-5 space-y-3"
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
              className="w-full h-11 rounded-xl bg-[#111111] text-white text-sm font-bold"
            >
              Kirim Ulasan
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
