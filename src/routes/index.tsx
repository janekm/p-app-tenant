import { createFileRoute } from '@tanstack/react-router'
import { startTransition, useDeferredValue, useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery } from 'convex/react'
import {
  ArrowRight,
  Building2,
  ChevronRight,
  CircleHelp,
  Droplets,
  Flame,
  FlameKindling,
  HandHeart,
  House,
  LogOut,
  MessageCircle,
  ShieldAlert,
  Snowflake,
  Sparkles,
  Thermometer,
  UserRound,
  Wrench,
} from 'lucide-react'
import { api } from '../../convex/_generated/api'
import {
  awaabLabels,
  categoryDescriptions,
  categoryLabels,
  fullName,
  pipelineSteps,
  priorityLabels,
  reportCategories,
  statusLabels,
  wellbeingLabels,
} from '../../shared/domain'
import { authClient } from '~/lib/auth-client'
import { cn } from '~/lib/utils'
import { Avatar, AvatarFallback } from '~/components/ui/avatar'
import { Badge } from '~/components/ui/badge'
import { Button } from '~/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '~/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '~/components/ui/dropdown-menu'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '~/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '~/components/ui/tabs'
import { Textarea } from '~/components/ui/textarea'

export const Route = createFileRoute('/')({
  component: Home,
})

const categoryIcons = {
  wellbeing: HandHeart,
  awaab: ShieldAlert,
  condensation: Droplets,
  mould: Sparkles,
  cold: Snowflake,
  heating: FlameKindling,
  leaks: Thermometer,
  locks: House,
  fire: Flame,
  other: CircleHelp,
} as const

function Home() {
  const session = authClient.useSession()
  const viewer = useQuery(
    api.reports.viewer,
    session.data?.session ? {} : 'skip',
  )

  if (session.isPending) {
    return <LoadingScreen label="Checking your access" />
  }

  if (!session.data?.session) {
    return <AuthScreen />
  }

  if (!viewer) {
    return <LoadingScreen label="Loading your workspace" />
  }

  if (!viewer.ready) {
    return <OnboardingScreen viewer={viewer} />
  }

  return <Workspace viewer={viewer as any} />
}

function LoadingScreen({ label }: { label: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <Card className="panel-sheen max-w-md p-10 text-center">
        <div className="mx-auto mb-5 h-16 w-16 rounded-full bg-[var(--accent-soft)]" />
        <h1 className="font-display text-3xl">Civic Nest</h1>
        <p className="mt-3 text-sm text-[var(--muted-foreground)]">{label}</p>
      </Card>
    </main>
  )
}

