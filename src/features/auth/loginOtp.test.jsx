// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

vi.mock('./api', () => ({
  login: vi.fn(),
  verifyLoginOtp: vi.fn(),
  resendLoginOtp: vi.fn(),
}))
vi.mock('@/lib/api', () => ({ default: { post: vi.fn() }, api: { post: vi.fn() } }))

const setSession = vi.fn()
const clearSession = vi.fn()
vi.mock('@/store/authStore', () => ({
  useAuthStore: (selector) => selector({ setSession, clearSession }),
}))

import * as authApi from './api'
import apiDefault, { api } from '@/lib/api'
import LoginPage from './LoginPage'

const renderPage = () =>
  render(
    <MemoryRouter>
      <LoginPage />
    </MemoryRouter>,
  )

async function submitCredentials() {
  fireEvent.change(screen.getByPlaceholderText('Nhập email hoặc username...'), {
    target: { value: 'teacher@example.com' },
  })
  fireEvent.change(screen.getByPlaceholderText('Nhập mật khẩu của bạn...'), {
    target: { value: 'Secret@123' },
  })
  fireEvent.click(screen.getByRole('button', { name: /Đăng nhập ngay/ }))
  await screen.findByText('Mã xác thực 6 chữ số')
}

function typeOtp(code) {
  const boxes = document.querySelectorAll('input[inputmode="numeric"], input[maxlength="1"]')
  const inputs = boxes.length >= 6 ? Array.from(boxes).slice(0, 6) : screen.getAllByRole('textbox').slice(0, 6)
  code.split('').forEach((digit, i) => fireEvent.change(inputs[i], { target: { value: digit } }))
}

describe('Đăng nhập Web Portal 2 bước: OTP do máy chủ sinh và kiểm tra', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    authApi.login.mockResolvedValue({
      requireOtp: true,
      challengeId: 'challenge-1',
      maskedEmail: 'te***@example.com',
      expiresInSec: 300,
      resendAfterSec: 60,
    })
  })
  afterEach(() => cleanup())

  it('bước 1 chỉ nhận mã phiên, không lưu phiên và không tự gửi email', async () => {
    renderPage()
    await submitCredentials()

    expect(authApi.login).toHaveBeenCalledWith({ emailOrUsername: 'teacher@example.com', password: 'Secret@123' })
    expect(screen.getByText('te***@example.com')).toBeTruthy()
    expect(setSession).not.toHaveBeenCalled()
    expect(apiDefault.post).not.toHaveBeenCalled()
    expect(api.post).not.toHaveBeenCalled()
  })

  it('mã sai: máy chủ từ chối, hiện lỗi, không lưu phiên', async () => {
    authApi.verifyLoginOtp.mockRejectedValue(new Error('Mã xác thực không chính xác. Bạn còn 4 lần thử.'))
    renderPage()
    await submitCredentials()

    typeOtp('000000')
    await screen.findByText('Mã xác thực không chính xác. Bạn còn 4 lần thử.')
    expect(authApi.verifyLoginOtp).toHaveBeenCalledWith({ challengeId: 'challenge-1', otpCode: '000000' })
    expect(setSession).not.toHaveBeenCalled()
  })

  it('mã đúng: lưu phiên bằng token máy chủ trả về sau bước OTP', async () => {
    const tokens = { accessToken: 'a', refreshToken: 'r', user: { id: 5, role: 'TEACHER', email: 'teacher@example.com' } }
    authApi.verifyLoginOtp.mockResolvedValue(tokens)
    renderPage()
    await submitCredentials()

    typeOtp('123456')
    await waitFor(() => expect(setSession).toHaveBeenCalledWith(tokens))
    expect(authApi.verifyLoginOtp).toHaveBeenCalledTimes(1)
  })

  it('sai mật khẩu: ở lại bước 1, hiện lỗi máy chủ', async () => {
    authApi.login.mockRejectedValue(new Error('Tài khoản hoặc mật khẩu không chính xác'))
    renderPage()
    fireEvent.change(screen.getByPlaceholderText('Nhập email hoặc username...'), { target: { value: 'x@y.com' } })
    fireEvent.change(screen.getByPlaceholderText('Nhập mật khẩu của bạn...'), { target: { value: 'wrongpass' } })
    fireEvent.click(screen.getByRole('button', { name: /Đăng nhập ngay/ }))

    await screen.findByText('Tài khoản hoặc mật khẩu không chính xác')
    expect(screen.queryByText('Mã xác thực 6 chữ số')).toBeNull()
  })
})
