import { api, REFRESH_TOKEN_KEY } from '@/lib/api'
import { ENDPOINTS } from '@/lib/endpoints'

/**
 * Lớp gọi dữ liệu xác thực.
 */

/**
 * Bước 1 đăng nhập trang quản trị: kiểm tra mật khẩu, máy chủ gửi mã OTP qua email.
 * Trả về { requireOtp, challengeId, maskedEmail, expiresInSec, resendAfterSec } — chưa có token.
 */
export const login = (payload) =>
  api.post(ENDPOINTS.auth.login, {
    data: {
      emailOrUsername: payload.emailOrUsername || payload.email || payload.username,
      password: payload.password,
    },
  })

/** Bước 2: gửi mã OTP để máy chủ kiểm tra; đúng mã mới nhận token và thông tin tài khoản. */
export const verifyLoginOtp = ({ challengeId, otpCode }) =>
  api.post(ENDPOINTS.auth.loginVerifyOtp, { data: { challengeId, otpCode } })

/** Gửi lại mã OTP cho phiên xác thực đang chờ; trả về challengeId mới. */
export const resendLoginOtp = ({ challengeId }) =>
  api.post(ENDPOINTS.auth.loginResendOtp, { data: { challengeId } })

export const logout = () => {
  const refreshToken = typeof window !== 'undefined' ? localStorage.getItem(REFRESH_TOKEN_KEY) : null
  return api.post(ENDPOINTS.auth.logout, { data: { refreshToken } })
}

export const getMe = () => api.get(ENDPOINTS.auth.me)

export const registerTeacher = (data) => api.post('/auth/register-teacher', { data })

export const getTeacherRegistrationStatus = (email) =>
  api.get('/auth/teacher-registration/status', { params: { email } })

