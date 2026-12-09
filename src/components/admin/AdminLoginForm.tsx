import { loginAction } from '@/app/admin/actions'

type AdminLoginFormProps = {
  errorMessage: string | null
  returnTo: string | null
  signingReady: boolean
}

export default function AdminLoginForm({
  errorMessage,
  returnTo,
  signingReady,
}: AdminLoginFormProps) {
  return (
    <main className="mx-auto min-h-screen max-w-md px-4 py-16">
      <div className="space-y-6 rounded-2xl border border-border bg-surface p-8">
        <h1 className="text-3xl font-bold">后台登录</h1>
        {!signingReady && (
          <div className="rounded-xl border border-status-error/40 bg-status-error/10 px-4 py-3 text-sm text-foreground">
            缺少 `BACKOFFICE_SESSION_SECRET`，当前环境无法创建安全后台会话。
          </div>
        )}
        {errorMessage && (
          <div className="rounded-xl border border-status-error/40 bg-status-error/10 px-4 py-3 text-sm text-foreground">
            {errorMessage}
          </div>
        )}
        {returnTo && (
          <div className="rounded-xl border border-teal-DEFAULT/30 bg-teal-DEFAULT/10 px-4 py-3 text-sm text-foreground">
            登录后将跳转到目标后台页面。
          </div>
        )}
        <form action={loginAction} className="space-y-4">
          {returnTo && <input type="hidden" name="return_to" value={returnTo} />}
          <input
            name="username"
            placeholder="用户名"
            autoComplete="username"
            className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none focus:border-teal-DEFAULT"
          />
          <input
            name="password"
            type="password"
            placeholder="密码"
            autoComplete="current-password"
            className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none focus:border-teal-DEFAULT"
          />
          <button className="w-full rounded-lg bg-teal-DEFAULT py-3 text-sm font-semibold text-background transition-colors hover:bg-teal-hover">
            进入后台
          </button>
        </form>
      </div>
    </main>
  )
}
