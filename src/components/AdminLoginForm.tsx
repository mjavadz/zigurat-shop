import { FormEvent, useState } from 'react'
import { Eye, EyeOff, Lock } from 'lucide-react'
import { loginAdminApi } from '../services/api'

interface AdminLoginFormProps {
  onSuccess: (username: string) => void
  dbError: string | null
}

export function AdminLoginForm({ onSuccess, dbError }: AdminLoginFormProps) {
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    const res = await loginAdminApi(username.trim(), password)
    setSubmitting(false)
    if (res.ok) {
      onSuccess(res.username || username.trim())
    } else {
      setError(res.error || 'نام کاربری یا رمز عبور اشتباه است.')
    }
  }

  return (
    <div className="max-w-md mx-auto my-12 p-6 sm:p-8 bg-ivory-light border border-forest/15 rounded-sm shadow-sm space-y-6">
      <div className="flex items-center gap-3">
        <span className="w-11 h-11 rounded-sm bg-forest text-ivory-light flex items-center justify-center shrink-0">
          <Lock className="size-5 text-gold" aria-hidden="true" />
        </span>
        <div>
          <h1 className="text-lg font-extrabold text-forest">
            ورود به پنل مدیریت زیگورات شاپ
          </h1>
          <p className="text-xs text-charcoal-muted">
            مدیریت کالاها، خدمات، سفارش‌ها و آمار بازدید
          </p>
        </div>
      </div>

      {dbError && (
        <div className="p-3 rounded-sm bg-[#FEF3C7] border border-[#D97706]/30 text-xs text-[#92400E] leading-6">
          {dbError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="admin-username"
            className="block text-xs font-semibold text-forest mb-1"
          >
            نام کاربری
          </label>
          <input
            id="admin-username"
            name="username"
            type="text"
            required
            dir="ltr"
            autoComplete="username"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full min-h-12 px-3 bg-ivory border border-forest/20 rounded-sm text-sm text-left"
          />
        </div>

        <div>
          <label
            htmlFor="admin-password"
            className="block text-xs font-semibold text-forest mb-1"
          >
            رمز عبور
          </label>
          <div className="relative">
            <input
              id="admin-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              required
              dir="ltr"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full min-h-12 pl-12 pr-3 bg-ivory border border-forest/20 rounded-sm text-sm text-left"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-pressed={showPassword}
              aria-label={showPassword ? 'مخفی کردن رمز عبور' : 'نمایش رمز عبور'}
              className="absolute left-1 top-1/2 -translate-y-1/2 min-w-10 min-h-10 inline-flex items-center justify-center text-charcoal-muted hover:text-forest cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {error && (
          <div role="status" className="text-xs text-[#B42318] font-medium">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full min-h-12 bg-forest hover:bg-forest-dark text-ivory-light text-sm font-bold rounded-sm transition-colors cursor-pointer disabled:opacity-60"
        >
          {submitting ? 'در حال بررسی...' : 'ورود به پنل مدیریت'}
        </button>
      </form>
    </div>
  )
}
