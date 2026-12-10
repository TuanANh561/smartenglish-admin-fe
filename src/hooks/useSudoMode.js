import { useState, useEffect, useCallback, useRef } from 'react'
import { api } from '@/lib/api'
import toast from 'react-hot-toast'

const SUDO_STORAGE_KEY = 'smartenglish_sudo_session_v1'
const SUDO_DURATION_MS = 15 * 60 * 1000 // 15 phút

export function useSudoMode() {
  const [expiresAt, setExpiresAt] = useState(() => {
    try {
      const stored = sessionStorage.getItem(SUDO_STORAGE_KEY)
      if (stored) {
        const time = parseInt(stored, 10)
        if (time > Date.now()) return time
      }
    } catch {
      // fallback
    }
    return 0
  })

  const [remainingSeconds, setRemainingSeconds] = useState(() => {
    return Math.max(0, Math.floor((expiresAt - Date.now()) / 1000))
  })

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const callbackRef = useRef(null)

  const isUnlocked = expiresAt > Date.now()

  // Countdown timer mỗi giây
  useEffect(() => {
    if (!isUnlocked) {
      setRemainingSeconds(0)
      return
    }

    const interval = setInterval(() => {
      const diff = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000))
      setRemainingSeconds(diff)
      if (diff <= 0) {
        setExpiresAt(0)
        sessionStorage.removeItem(SUDO_STORAGE_KEY)
        toast('Phiên bảo mật đã hết hạn. Đã tự động khóa an toàn.')
      }
    }, 1000)

    return () => clearInterval(interval)
  }, [expiresAt, isUnlocked])

  // Định dạng thời gian còn lại (vd: 14:59)
  const formattedRemaining = (() => {
    const mins = Math.floor(remainingSeconds / 60)
    const secs = remainingSeconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  })()

  // Mở khóa bằng mật khẩu admin
  const unlock = useCallback(async (password) => {
    if (!password || !password.trim()) {
      toast.error('Vui lòng nhập mật khẩu xác thực')
      return false
    }

    setIsVerifying(true)
    try {
      // Máy chủ kiểm tra mật khẩu của tài khoản đang đăng nhập
      const res = await api.post('/auth/verify-sudo', { password: password.trim() })
      const isVerified = Boolean(res?.success || res?.expiresInSeconds)

      if (isVerified) {
        const newExpiry = Date.now() + SUDO_DURATION_MS
        setExpiresAt(newExpiry)
        sessionStorage.setItem(SUDO_STORAGE_KEY, newExpiry.toString())
        setIsModalOpen(false)
        toast.success('Xác thực quản trị viên thành công. Phiên bảo mật có hiệu lực 15 phút.')
        if (typeof callbackRef.current === 'function') {
          const cb = callbackRef.current
          callbackRef.current = null
          cb()
        }
        return true
      } else {
        toast.error('Mật khẩu xác thực không đúng')
        return false
      }
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Mật khẩu xác thực không chính xác'
      toast.error(msg)
      return false
    } finally {
      setIsVerifying(false)
    }
  }, [])

  // Khóa lại ngay lập tức
  const lock = useCallback(() => {
    setExpiresAt(0)
    setRemainingSeconds(0)
    sessionStorage.removeItem(SUDO_STORAGE_KEY)
    toast.success('Đã khóa lại chế độ an toàn.')
  }, [])

  // Yêu cầu xác thực trước khi thực hiện hành động
  const requireSudo = useCallback((action) => {
    if (expiresAt > Date.now()) {
      action?.()
    } else {
      callbackRef.current = action
      setIsModalOpen(true)
    }
  }, [expiresAt])

  return {
    isUnlocked,
    remainingSeconds,
    formattedRemaining,
    isModalOpen,
    setIsModalOpen,
    isVerifying,
    unlock,
    lock,
    requireSudo,
  }
}