function AuthScreen() {
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [signInEmail, setSignInEmail] = useState('')
  const [signInPassword, setSignInPassword] = useState('')
  const [signUpName, setSignUpName] = useState('')
  const [signUpEmail, setSignUpEmail] = useState('')
  const [signUpPassword, setSignUpPassword] = useState('')
  const [magicEmail, setMagicEmail] = useState('')
  const [busy, setBusy] = useState<'signin' | 'signup' | 'magic' | null>(null)

  async function handleSubmit(
    kind: 'signin' | 'signup' | 'magic',
    work: () => Promise<{ error?: { message?: string } | null }>,
  ) {
    setBusy(kind)
    setError(null)
    setMessage(null)
    try {
      const result = await work()
      if (result.error?.message) {
        setError(result.error.message)
        return
      }
      setMessage(
        kind === 'magic'
          ? 'If this account has a mobile number on file, the sign-in link is being sent by SMS.'
          : 'You are signed in. Completing your setup will open your workspace.',
      )
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong')
    } finally {
      setBusy(null)
    }
  }

  return (
    <main className="relative isolate min-h-screen overflow-hidden px-4 py-6 sm:px-6 lg:px-10">
      <div className="mx-auto grid min-h-[calc(100vh-3rem)] max-w-7xl gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <Card className="panel-sheen relative overflow-hidden bg-[linear-gradient(145deg,rgba(20,24,31,0.94),rgba(26,32,44,0.86))] p-8 text-white lg:p-12">
          <div className="absolute inset-x-0 top-0 h-32 bg-[radial-gradient(circle_at_top,rgba(240,106,42,0.42),transparent_70%)]" />
          <div className="relative flex h-full flex-col justify-between gap-10">
            <div>
              <Badge className="mb-6 w-fit bg-white/12 text-white" variant="neutral">
                Tenant wellbeing and repairs
              </Badge>
              <h1 className="max-w-3xl text-5xl leading-none tracking-[-0.05em] sm:text-6xl">
                A modern tenant hub for wellbeing, damp, cold and repairs.
              </h1>
              <p className="mt-6 max-w-2xl text-base text-white/70 sm:text-lg">
                Tenants can raise issues in minutes, see case status clearly and
                chat with the manager handling their report. Managers get an
                efficient triage view with status, unread conversations and
                assignment context in one place.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {reportCategories.slice(0, 6).map((category) => {
                const Icon = categoryIcons[category]
                return (
                  <div
                    className="rounded-[26px] border border-white/10 bg-white/6 p-4 backdrop-blur"
                    key={category}
                  >
                    <div className="flex items-center gap-3">
                      <div className="rounded-2xl bg-white/10 p-3">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-semibold">{categoryLabels[category]}</p>
                        <p className="mt-1 text-sm text-white/60">
                          {categoryDescriptions[category]}
                        </p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </Card>

        <Card className="panel-sheen self-stretch p-6 sm:p-8">
          <CardHeader className="p-0">
            <CardTitle className="text-3xl">Access the tenant app</CardTitle>
            <CardDescription>
              Password sign-in is always available. SMS magic links use the
              mobile number saved on the account.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0 pt-6">
            <Tabs defaultValue="signin">
              <TabsList>
                <TabsTrigger value="signin">Sign in</TabsTrigger>
                <TabsTrigger value="signup">Create account</TabsTrigger>
                <TabsTrigger value="magic">SMS link</TabsTrigger>
              </TabsList>

              <TabsContent value="signin">
                <form
                  className="space-y-4"
                  onSubmit={(event) => {
                    event.preventDefault()
                    void handleSubmit('signin', () =>
                      authClient.signIn.email({
                        email: signInEmail,
                        password: signInPassword,
                        callbackURL: '/',
                      }),
                    )
                  }}
                >
                  <Field label="Email">
                    <Input
                      required
                      type="email"
                      value={signInEmail}
                      onChange={(event) => setSignInEmail(event.target.value)}
                    />
                  </Field>
                  <Field label="Password">
                    <Input
                      required
                      type="password"
                      value={signInPassword}
                      onChange={(event) => setSignInPassword(event.target.value)}
                    />
                  </Field>
                  <Button className="w-full" disabled={busy !== null}>
                    {busy === 'signin' ? 'Signing in…' : 'Sign in'}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="signup">
                <form
                  className="space-y-4"
                  onSubmit={(event) => {
                    event.preventDefault()
                    void handleSubmit('signup', () =>
                      authClient.signUp.email({
                        name: signUpName,
                        email: signUpEmail,
                        password: signUpPassword,
                        callbackURL: '/',
                      }),
                    )
                  }}
                >
                  <Field label="Full name">
                    <Input
                      required
                      value={signUpName}
                      onChange={(event) => setSignUpName(event.target.value)}
                    />
                  </Field>
                  <Field label="Email">
                    <Input
                      required
                      type="email"
                      value={signUpEmail}
                      onChange={(event) => setSignUpEmail(event.target.value)}
                    />
                  </Field>
                  <Field label="Password">
                    <Input
                      required
                      type="password"
                      value={signUpPassword}
                      onChange={(event) => setSignUpPassword(event.target.value)}
                    />
                  </Field>
                  <Button className="w-full" disabled={busy !== null}>
                    {busy === 'signup' ? 'Creating account…' : 'Create account'}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="magic">
                <form
                  className="space-y-4"
                  onSubmit={(event) => {
                    event.preventDefault()
                    void handleSubmit('magic', () =>
                      authClient.signIn.magicLink({
                        email: magicEmail,
                        callbackURL: '/',
                      }),
                    )
                  }}
                >
                  <Field label="Email on the account">
                    <Input
                      required
                      type="email"
                      value={magicEmail}
                      onChange={(event) => setMagicEmail(event.target.value)}
                    />
                  </Field>
                  <p className="rounded-[22px] bg-[var(--accent-soft)] px-4 py-3 text-sm text-[var(--accent-deep)]">
                    The magic-link endpoint is configured to text the sign-in URL
                    through Twilio to the mobile number saved on the profile. If
                    Twilio env vars are not configured yet, the link falls back
                    to the server log for development.
                  </p>
                  <Button className="w-full" disabled={busy !== null}>
                    {busy === 'magic' ? 'Sending link…' : 'Text me a sign-in link'}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>

            {(error || message) && (
              <div
                className={cn(
                  'mt-5 rounded-[22px] px-4 py-3 text-sm',
                  error
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-emerald-100 text-emerald-700',
                )}
              >
                {error ?? message}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  )
}

function OnboardingScreen({
  viewer,
}: {
  viewer: any
}) {
  const setup = useMutation(api.reports.completeOnboarding)
  const [role, setRole] = useState<'tenant' | 'manager'>('tenant')
  const [firstName, setFirstName] = useState(viewer.authUser.name?.split(' ')[0] ?? '')
  const [lastName, setLastName] = useState(viewer.authUser.name?.split(' ').slice(1).join(' ') ?? '')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [vulnerableResident, setVulnerableResident] = useState(false)
  const [wellbeingNotes, setWellbeingNotes] = useState('')
  const [line1, setLine1] = useState('')
  const [line2, setLine2] = useState('')
  const [city, setCity] = useState('')
  const [postcode, setPostcode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await setup({
        role,
        firstName,
        lastName,
        phoneNumber,
        vulnerableResident,
        wellbeingNotes: wellbeingNotes || undefined,
        property:
          role === 'tenant'
            ? {
                line1,
                line2: line2 || undefined,
                city,
                postcode,
              }
            : undefined,
      })
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save your profile')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-8">
      <Card className="panel-sheen w-full max-w-4xl p-6 sm:p-8">
        <CardHeader className="p-0">
          <Badge className="mb-3 w-fit" variant="accent">
            First-time setup
          </Badge>
          <CardTitle className="text-4xl">Finish your workspace profile</CardTitle>
          <CardDescription>
            Add your role and contact details so managers can respond, triage
            wellbeing concerns and send SMS sign-in links.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0 pt-6">
          <form className="grid gap-6 lg:grid-cols-2" onSubmit={onSubmit}>
            <div className="space-y-4">
              <Field label="Role">
                <Select value={role} onValueChange={(value) => setRole(value as 'tenant' | 'manager')}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tenant">Tenant</SelectItem>
                    <SelectItem value="manager">Manager</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="First name">
                  <Input value={firstName} onChange={(event) => setFirstName(event.target.value)} required />
                </Field>
                <Field label="Last name">
                  <Input value={lastName} onChange={(event) => setLastName(event.target.value)} />
                </Field>
              </div>
              <Field label="Mobile number">
                <Input
                  required
                  placeholder="+44 7700 900000"
                  value={phoneNumber}
                  onChange={(event) => setPhoneNumber(event.target.value)}
                />
              </Field>
              <label className="flex items-start gap-3 rounded-[24px] border border-[var(--border)] bg-white/70 px-4 py-3 text-sm">
                <input
                  checked={vulnerableResident}
                  className="mt-1 h-4 w-4 rounded border-[var(--border)]"
                  onChange={(event) => setVulnerableResident(event.target.checked)}
                  type="checkbox"
                />
                <span>
                  <span className="block font-semibold">Vulnerable resident at property</span>
                  <span className="mt-1 block text-[var(--muted-foreground)]">
                    This helps managers prioritise support and communication.
                  </span>
                </span>
              </label>
              <Field label="Wellbeing notes">
                <Textarea
                  placeholder="Accessibility needs, health context or communication preferences."
                  value={wellbeingNotes}
                  onChange={(event) => setWellbeingNotes(event.target.value)}
                />
              </Field>
            </div>

            <div className="space-y-4">
              <Card className="rounded-[28px] bg-[var(--foreground)] p-6 text-white">
                <CardTitle className="text-2xl">Property setup</CardTitle>
                <CardDescription className="text-white/65">
                  Tenants should add the home they are reporting issues for.
                  Managers can skip this and start triaging immediately.
                </CardDescription>
              </Card>
              <Field label="Address line 1">
                <Input
                  disabled={role !== 'tenant'}
                  required={role === 'tenant'}
                  value={line1}
                  onChange={(event) => setLine1(event.target.value)}
                />
              </Field>
              <Field label="Address line 2">
                <Input
                  disabled={role !== 'tenant'}
                  value={line2}
                  onChange={(event) => setLine2(event.target.value)}
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Town or city">
                  <Input
                    disabled={role !== 'tenant'}
                    required={role === 'tenant'}
                    value={city}
                    onChange={(event) => setCity(event.target.value)}
                  />
                </Field>
                <Field label="Postcode">
                  <Input
                    disabled={role !== 'tenant'}
                    required={role === 'tenant'}
                    value={postcode}
                    onChange={(event) => setPostcode(event.target.value)}
                  />
                </Field>
              </div>
              {error && (
                <div className="rounded-[22px] bg-rose-100 px-4 py-3 text-sm text-rose-700">
                  {error}
                </div>
              )}
              <Button className="w-full" disabled={busy}>
                {busy ? 'Saving workspace…' : 'Enter workspace'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </main>
  )
}

function Workspace({
  viewer,
}: {
  viewer: {
    profile: {
      _id: string
      role: 'tenant' | 'manager'
      firstName: string
      lastName: string
      email: string
      phoneNumber: string | null
      vulnerableResident: boolean
      wellbeingNotes: string | null
    }
    property: { _id: string; label: string } | null
  }
}) {
  const dashboard = useQuery(api.reports.dashboard, {})

  if (!dashboard) {
    return <LoadingScreen label="Refreshing live report data" />
  }

  return (
    <main className="min-h-screen px-4 py-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <WorkspaceHeader viewer={viewer} />
        {dashboard.role === 'tenant' ? (
          <TenantWorkspace dashboard={dashboard} viewer={viewer} />
        ) : (
          <ManagerWorkspace dashboard={dashboard} viewer={viewer} />
        )}
      </div>
    </main>
  )
}

function WorkspaceHeader({
  viewer,
}: {
  viewer: {
    profile: {
      firstName: string
      lastName: string
      role: 'tenant' | 'manager'
      email: string
    }
    property: { label: string } | null
  }
}) {
  return (
    <Card className="panel-sheen mb-5 px-5 py-4 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-[22px] bg-[var(--foreground)] px-4 py-3 text-white">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--muted-foreground)]">
              Civic Nest
            </p>
            <h1 className="text-2xl">
              {viewer.profile.role === 'tenant'
                ? 'Tenant wellbeing and repair hub'
                : 'Manager triage dashboard'}
            </h1>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          {viewer.property && (
            <div className="hidden rounded-full bg-white/70 px-4 py-2 text-sm text-[var(--muted-foreground)] md:block">
              {viewer.property.label}
            </div>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-3 rounded-full bg-white/75 px-2 py-2 ring-1 ring-[var(--border)]">
                <Avatar>
                  <AvatarFallback>
                    {viewer.profile.firstName.slice(0, 1)}
                    {viewer.profile.lastName.slice(0, 1)}
                  </AvatarFallback>
                </Avatar>
                <div className="pr-2 text-left">
                  <p className="text-sm font-semibold">
                    {fullName(viewer.profile.firstName, viewer.profile.lastName)}
                  </p>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    {viewer.profile.role}
                  </p>
                </div>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => {
                  void authClient.signOut()
                }}
              >
                <LogOut className="mr-2 h-4 w-4" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </Card>
  )
}

function TenantWorkspace({
  dashboard,
  viewer,
}: {
  dashboard: any
  viewer: any
}) {
  const createReport = useMutation(api.reports.createReport)
  const openReport = useMutation(api.reports.openReport)
  const openWorkspaceChat = useMutation(api.reports.openWorkspaceChat)
  const sendWorkspaceMessage = useMutation(api.reports.sendWorkspaceMessage)
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null)
  const [chatReportContextId, setChatReportContextId] = useState<string | null>(null)
  const [chatOpen, setChatOpen] = useState(false)
  const [messageBody, setMessageBody] = useState('')
  const [form, setForm] = useState({
    category: 'wellbeing',
    room: '',
    title: '',
    description: '',
    wellbeingImpact: 'monitor',
    awaabRisk: 'none',
  })
  const details = useQuery(
    api.reports.reportDetails,
    selectedReportId ? { reportId: selectedReportId as any } : 'skip',
  )
  const chat = useQuery(api.reports.workspaceChat, {})

  useEffect(() => {
    if (!selectedReportId && dashboard.reports[0]) {
      setSelectedReportId(dashboard.reports[0]._id)
    }
  }, [dashboard.reports, selectedReportId])

  useEffect(() => {
    if (selectedReportId) {
      void openReport({ reportId: selectedReportId as any })
    }
  }, [openReport, selectedReportId])

  useEffect(() => {
    void openWorkspaceChat({})
  }, [openWorkspaceChat])

  const activeChatContext =
    dashboard.reports.find((report: any) => report._id === chatReportContextId) ?? null

  function openChat(reportId?: string) {
    if (reportId) {
      setChatReportContextId(reportId)
    }
    setChatOpen(true)
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[0.94fr_1.06fr]">
      <div className="space-y-5">
        <Card className="panel-sheen bg-[linear-gradient(145deg,rgba(255,247,240,0.95),rgba(255,255,255,0.88))] p-6">
          <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
            <div>
              <Badge className="mb-3 w-fit" variant="accent">
                Live overview
              </Badge>
              <h2 className="text-4xl leading-none tracking-[-0.05em]">
                Clear report tracking for every condition issue.
              </h2>
              <p className="mt-4 max-w-xl text-sm text-[var(--muted-foreground)]">
                Raise wellbeing, Awaab-related, condensation, mould, cold and
                heating issues. You can see who is handling your case and chat
                in the same thread.
              </p>
              {viewer.property && (
                <div className="mt-5 rounded-[22px] bg-white/70 px-4 py-3 text-sm text-[var(--muted-foreground)]">
                  <Building2 className="mr-2 inline h-4 w-4" />
                  {viewer.property.label}
                </div>
              )}
            </div>
            <div className="grid gap-3">
              <MetricCard label="Open cases" value={dashboard.summary.openCount} />
              <MetricCard label="Unread updates" value={dashboard.summary.unreadCount} tone="warning" />
              <MetricCard label="Urgent cases" value={dashboard.summary.urgentCount} tone="danger" />
            </div>
          </div>
        </Card>

        <Card className="panel-sheen p-6">
          <CardHeader className="p-0">
            <CardTitle className="text-3xl">Report a new issue</CardTitle>
            <CardDescription>
              Choose the category that best matches the condition in the home.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0 pt-6">
            <div className="grid gap-3 sm:grid-cols-2">
              {reportCategories.map((category) => {
                const Icon = categoryIcons[category]
                const active = form.category === category
                return (
                  <button
                    className={cn(
                      'rounded-[26px] border px-4 py-4 text-left transition',
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border)] bg-white/60 hover:bg-white',
                    )}
                    key={category}
                    onClick={() => setForm((current) => ({ ...current, category }))}
                    type="button"
                  >
                    <div className="flex items-start gap-3">
                      <div className="rounded-2xl bg-[var(--foreground)] p-3 text-white">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="font-semibold">{categoryLabels[category]}</p>
                        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                          {categoryDescriptions[category]}
                        </p>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Room or area">
                <Input
                  placeholder="Bedroom, bathroom, kitchen or communal hall"
                  value={form.room}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, room: event.target.value }))
                  }
                />
              </Field>
              <Field label="Case title">
                <Input
                  placeholder="Optional title"
                  value={form.title}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, title: event.target.value }))
                  }
                />
              </Field>
              <Field label="Wellbeing impact">
                <Select
                  value={form.wellbeingImpact}
                  onValueChange={(value) =>
                    setForm((current) => ({
                      ...current,
                      wellbeingImpact: value,
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(wellbeingLabels).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Awaab risk flag">
                <Select
                  value={form.awaabRisk}
                  onValueChange={(value) =>
                    setForm((current) => ({ ...current, awaabRisk: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(awaabLabels).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <div className="mt-4">
              <Field label="Describe what is happening">
                <Textarea
                  placeholder="What can you see, smell, hear or feel? When did it start? How is it affecting you?"
                  value={form.description}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                />
              </Field>
            </div>

            <Button
              className="mt-5"
              onClick={() => {
                void createReport({
                  category: form.category as any,
                  room: form.room || undefined,
                  title: form.title || undefined,
                  description: form.description,
                  wellbeingImpact: form.wellbeingImpact as any,
                  awaabRisk: form.awaabRisk as any,
                }).then((reportId) => {
                  setForm({
                    category: 'wellbeing',
                    room: '',
                    title: '',
                    description: '',
                    wellbeingImpact: 'monitor',
                    awaabRisk: 'none',
                  })
                  startTransition(() => setSelectedReportId(reportId as string))
                })
              }}
              disabled={!form.description.trim()}
            >
              Raise report
              <ArrowRight className="h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-5">
        <Card className="panel-sheen p-6">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-3xl">Your reports</CardTitle>
              <CardDescription>
                Open a report to see status, next steps and chat.
              </CardDescription>
            </div>
            <Badge variant="accent">{dashboard.reports.length} total</Badge>
          </div>
          <div className="mt-5 grid gap-3">
            {dashboard.reports.length === 0 ? (
              <EmptyState
                icon={MessageCircle}
                title="No reports yet"
                description="Raise your first issue and it will appear here with live status updates."
              />
            ) : (
              dashboard.reports.map((report: any) => (
                <button
                  className={cn(
                    'rounded-[26px] border px-4 py-4 text-left transition',
                    selectedReportId === report._id
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border)] bg-white/65 hover:bg-white',
                  )}
                  key={report._id}
                  onClick={() => {
                    setChatReportContextId(null)
                    startTransition(() => setSelectedReportId(report._id))
                  }}
                  type="button"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{report.title}</p>
                      <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                        {report.propertyLabel}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      {renderPriorityBadge(report.priority)}
                      {report.unreadForTenant && <Badge variant="warning">Unread</Badge>}
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {renderStatusBadge(report.status)}
                    <Badge>{categoryLabels[report.category as keyof typeof categoryLabels]}</Badge>
                  </div>
                </button>
              ))
            )}
          </div>
        </Card>

        <ReportDetailCard
          details={details}
          emptyTitle="Select a report"
          emptyDescription="Choose one of your cases to see the pipeline, resident context and next steps."
          actionSlot={
            details && (
              <Button
                className="w-full sm:w-auto"
                onClick={() => openChat(details.report._id)}
                type="button"
              >
                <MessageCircle className="mr-2 h-4 w-4" />
                Open in workspace chat
              </Button>
            )
          }
        />
      </div>

      <WorkspaceChatCard
        chat={chat}
        emptyDescription="Messages with your housing team live here. New issues appear as context cards in the same stream."
        launcherUnread={Boolean(chat?.unread)}
        messageBody={messageBody}
        messageContext={activeChatContext}
        onClearContext={() => setChatReportContextId(null)}
        onMessageBodyChange={setMessageBody}
        onOpenChange={setChatOpen}
        onSelectReport={(reportId) => {
          startTransition(() => setSelectedReportId(reportId))
        }}
        onSendMessage={(body) => {
          void sendWorkspaceMessage({
            body,
            reportId: (chatReportContextId as any) || undefined,
          }).then(() => {
            setMessageBody('')
          })
        }}
        open={chatOpen}
      />
    </div>
  )
}

function ManagerWorkspace({
  dashboard,
  viewer,
}: {
  dashboard: any
  viewer: any
}) {
  const openReport = useMutation(api.reports.openReport)
  const claimReport = useMutation(api.reports.claimReport)
  const updateWorkflow = useMutation(api.reports.updateWorkflow)
  const openWorkspaceChat = useMutation(api.reports.openWorkspaceChat)
  const sendWorkspaceMessage = useMutation(api.reports.sendWorkspaceMessage)
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null)
  const [selectedChatTenantId, setSelectedChatTenantId] = useState<string | null>(null)
  const [chatReportContextId, setChatReportContextId] = useState<string | null>(null)
  const [chatOpen, setChatOpen] = useState(false)
  const [managerView, setManagerView] = useState<'overview' | 'cases' | 'threads'>(
    'overview',
  )
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [messageBody, setMessageBody] = useState('')
  const deferredSearch = useDeferredValue(search)
  const details = useQuery(
    api.reports.reportDetails,
    selectedReportId ? { reportId: selectedReportId as any } : 'skip',
  )
  const chat = useQuery(
    api.reports.workspaceChat,
    selectedChatTenantId ? { tenantId: selectedChatTenantId as any } : 'skip',
  )

  useEffect(() => {
    if (!selectedReportId && dashboard.reports[0]) {
      setSelectedReportId(dashboard.reports[0]._id)
      setSelectedChatTenantId(dashboard.reports[0].tenantId)
    }
  }, [dashboard.reports, selectedReportId])

  useEffect(() => {
    if (!selectedChatTenantId && dashboard.conversations[0]) {
      setSelectedChatTenantId(dashboard.conversations[0].tenantId)
    }
  }, [dashboard.conversations, selectedChatTenantId])

  useEffect(() => {
    if (selectedReportId) {
      void openReport({ reportId: selectedReportId as any })
    }
  }, [openReport, selectedReportId])

  useEffect(() => {
    if (selectedChatTenantId) {
      void openWorkspaceChat({ tenantId: selectedChatTenantId as any })
    }
  }, [openWorkspaceChat, selectedChatTenantId])

  const filteredReports = useMemo(() => {
    return dashboard.reports.filter((report: any) => {
      const matchesSearch = `${report.title} ${report.tenantName} ${report.propertyLabel}`
        .toLowerCase()
        .includes(deferredSearch.toLowerCase())
      const matchesStatus = statusFilter === 'all' || report.status === statusFilter
      const matchesPriority =
        priorityFilter === 'all' || report.priority === priorityFilter
      return matchesSearch && matchesStatus && matchesPriority
    })
  }, [dashboard.reports, deferredSearch, priorityFilter, statusFilter])

  const selectedConversation =
    dashboard.conversations.find(
      (conversation: any) => conversation.tenantId === selectedChatTenantId,
    ) ?? null

  const selectedConversationReports = dashboard.reports.filter(
    (report: any) => report.tenantId === selectedChatTenantId,
  )

  return (
    <div className="grid gap-5 xl:grid-cols-[224px_1fr]">
      <aside>
        <div className="sticky top-4 space-y-3">
          <nav className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--panel)] backdrop-blur-sm">
            <div className="border-b border-[var(--border)] px-4 py-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[var(--muted-foreground)]">
                Workspace
              </p>
            </div>
            <div className="p-1.5">
              {[
                { id: 'overview', label: 'Overview', count: dashboard.summary.incoming },
                { id: 'cases', label: 'Cases', count: filteredReports.length },
                { id: 'threads', label: 'Threads', count: dashboard.conversations.length },
              ].map((item) => (
                <button
                  className={cn(
                    'flex w-full items-center justify-between rounded-xl px-3 py-2 text-[13px] font-medium transition-all',
                    managerView === item.id
                      ? 'bg-[var(--foreground)] text-white shadow-sm'
                      : 'text-[var(--muted-foreground)] hover:bg-white/80 hover:text-[var(--foreground)]',
                  )}
                  key={item.id}
                  onClick={() => setManagerView(item.id as 'overview' | 'cases' | 'threads')}
                  type="button"
                >
                  <span>{item.label}</span>
                  <span
                    className={cn(
                      'min-w-[1.25rem] rounded-md px-1.5 py-0.5 text-center text-[11px] tabular-nums',
                      managerView === item.id
                        ? 'bg-white/15 text-white/80'
                        : 'text-[var(--muted-foreground)]',
                    )}
                  >
                    {item.count}
                  </span>
                </button>
              ))}
            </div>
          </nav>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-rose-200/60 bg-rose-50/50 px-3 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-rose-500/80">
                Urgent
              </p>
              <p className="mt-0.5 font-display text-xl tabular-nums text-rose-600">
                {dashboard.summary.urgent}
              </p>
            </div>
            <div className="rounded-xl border border-amber-200/60 bg-amber-50/50 px-3 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-500/80">
                Unread
              </p>
              <p className="mt-0.5 font-display text-xl tabular-nums text-amber-600">
                {dashboard.summary.needsResponse}
              </p>
            </div>
          </div>
        </div>
      </aside>

      <div className="space-y-5">
        {managerView === 'overview' && (
          <ManagerOverviewDashboard
            conversations={dashboard.conversations}
            reports={dashboard.reports}
            summary={dashboard.summary}
            onOpenReport={(reportId, tenantId) => {
              setManagerView('cases')
              setSelectedChatTenantId(tenantId)
              startTransition(() => setSelectedReportId(reportId))
            }}
            onOpenThread={(tenantId) => {
              const nextReport = dashboard.reports.find(
                (report: any) => report.tenantId === tenantId,
              )
              setManagerView('threads')
              setSelectedChatTenantId(tenantId)
              if (nextReport) {
                startTransition(() => setSelectedReportId(nextReport._id))
              }
            }}
          />
        )}

        {managerView === 'cases' && (
          <div className="grid gap-5 xl:grid-cols-[0.72fr_1.28fr]">
            <div className="space-y-3">
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-4 backdrop-blur-sm">
                <div className="grid gap-3">
                  <Input
                    placeholder="Search tenant, property or issue…"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All statuses</SelectItem>
                        {Object.entries(statusLabels).map(([value, label]) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All priorities</SelectItem>
                        {Object.entries(priorityLabels).map(([value, label]) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--panel)] backdrop-blur-sm">
                <div className="max-h-[calc(100vh-16rem)] divide-y divide-[var(--border)] overflow-y-auto">
                  {filteredReports.map((report: any) => (
                    <button
                      className={cn(
                        'group flex w-full items-center gap-3 px-4 py-3 text-left transition',
                        selectedReportId === report._id
                          ? 'bg-[var(--accent-soft)]'
                          : 'hover:bg-white/60',
                      )}
                      key={report._id}
                      onClick={() => {
                        setSelectedChatTenantId(report.tenantId)
                        setChatReportContextId(null)
                        startTransition(() => setSelectedReportId(report._id))
                      }}
                      type="button"
                    >
                      <div
                        className={cn(
                          'h-10 w-[3px] flex-none rounded-full',
                          report.priority === 'emergency'
                            ? 'bg-rose-500'
                            : report.priority === 'urgent'
                              ? 'bg-amber-500'
                              : report.priority === 'priority'
                                ? 'bg-amber-300'
                                : 'bg-transparent',
                        )}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-semibold">{report.title}</p>
                          {report.unreadForManagers && (
                            <span className="h-1.5 w-1.5 flex-none rounded-full bg-amber-500" />
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[var(--muted-foreground)]">
                          {report.tenantName} &middot; {report.propertyLabel}
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {renderStatusBadge(report.status)}
                          {renderPriorityBadge(report.priority)}
                        </div>
                      </div>
                      <ChevronRight className="h-3.5 w-3.5 flex-none text-[var(--muted-foreground)] opacity-0 transition group-hover:opacity-100" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <ReportDetailCard
              details={details}
              emptyTitle="Select a case"
              emptyDescription="Pick a report from the list to review resident context and update the pipeline."
              actionSlot={
                details && (
                  <div className="grid gap-3 rounded-[24px] border border-[var(--border)] bg-white/70 p-4 md:grid-cols-2">
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setChatReportContextId(details.report._id)
                        setChatOpen(true)
                      }}
                      type="button"
                    >
                      <MessageCircle className="mr-2 h-4 w-4" />
                      Open in workspace chat
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => {
                        void claimReport({ reportId: details.report._id })
                      }}
                    >
                      Claim case
                    </Button>
                    <Button
                      onClick={() => {
                        void updateWorkflow({
                          reportId: details.report._id,
                          status: 'in_progress',
                          priority: details.report.priority,
                          assignedManagerId: viewer.profile._id,
                          assignedFieldAgentName:
                            details.report.assignedFieldAgentName ?? undefined,
                        })
                      }}
                    >
                      Move to in progress
                    </Button>
                    <WorkflowControls
                      details={details}
                      managers={dashboard.managers}
                      onSave={(payload) => {
                        void updateWorkflow({
                          reportId: details.report._id,
                          ...(payload as any),
                        })
                      }}
                    />
                  </div>
                )
              }
            />
          </div>
        )}

        {managerView === 'threads' && (
          <ManagerThreadsDashboard
            chat={chat}
            conversations={dashboard.conversations}
            reports={selectedConversationReports}
            selectedTenantId={selectedChatTenantId}
            onOpenFloating={() => setChatOpen(true)}
            onSelectConversation={(tenantId) => {
              const nextReport = dashboard.reports.find(
                (report: any) => report.tenantId === tenantId,
              )
              setSelectedChatTenantId(tenantId)
              setChatReportContextId(null)
              if (nextReport) {
                startTransition(() => setSelectedReportId(nextReport._id))
              }
            }}
            onSelectReport={(reportId) => {
              const report = dashboard.reports.find((item: any) => item._id === reportId)
              if (report) {
                setSelectedChatTenantId(report.tenantId)
                startTransition(() => setSelectedReportId(reportId))
              }
            }}
            selectedConversation={selectedConversation}
          />
        )}
      </div>

      <WorkspaceChatCard
        chat={chat}
        conversations={dashboard.conversations}
        emptyDescription="Choose a tenant conversation to handle app-wide messages and issue context cards."
        launcherUnread={dashboard.conversations.some((conversation: any) => conversation.unread)}
        messageBody={messageBody}
        messageContext={
          dashboard.reports.find((report: any) => report._id === chatReportContextId) ??
          null
        }
        onClearContext={() => setChatReportContextId(null)}
        onMessageBodyChange={setMessageBody}
        onOpenChange={setChatOpen}
        onSelectConversation={(tenantId) => {
          const nextReport = dashboard.reports.find(
            (report: any) => report.tenantId === tenantId,
          )
          setSelectedChatTenantId(tenantId)
          setChatReportContextId(null)
          if (nextReport) {
            startTransition(() => setSelectedReportId(nextReport._id))
          }
        }}
        onSelectReport={(reportId) => {
          const report = dashboard.reports.find((item: any) => item._id === reportId)
          if (report) {
            setSelectedChatTenantId(report.tenantId)
            startTransition(() => setSelectedReportId(reportId))
          }
        }}
        onSendMessage={(body) => {
          if (!selectedChatTenantId) return
          void sendWorkspaceMessage({
            tenantId: selectedChatTenantId as any,
            reportId: (chatReportContextId as any) || undefined,
            body,
          }).then(() => {
            setMessageBody('')
          })
        }}
        open={chatOpen}
        selectedTenantId={selectedChatTenantId}
      />
    </div>
  )
}

function ManagerOverviewDashboard({
  summary,
  reports,
  conversations,
  onOpenReport,
  onOpenThread,
}: {
  summary: {
    incoming: number
    needsResponse: number
    urgent: number
    assignedToMe: number
  }
  reports: Array<any>
  conversations: Array<any>
  onOpenReport: (reportId: string, tenantId: string) => void
  onOpenThread: (tenantId: string) => void
}) {
  const urgentReports = reports.filter((report) =>
    ['urgent', 'emergency'].includes(report.priority),
  )
  const unreadThreads = conversations.filter((conversation) => conversation.unread)

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Incoming" value={summary.incoming} />
        <MetricCard label="Needs response" value={summary.needsResponse} tone="warning" />
        <MetricCard label="Urgent" value={summary.urgent} tone="danger" />
        <MetricCard label="Assigned to you" value={summary.assignedToMe} tone="accent" />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--panel)] backdrop-blur-sm">
          <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3.5">
            <h3 className="text-sm font-semibold tracking-[-0.01em]">Priority cases</h3>
            <span className="rounded-full bg-rose-100 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-rose-600">
              {urgentReports.length} urgent
            </span>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {(urgentReports.length > 0 ? urgentReports : reports.slice(0, 5)).map(
              (report) => (
                <button
                  className="group flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-white/60"
                  key={report._id}
                  onClick={() => onOpenReport(report._id, report.tenantId)}
                  type="button"
                >
                  <div
                    className={cn(
                      'h-8 w-[3px] flex-none rounded-full',
                      report.priority === 'emergency'
                        ? 'bg-rose-500'
                        : report.priority === 'urgent'
                          ? 'bg-amber-500'
                          : report.priority === 'priority'
                            ? 'bg-amber-300'
                            : 'bg-[var(--border)]',
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{report.title}</p>
                    <p className="mt-0.5 truncate text-xs text-[var(--muted-foreground)]">
                      {report.tenantName} &middot;{' '}
                      {categoryLabels[report.category as keyof typeof categoryLabels]}
                    </p>
                  </div>
                  <div className="flex flex-none items-center gap-2">
                    {renderPriorityBadge(report.priority)}
                    <ChevronRight className="h-3.5 w-3.5 text-[var(--muted-foreground)] opacity-0 transition group-hover:opacity-100" />
                  </div>
                </button>
              ),
            )}
            {reports.length === 0 && (
              <div className="px-5 py-8 text-center text-sm text-[var(--muted-foreground)]">
                No cases to display
              </div>
            )}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--panel)] backdrop-blur-sm">
          <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3.5">
            <h3 className="text-sm font-semibold tracking-[-0.01em]">Active threads</h3>
            <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-semibold tabular-nums text-[var(--accent-deep)]">
              {conversations.length} open
            </span>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {(unreadThreads.length > 0 ? unreadThreads : conversations.slice(0, 5)).map(
              (conversation) => (
                <button
                  className="group flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-white/60"
                  key={conversation.tenantId}
                  onClick={() => onOpenThread(conversation.tenantId)}
                  type="button"
                >
                  <div
                    className={cn(
                      'h-8 w-[3px] flex-none rounded-full',
                      conversation.unread ? 'bg-amber-500' : 'bg-[var(--border)]',
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {conversation.tenantName}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[var(--muted-foreground)]">
                      {conversation.propertyLabel}
                    </p>
                    {conversation.lastMessagePreview && (
                      <p className="mt-1 truncate text-xs italic text-[var(--muted-foreground)]">
                        {conversation.lastMessagePreview}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-none items-center gap-2">
                    {conversation.unread && (
                      <span className="h-2 w-2 rounded-full bg-amber-500" />
                    )}
                    <ChevronRight className="h-3.5 w-3.5 text-[var(--muted-foreground)] opacity-0 transition group-hover:opacity-100" />
                  </div>
                </button>
              ),
            )}
            {conversations.length === 0 && (
              <div className="px-5 py-8 text-center text-sm text-[var(--muted-foreground)]">
                No active threads
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function ManagerThreadsDashboard({
  chat,
  conversations,
  reports,
  selectedConversation,
  selectedTenantId,
  onOpenFloating,
  onSelectConversation,
  onSelectReport,
}: {
  chat: any
  conversations: Array<any>
  reports: Array<any>
  selectedConversation: any
  selectedTenantId: string | null
  onOpenFloating: () => void
  onSelectConversation: (tenantId: string) => void
  onSelectReport: (reportId: string) => void
}) {
  return (
    <div className="grid gap-5 xl:grid-cols-[0.48fr_0.52fr]">
      <Card className="panel-sheen p-5">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-2xl">Thread inbox</CardTitle>
            <CardDescription>Manage multiple open conversations in parallel.</CardDescription>
          </div>
          <Badge variant="accent">{conversations.length} threads</Badge>
        </div>
        <div className="mt-4 max-h-[calc(100vh-16rem)] space-y-3 overflow-y-auto pr-1">
          {conversations.map((conversation) => (
            <button
              className={cn(
                'w-full rounded-[22px] border px-4 py-4 text-left transition',
                selectedTenantId === conversation.tenantId
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                  : 'border-[var(--border)] bg-white/70 hover:bg-white',
              )}
              key={conversation.tenantId}
              onClick={() => onSelectConversation(conversation.tenantId)}
              type="button"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{conversation.tenantName}</p>
                  <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                    {conversation.propertyLabel}
                  </p>
                  {conversation.lastMessagePreview && (
                    <p className="mt-2 line-clamp-2 text-sm text-[var(--muted-foreground)]">
                      {conversation.lastMessagePreview}
                    </p>
                  )}
                </div>
                <div className="flex flex-col items-end gap-2">
                  <Badge variant="neutral">{conversation.reportCount} reports</Badge>
                  {conversation.unread && <Badge variant="warning">Unread</Badge>}
                </div>
              </div>
            </button>
          ))}
        </div>
      </Card>

      <Card className="panel-sheen p-5">
        {!chat || !selectedConversation ? (
          <EmptyState
            icon={MessageCircle}
            title="Select a thread"
            description="Pick a tenant conversation to inspect the live stream or open it in the floating chat window."
          />
        ) : (
          <>
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="mb-2 flex flex-wrap gap-2">
                  <Badge variant="accent">Thread view</Badge>
                  {selectedConversation.unread && <Badge variant="warning">Unread</Badge>}
                </div>
                <h3 className="text-2xl font-semibold">{selectedConversation.tenantName}</h3>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                  {selectedConversation.propertyLabel}
                </p>
              </div>
              <Button onClick={onOpenFloating} type="button">
                <MessageCircle className="mr-2 h-4 w-4" />
                Open floating chat
              </Button>
            </div>

            <div className="mt-5 rounded-[24px] border border-[var(--border)] bg-white/70 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--muted-foreground)]">
                Linked cases
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {reports.map((report) => (
                  <button
                    className="rounded-full border border-[var(--border)] bg-white px-4 py-2 text-sm font-medium transition hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
                    key={report._id}
                    onClick={() => onSelectReport(report._id)}
                    type="button"
                  >
                    {report.title}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 max-h-[calc(100vh-22rem)] space-y-3 overflow-y-auto pr-1">
              {chat.messages.map((message: any) =>
                message.kind === 'report_context' && message.reportContext ? (
                  <button
                    className="w-full rounded-[24px] border border-[var(--border)] bg-white px-4 py-4 text-left transition hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
                    key={message._id}
                    onClick={() => onSelectReport(message.reportContext._id)}
                    type="button"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="neutral">Issue context</Badge>
                      <Badge>{message.reportContext.categoryLabel}</Badge>
                      {renderStatusBadge(message.reportContext.status)}
                    </div>
                    <p className="mt-3 font-semibold">{message.reportContext.title}</p>
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                      {message.reportContext.priorityLabel} · {formatDateTime(message.createdAt)}
                    </p>
                  </button>
                ) : (
                  <div
                    className={cn(
                      'max-w-[88%] rounded-[24px] px-4 py-3',
                      message.fromCurrentUser
                        ? 'ml-auto bg-[var(--foreground)] text-white'
                        : 'bg-[var(--accent-soft)] text-[var(--foreground)]',
                    )}
                    key={message._id}
                  >
                    <p className="text-sm font-semibold">{message.senderName}</p>
                    <p className="mt-1 text-sm leading-6">{message.body}</p>
                    <p
                      className={cn(
                        'mt-2 text-xs',
                        message.fromCurrentUser
                          ? 'text-white/65'
                          : 'text-[var(--muted-foreground)]',
                      )}
                    >
                      {formatDateTime(message.createdAt)}
                    </p>
                  </div>
                ),
              )}
            </div>
          </>
        )}
      </Card>
    </div>
  )
}

function WorkflowControls({
  details,
  managers,
  onSave,
}: {
  details: any
  managers: Array<{ _id: string; firstName: string; lastName: string }>
  onSave: (payload: {
    status: string
    priority: string
    assignedManagerId?: string
    assignedFieldAgentName?: string
  }) => void
}) {
  const [status, setStatus] = useState(details.report.status)
  const [priority, setPriority] = useState(details.report.priority)
  const [assignedManagerId, setAssignedManagerId] = useState(
    details.report.assignedManagerId ?? 'unassigned',
  )
  const [fieldAgent, setFieldAgent] = useState(details.report.assignedFieldAgentName ?? '')

  useEffect(() => {
    setStatus(details.report.status)
    setPriority(details.report.priority)
    setAssignedManagerId(details.report.assignedManagerId ?? 'unassigned')
    setFieldAgent(details.report.assignedFieldAgentName ?? '')
  }, [details])

  return (
    <>
      <Field className="md:col-span-1" label="Status">
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(statusLabels).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field className="md:col-span-1" label="Priority">
        <Select value={priority} onValueChange={setPriority}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(priorityLabels).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field className="md:col-span-1" label="Assigned manager">
        <Select value={assignedManagerId} onValueChange={setAssignedManagerId}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="unassigned">Unassigned</SelectItem>
            {managers.map((manager) => (
              <SelectItem key={manager._id} value={manager._id}>
                {manager.firstName} {manager.lastName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field className="md:col-span-1" label="Field agent">
        <Input
          placeholder="Diana Chu"
          value={fieldAgent}
          onChange={(event) => setFieldAgent(event.target.value)}
        />
      </Field>
      <div className="md:col-span-2">
        <Button
          className="w-full md:w-auto"
          onClick={() =>
            onSave({
              status,
              priority,
              assignedManagerId:
                assignedManagerId === 'unassigned' ? undefined : assignedManagerId,
              assignedFieldAgentName: fieldAgent || undefined,
            })
          }
          type="button"
        >
          Save workflow update
        </Button>
      </div>
    </>
  )
}

function ReportDetailCard({
  details,
  emptyTitle,
  emptyDescription,
  actionSlot,
}: {
  details: any
  emptyTitle: string
  emptyDescription: string
  actionSlot?: React.ReactNode
}) {
  if (!details) {
    return (
      <Card className="panel-sheen p-10">
        <EmptyState icon={ChevronRight} title={emptyTitle} description={emptyDescription} />
      </Card>
    )
  }

  const currentStep = pipelineSteps.indexOf(details.report.status)

  return (
    <Card className="panel-sheen p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="mb-3 flex flex-wrap gap-2">
            {renderStatusBadge(details.report.status)}
            {renderPriorityBadge(details.report.priority)}
            <Badge>{details.report.categoryLabel}</Badge>
          </div>
          <h2 className="text-3xl">{details.report.title}</h2>
          <p className="mt-3 max-w-3xl text-sm text-[var(--muted-foreground)]">
            {details.report.description}
          </p>
          <div className="mt-4 flex flex-wrap gap-4 text-sm text-[var(--muted-foreground)]">
            <span>
              <Building2 className="mr-2 inline h-4 w-4" />
              {details.property.label}
            </span>
            <span>
              <UserRound className="mr-2 inline h-4 w-4" />
              {details.tenant.name}
            </span>
            {details.report.assignedManagerName && (
              <span>
                <Wrench className="mr-2 inline h-4 w-4" />
                {details.report.assignedManagerName}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="status-track mt-6 rounded-[28px] p-4">
        <div className="grid gap-3 md:grid-cols-7">
          {pipelineSteps.map((step, index) => (
            <div
              className={cn(
                'rounded-[22px] px-3 py-3 text-center text-xs font-semibold uppercase tracking-[0.2em]',
                index <= currentStep
                  ? 'bg-[var(--foreground)] text-white'
                  : 'bg-white/70 text-[var(--muted-foreground)]',
              )}
              key={step}
            >
              {statusLabels[step]}
            </div>
          ))}
        </div>
      </div>

      {actionSlot && <div className="mt-6">{actionSlot}</div>}

      <Card className="mt-6 rounded-[28px] bg-white/70 p-5">
        <h3 className="text-xl">Case context</h3>
        <div className="mt-4 grid gap-5 xl:grid-cols-[0.72fr_1.28fr]">
          <div className="space-y-3 text-sm">
            <ContextRow label="Resident">{details.tenant.name}</ContextRow>
            <ContextRow label="Phone">{details.tenant.phoneNumber ?? 'Not set'}</ContextRow>
            <ContextRow label="Wellbeing">
              {details.tenant.vulnerableResident ? 'Vulnerable resident flagged' : 'No flag'}
            </ContextRow>
            <ContextRow label="Awaab flag">{details.report.awaabLabel}</ContextRow>
            <ContextRow label="Field agent">
              {details.report.assignedFieldAgentName ?? 'Not assigned'}
            </ContextRow>
            {details.tenant.wellbeingNotes && (
              <ContextRow label="Notes">{details.tenant.wellbeingNotes}</ContextRow>
            )}
          </div>
          <div>
            <h4 className="text-lg">Timeline</h4>
            <div className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1">
              {details.events.map((event: any) => (
                <div
                  className="rounded-[22px] border border-[var(--border)] bg-white px-4 py-3"
                  key={event._id}
                >
                  <p className="text-sm font-semibold">{event.summary}</p>
                  <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                    {event.actorName} · {formatDateTime(event.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>
    </Card>
  )
}

function WorkspaceChatCard({
  chat,
  conversations,
  emptyDescription,
  launcherUnread,
  messageBody,
  messageContext,
  onOpenChange,
  onSelectConversation,
  onClearContext,
  onMessageBodyChange,
  onSendMessage,
  onSelectReport,
  open,
  selectedTenantId,
}: {
  chat: any
  conversations?: Array<{
    tenantId: string
    tenantName: string
    propertyLabel: string
    reportCount: number
    unread: boolean
    lastMessagePreview: string | null
  }>
  emptyDescription: string
  launcherUnread: boolean
  messageBody: string
  messageContext: any
  onOpenChange: (open: boolean) => void
  onSelectConversation?: (tenantId: string) => void
  onClearContext: () => void
  onMessageBodyChange: (value: string) => void
  onSendMessage: (body: string) => void
  onSelectReport: (reportId: string) => void
  open: boolean
  selectedTenantId?: string | null
}) {
  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-4 z-50 sm:left-auto sm:right-6 sm:w-[420px]">
      {!open ? (
        <div className="flex justify-end">
          <Button
            className="pointer-events-auto h-14 rounded-full px-5 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.45)]"
            onClick={() => onOpenChange(true)}
            type="button"
          >
            <MessageCircle className="mr-2 h-5 w-5" />
            Chat
            {launcherUnread && <span className="ml-2 rounded-full bg-white/20 px-2 py-0.5 text-xs">New</span>}
          </Button>
        </div>
      ) : (
        <Card className="panel-sheen pointer-events-auto flex max-h-[78vh] flex-col overflow-hidden p-0 shadow-[0_30px_80px_-30px_rgba(15,23,42,0.55)]">
          <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] px-5 py-4">
            <div>
              <div className="mb-2 flex flex-wrap gap-2">
                <Badge variant="accent">Workspace chat</Badge>
                {launcherUnread && <Badge variant="warning">Unread</Badge>}
              </div>
              <h3 className="text-xl font-semibold">
                {chat ? chat.tenant.name : 'Select a conversation'}
              </h3>
              <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                {chat?.property?.label ?? emptyDescription}
              </p>
            </div>
            <Button onClick={() => onOpenChange(false)} type="button" variant="ghost">
              Close
            </Button>
          </div>

          {conversations && (
            <div className="border-b border-[var(--border)] px-4 py-3">
              <div className="max-h-36 space-y-2 overflow-y-auto pr-1">
                {conversations.map((conversation) => (
                  <button
                    className={cn(
                      'w-full rounded-[18px] border px-3 py-3 text-left transition',
                      selectedTenantId === conversation.tenantId
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border)] bg-white/70 hover:bg-white',
                    )}
                    key={conversation.tenantId}
                    onClick={() => onSelectConversation?.(conversation.tenantId)}
                    type="button"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">{conversation.tenantName}</p>
                        <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                          {conversation.propertyLabel}
                        </p>
                      </div>
                      {conversation.unread && <Badge variant="warning">Unread</Badge>}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {!chat ? (
              <EmptyState
                icon={MessageCircle}
                title="No conversation selected"
                description={emptyDescription}
              />
            ) : chat.messages.length === 0 ? (
              <EmptyState
                icon={MessageCircle}
                title="No chat activity yet"
                description={emptyDescription}
              />
            ) : (
              chat.messages.map((message: any) =>
                message.kind === 'report_context' && message.reportContext ? (
                  <button
                    className={cn(
                      'w-full rounded-[24px] border p-4 text-left transition',
                      messageContext?._id === message.reportContext._id
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border)] bg-white/80 hover:bg-white',
                    )}
                    key={message._id}
                    onClick={() => onSelectReport(message.reportContext._id)}
                    type="button"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="neutral">Issue context</Badge>
                      <Badge>{message.reportContext.categoryLabel}</Badge>
                      {renderStatusBadge(message.reportContext.status)}
                    </div>
                    <p className="mt-3 text-base font-semibold">{message.reportContext.title}</p>
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                      {message.reportContext.priorityLabel} · {formatDateTime(message.createdAt)}
                    </p>
                  </button>
                ) : (
                  <div
                    className={cn(
                      'max-w-[88%] rounded-[24px] px-4 py-3',
                      message.fromCurrentUser
                        ? 'ml-auto bg-[var(--foreground)] text-white'
                        : 'bg-[var(--accent-soft)] text-[var(--foreground)]',
                    )}
                    key={message._id}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold">{message.senderName}</p>
                      {message.reportContext && (
                        <button
                          className={cn(
                            'rounded-full px-3 py-1 text-xs font-semibold',
                            message.fromCurrentUser
                              ? 'bg-white/10 text-white'
                              : 'bg-white text-[var(--foreground)]',
                          )}
                          onClick={() => onSelectReport(message.reportContext._id)}
                          type="button"
                        >
                          {message.reportContext.title}
                        </button>
                      )}
                    </div>
                    <p className="mt-1 text-sm leading-6">{message.body}</p>
                    <p
                      className={cn(
                        'mt-2 text-xs',
                        message.fromCurrentUser
                          ? 'text-white/65'
                          : 'text-[var(--muted-foreground)]',
                      )}
                    >
                      {formatDateTime(message.createdAt)}
                    </p>
                  </div>
                ),
              )
            )}
          </div>

          <div className="flex-none border-t border-[var(--border)] bg-white/70 px-4 py-4">
            {messageContext && (
              <div className="mb-3 flex items-center justify-between gap-3 rounded-[20px] bg-[var(--accent-soft)] px-4 py-3 text-sm">
                <div>
                  <p className="font-semibold">Sending in context of {messageContext.title}</p>
                  <p className="text-[var(--muted-foreground)]">
                    This keeps the message in the app-wide thread while linking it to the issue.
                  </p>
                </div>
                <Button onClick={onClearContext} size="sm" type="button" variant="ghost">
                  Clear
                </Button>
              </div>
            )}
            <Textarea
              placeholder="Write a message"
              value={messageBody}
              onChange={(event) => onMessageBodyChange(event.target.value)}
            />
            <Button
              className="mt-3 w-full"
              disabled={!chat || !messageBody.trim()}
              onClick={() => onSendMessage(messageBody)}
              type="button"
            >
              Send message
            </Button>
          </div>
        </Card>
      )}
    </div>
  )
}

function MetricCard({
  label,
  value,
  tone = 'neutral',
}: {
  label: string
  value: number
  tone?: 'neutral' | 'warning' | 'danger' | 'accent'
}) {
  const borderColor =
    tone === 'danger'
      ? 'border-l-rose-500'
      : tone === 'warning'
        ? 'border-l-amber-500'
        : tone === 'accent'
          ? 'border-l-[var(--accent)]'
          : 'border-l-[var(--foreground)]/20'

  return (
    <div
      className={cn(
        'rounded-xl border border-[var(--border)] border-l-[3px] bg-[var(--panel)] px-4 py-3.5 backdrop-blur-sm',
        borderColor,
      )}
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--muted-foreground)]">
        {label}
      </p>
      <p className="mt-1.5 font-display text-3xl tabular-nums tracking-tight text-[var(--foreground)]">
        {value}
      </p>
    </div>
  )
}

function Field({
  label,
  children,
  className,
}: {
  label: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('space-y-2', className)}>
      <Label>{label}</Label>
      {children}
    </div>
  )
}

function ContextRow({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="grid grid-cols-[8rem_1fr] gap-3">
      <span className="text-[var(--muted-foreground)]">{label}</span>
      <span className="font-medium">{children}</span>
    </div>
  )
}

function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  description: string
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[28px] border border-dashed border-[var(--border)] bg-white/60 px-6 py-10 text-center">
      <div className="rounded-full bg-[var(--accent-soft)] p-4 text-[var(--accent-deep)]">
        <Icon className="h-6 w-6" />
      </div>
      <p className="mt-4 text-lg font-semibold">{title}</p>
      <p className="mt-2 max-w-md text-sm text-[var(--muted-foreground)]">
        {description}
      </p>
    </div>
  )
}

function renderStatusBadge(status: string) {
  if (['resolved', 'closed'].includes(status)) {
    return <Badge variant="success">{statusLabels[status as keyof typeof statusLabels]}</Badge>
  }
  if (['prioritised', 'assigned', 'in_progress'].includes(status)) {
    return <Badge variant="accent">{statusLabels[status as keyof typeof statusLabels]}</Badge>
  }
  return <Badge>{statusLabels[status as keyof typeof statusLabels]}</Badge>
}

function renderPriorityBadge(priority: string) {
  if (priority === 'emergency' || priority === 'urgent') {
    return <Badge variant="danger">{priorityLabels[priority as keyof typeof priorityLabels]}</Badge>
  }
  if (priority === 'priority') {
    return <Badge variant="warning">{priorityLabels[priority as keyof typeof priorityLabels]}</Badge>
  }
  return <Badge>{priorityLabels[priority as keyof typeof priorityLabels]}</Badge>
}

function formatDateTime(value: number) {
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}
