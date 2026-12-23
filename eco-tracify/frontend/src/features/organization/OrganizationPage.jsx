import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth.js'
import {
  addOrgEmployee,
  adminCreateOrganization,
  adminListOrganizations,
  adminListUsers,
  adminToggleOrganizationStatus,
  adminToggleUserStatus,
  getMyOrganization,
  getOrgEmployeeOverview,
  removeOrgEmployee,
} from '../../services/ecotrackifyService.js'
import { AlertBanner } from '../../components/ui/AlertBanner.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Icon } from '../../components/ui/Icon.jsx'
import { getCategoryLabel, getDifficultyBadgeClass, getTimeframeLabel } from '../goals/goalCatalog.js'

function SuperAdminView() {
  const { token } = useAuth()
  const [orgs, setOrgs] = useState([])
  const [superAdmins, setSuperAdmins] = useState([])
  const [accounts, setAccounts] = useState([])
  const [activeTab, setActiveTab] = useState('organizations')
  const [accountQuery, setAccountQuery] = useState('')
  const [name, setName] = useState('')
  const [adminEmail, setAdminEmail] = useState('')
  const [notice, setNotice] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [togglingId, setTogglingId] = useState(null)

  const loadData = useCallback(async () => {
    if (!token) return
    const [orgData, userData] = await Promise.all([
      adminListOrganizations(token),
      adminListUsers(token),
    ])
    setOrgs(orgData.organizations || [])
    setSuperAdmins(orgData.superAdmins || [])
    setAccounts(userData.accounts || [])
  }, [token])

  useEffect(() => {
    let active = true
    async function init() {
      if (!token) return
      try {
        const [orgData, userData] = await Promise.all([
          adminListOrganizations(token),
          adminListUsers(token),
        ])
        if (active) {
          setOrgs(orgData.organizations || [])
          setSuperAdmins(orgData.superAdmins || [])
          setAccounts(userData.accounts || [])
        }
      } catch {
        // Ignore initial error
      }
    }
    init()
    return () => {
      active = false
    }
  }, [token])

  async function handleCreateOrg(event) {
    event.preventDefault()
    setNotice(null)
    setSubmitting(true)
    try {
      const res = await adminCreateOrganization(token, { name, adminEmail })
      setNotice({ type: 'success', text: res.message })
      setName('')
      setAdminEmail('')
      await loadData()
    } catch (error) {
      setNotice({ type: 'error', text: error.message })
    } finally {
      setSubmitting(false)
    }
  }

  async function handleToggleOrgStatus(org) {
    setNotice(null)
    const nextActive = org.isActive === false
    setTogglingId(`org:${org.id}`)
    try {
      const res = await adminToggleOrganizationStatus(token, org.id, nextActive)
      setNotice({ type: 'success', text: res.message })
      await loadData()
    } catch (error) {
      setNotice({ type: 'error', text: error.message })
    } finally {
      setTogglingId(null)
    }
  }

  async function handleToggleAccountStatus(account) {
    setNotice(null)
    const nextActive = account.isActive === false
    setTogglingId(`user:${account.id}`)
    try {
      const res = await adminToggleUserStatus(token, account.id, nextActive)
      setNotice({ type: 'success', text: res.message })
      await loadData()
    } catch (error) {
      setNotice({ type: 'error', text: error.message })
    } finally {
      setTogglingId(null)
    }
  }

  const normalizedQuery = accountQuery.trim().toLowerCase()
  const filteredAccounts = normalizedQuery
    ? accounts.filter(
        (acc) =>
          acc.email.toLowerCase().includes(normalizedQuery) ||
          (acc.name || '').toLowerCase().includes(normalizedQuery) ||
          (acc.organizationName || '').toLowerCase().includes(normalizedQuery)
      )
    : accounts

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="eco-font-display text-[28px] font-semibold tracking-[-0.03em] text-[var(--eco-ink-900)]">
            Platform Administration
          </h1>
          <p className="text-[13px] text-[var(--eco-ink-500)]">
            Create tenant organizations, assign organization admins, and manage account or
            organization access. Employee goals and logs remain private to each organization’s
            admin.
          </p>
        </div>

        <div className="inline-flex rounded-[12px] border border-[var(--eco-border)] bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setActiveTab('organizations')}
            className={`cursor-pointer rounded-[9px] px-4 py-2 text-[12.5px] font-semibold transition-colors ${
              activeTab === 'organizations'
                ? 'bg-[var(--eco-forest-900)] text-white'
                : 'text-[var(--eco-ink-700)] hover:bg-[var(--eco-bg-canvas)]'
            }`}
          >
            Organizations ({orgs.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('accounts')}
            className={`cursor-pointer rounded-[9px] px-4 py-2 text-[12.5px] font-semibold transition-colors ${
              activeTab === 'accounts'
                ? 'bg-[var(--eco-forest-900)] text-white'
                : 'text-[var(--eco-ink-700)] hover:bg-[var(--eco-bg-canvas)]'
            }`}
          >
            User Accounts ({accounts.length})
          </button>
        </div>
      </div>

      {/* Super Admins Strip */}
      <div className="rounded-[18px] border border-[var(--eco-border)] bg-white p-5 shadow-[var(--eco-shadow-sm)]">
        <span className="text-[11px] font-bold tracking-[0.08em] text-[var(--eco-forest-700)] uppercase">
          Super Admins ({superAdmins.length})
        </span>
        <div className="mt-3 flex flex-wrap gap-2">
          {superAdmins.map((sa) => (
            <span
              key={sa.id}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--eco-success-border)] bg-[var(--eco-moss-100)] px-3.5 py-1.5 text-[12px] font-semibold text-[var(--eco-forest-900)]"
            >
              <Icon name="shield" size={13} />
              <span>{sa.email}</span>
            </span>
          ))}
        </div>
      </div>

      {notice && <AlertBanner type={notice.type} message={notice.text} />}

      {activeTab === 'organizations' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Create Organization Form */}
          <form
            onSubmit={handleCreateOrg}
            className="lg:col-span-4 h-fit rounded-[18px] border border-[var(--eco-border)] bg-white p-5.5 shadow-[var(--eco-shadow-sm)] space-y-4"
          >
            <h2 className="eco-font-display text-[16px] font-bold text-[var(--eco-ink-900)]">
              Create Organization
            </h2>

            <div className="space-y-1.5">
              <label className="block text-[11.5px] font-semibold text-[var(--eco-ink-700)]">
                Organization Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                placeholder="e.g. GreenTech Labs"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10.5 w-full rounded-[9px] border border-[var(--eco-border)] bg-[var(--eco-bg-canvas)] px-3 text-[13px] outline-none focus:border-[var(--eco-sage-400)] focus:bg-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11.5px] font-semibold text-[var(--eco-ink-700)]">
                Assign Org Admin Email
              </label>
              <input
                type="email"
                required
                placeholder="manager@greentech.com"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                className="h-10.5 w-full rounded-[9px] border border-[var(--eco-border)] bg-[var(--eco-bg-canvas)] px-3 text-[13px] outline-none focus:border-[var(--eco-sage-400)] focus:bg-white"
              />
            </div>

            <Button type="submit" loading={submitting} loadingText="Creating…">
              <Icon name="plus" size={16} />
              <span>Create Organization</span>
            </Button>
          </form>

          {/* Organizations List */}
          <div className="lg:col-span-8 space-y-3.5">
            {orgs.length === 0 ? (
              <div className="rounded-[18px] border border-dashed border-[var(--eco-border-strong)] bg-white p-12 text-center text-[13px] text-[var(--eco-ink-500)]">
                No organizations created yet.
              </div>
            ) : (
              orgs.map((org) => {
                const isOrgActive = org.isActive !== false
                const isBusy = togglingId === `org:${org.id}`
                return (
                  <div
                    key={org.id}
                    className={`flex flex-wrap items-center justify-between gap-4 rounded-[16px] border p-5 shadow-[var(--eco-shadow-sm)] ${
                      isOrgActive
                        ? 'border-[var(--eco-border)] bg-white'
                        : 'border-[var(--eco-error-border)] bg-[var(--eco-error-bg)]/30'
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="eco-font-display text-[17px] font-bold text-[var(--eco-ink-900)]">
                          {org.name}
                        </h3>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                            isOrgActive
                              ? 'bg-[var(--eco-moss-100)] text-[var(--eco-forest-700)]'
                              : 'bg-[var(--eco-error-bg)] text-[var(--eco-error-text)]'
                          }`}
                        >
                          {isOrgActive ? 'Active' : 'Deactivated'}
                        </span>
                      </div>
                      <p className="mt-1 text-[12.5px] text-[var(--eco-ink-500)]">
                        Admin: <strong className="text-[var(--eco-ink-800)]">{org.adminEmail}</strong>{' '}
                        <span
                          className={`ml-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            org.adminLinked
                              ? 'bg-[var(--eco-moss-100)] text-[var(--eco-forest-700)]'
                              : 'bg-[var(--eco-bg-subtle)] text-[var(--eco-ink-500)]'
                          }`}
                        >
                          {org.adminLinked ? 'Linked' : 'Pending signup'}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="rounded-[12px] border border-[var(--eco-border)] bg-[var(--eco-bg-canvas)] px-4 py-2 text-center">
                        <span className="eco-font-display block text-[18px] font-bold text-[var(--eco-ink-900)]">
                          {org.employeeCount}
                        </span>
                        <span className="text-[10px] font-semibold text-[var(--eco-ink-500)] uppercase">
                          Employees
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleOrgStatus(org)}
                        className={`cursor-pointer rounded-[10px] border px-3.5 py-2 text-[12px] font-semibold transition-colors disabled:opacity-50 ${
                          isOrgActive
                            ? 'border-[var(--eco-error-border)] bg-white text-[var(--eco-error-text)] hover:bg-[var(--eco-error-bg)]'
                            : 'border-[var(--eco-success-border)] bg-[var(--eco-moss-100)] text-[var(--eco-forest-900)] hover:bg-[var(--eco-moss-200)]'
                        }`}
                      >
                        {isBusy ? 'Updating…' : isOrgActive ? 'Deactivate' : 'Reactivate'}
                      </button>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-[18px] border border-[var(--eco-border)] bg-white p-4 shadow-[var(--eco-shadow-sm)]">
            <input
              type="search"
              placeholder="Search accounts by email, name, or organization…"
              value={accountQuery}
              onChange={(e) => setAccountQuery(e.target.value)}
              className="h-10.5 w-full sm:max-w-md rounded-[10px] border border-[var(--eco-border)] bg-[var(--eco-bg-canvas)] px-3.5 text-[13px] outline-none focus:border-[var(--eco-sage-400)] focus:bg-white"
            />
            <span className="text-[12px] text-[var(--eco-ink-500)]">
              Showing {filteredAccounts.length} of {accounts.length} accounts
            </span>
          </div>

          {filteredAccounts.length === 0 ? (
            <div className="rounded-[18px] border border-dashed border-[var(--eco-border-strong)] bg-white p-12 text-center text-[13px] text-[var(--eco-ink-500)]">
              No matching user accounts found.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredAccounts.map((acc) => {
                const isAccountActive = acc.isActive !== false
                const isBusy = togglingId === `user:${acc.id}`
                const roleLabel =
                  acc.role === 'org_admin'
                    ? 'Org Admin'
                    : acc.role === 'employee'
                      ? 'Employee'
                      : 'Member'

                return (
                  <div
                    key={acc.id}
                    className={`flex flex-wrap items-center justify-between gap-4 rounded-[16px] border p-4.5 shadow-[var(--eco-shadow-sm)] ${
                      isAccountActive
                        ? 'border-[var(--eco-border)] bg-white'
                        : 'border-[var(--eco-error-border)] bg-[var(--eco-error-bg)]/30'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="eco-font-display text-[15px] font-bold text-[var(--eco-ink-900)]">
                          {acc.name || acc.email.split('@')[0]}
                        </span>
                        <span className="rounded-full border border-[var(--eco-border)] bg-[var(--eco-bg-canvas)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--eco-ink-700)] uppercase">
                          {roleLabel}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                            isAccountActive
                              ? 'bg-[var(--eco-moss-100)] text-[var(--eco-forest-700)]'
                              : 'bg-[var(--eco-error-bg)] text-[var(--eco-error-text)]'
                          }`}
                        >
                          {isAccountActive ? 'Active' : 'Deactivated'}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[12.5px] text-[var(--eco-ink-500)]">
                        {acc.email}
                        {acc.organizationName ? ` · ${acc.organizationName}` : ''}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleAccountStatus(acc)}
                      className={`cursor-pointer rounded-[10px] border px-3.5 py-2 text-[12px] font-semibold transition-colors disabled:opacity-50 ${
                        isAccountActive
                          ? 'border-[var(--eco-error-border)] bg-white text-[var(--eco-error-text)] hover:bg-[var(--eco-error-bg)]'
                          : 'border-[var(--eco-success-border)] bg-[var(--eco-moss-100)] text-[var(--eco-forest-900)] hover:bg-[var(--eco-moss-200)]'
                      }`}
                    >
                      {isBusy ? 'Updating…' : isAccountActive ? 'Deactivate' : 'Reactivate'}
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function OrgAdminView() {
  const { token } = useAuth()
  const [org, setOrg] = useState(null)
  const [employees, setEmployees] = useState([])
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [selectedOverview, setSelectedOverview] = useState(null)
  const [loadingOverview, setLoadingOverview] = useState(false)
  const [notice, setNotice] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const loadOrg = useCallback(async () => {
    if (!token) return
    const data = await getMyOrganization(token)
    setOrg(data.organization)
    setEmployees(data.employees || [])
  }, [token])

  useEffect(() => {
    let active = true
    async function init() {
      if (!token) return
      try {
        const data = await getMyOrganization(token)
        if (active) {
          setOrg(data.organization)
          setEmployees(data.employees || [])
        }
      } catch {
        // Ignore initial error
      }
    }
    init()
    return () => {
      active = false
    }
  }, [token])

  async function handleAddEmployee(event) {
    event.preventDefault()
    setNotice(null)
    setSubmitting(true)
    try {
      const res = await addOrgEmployee(token, { email, name })
      setNotice({ type: 'success', text: res.message })
      setEmail('')
      setName('')
      await loadOrg()
    } catch (error) {
      setNotice({ type: 'error', text: error.message })
    } finally {
      setSubmitting(false)
    }
  }

  async function handleRemoveEmployee(employeeId) {
    setNotice(null)
    try {
      await removeOrgEmployee(token, employeeId)
      if (selectedOverview?.employee?.id === employeeId) {
        setSelectedOverview(null)
      }
      await loadOrg()
    } catch (error) {
      setNotice({ type: 'error', text: error.message })
    }
  }

  async function handleInspectEmployee(employeeId) {
    setLoadingOverview(true)
    try {
      const data = await getOrgEmployeeOverview(token, employeeId)
      setSelectedOverview(data)
    } catch (error) {
      setNotice({ type: 'error', text: error.message })
    } finally {
      setLoadingOverview(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-[10.5px] font-bold tracking-[0.12em] text-[var(--eco-forest-700)] uppercase">
            Organization Portal
          </span>
          <h1 className="eco-font-display text-[28px] font-semibold tracking-[-0.03em] text-[var(--eco-ink-900)]">
            {org?.name || 'Your Organization'}
          </h1>
          <p className="text-[13px] text-[var(--eco-ink-500)]">
            Add or remove employees directly and monitor each person’s carbon emissions and
            sustainability goals.
          </p>
        </div>

        <div className="rounded-[14px] border border-[var(--eco-border)] bg-white px-4 py-2 shadow-xs">
          <span className="block text-[9.5px] font-bold tracking-[0.08em] text-[var(--eco-ink-500)] uppercase">
            Team Members
          </span>
          <span className="eco-font-display text-[18px] font-bold text-[var(--eco-ink-900)]">
            {employees.length}
          </span>
        </div>
      </div>

      {/* Add Employee Directly */}
      <form
        onSubmit={handleAddEmployee}
        className="flex flex-col sm:flex-row gap-3 rounded-[18px] border border-[var(--eco-border)] bg-white p-4 shadow-[var(--eco-shadow-sm)]"
      >
        <input
          type="text"
          maxLength={80}
          placeholder="Employee name (optional)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="h-11 sm:w-52 rounded-[10px] border border-[var(--eco-border)] bg-[var(--eco-bg-canvas)] px-3.5 text-[13px] outline-none focus:border-[var(--eco-sage-400)] focus:bg-white"
        />
        <input
          type="email"
          required
          placeholder="Employee email (e.g. alex@company.com)"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="h-11 flex-1 rounded-[10px] border border-[var(--eco-border)] bg-[var(--eco-bg-canvas)] px-3.5 text-[13px] outline-none focus:border-[var(--eco-sage-400)] focus:bg-white"
        />
        <Button type="submit" loading={submitting} className="sm:!w-auto !h-11 sm:px-6">
          <Icon name="plus" size={16} />
          <span>Add Employee</span>
        </Button>
      </form>

      {notice && <AlertBanner type={notice.type} message={notice.text} />}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Employee Roster */}
        <div className="lg:col-span-5 space-y-3">
          <h2 className="eco-font-display text-[16px] font-bold text-[var(--eco-ink-900)]">
            Employees
          </h2>
          {employees.length === 0 ? (
            <div className="rounded-[18px] border border-dashed border-[var(--eco-border-strong)] bg-white p-8 text-center text-[13px] text-[var(--eco-ink-500)]">
              No employees added yet. Add someone by email above.
            </div>
          ) : (
            employees.map((emp) => {
              const isSelected = selectedOverview?.employee?.id === emp.id
              return (
                <div
                  key={emp.id}
                  className={`rounded-[16px] border p-4 shadow-[var(--eco-shadow-sm)] transition-colors ${
                    isSelected
                      ? 'border-[var(--eco-forest-700)] bg-[var(--eco-moss-100)]/50'
                      : 'border-[var(--eco-border)] bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate eco-font-display text-[14.5px] font-bold text-[var(--eco-ink-900)]">
                        {emp.name || emp.email.split('@')[0]}
                      </p>
                      <p className="truncate text-[12px] text-[var(--eco-ink-500)]">{emp.email}</p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${emp.email}`}
                      onClick={() => handleRemoveEmployee(emp.id)}
                      className="grid h-8 w-8 cursor-pointer place-items-center rounded-[8px] text-[var(--eco-error-text)] hover:bg-[var(--eco-error-bg)]"
                    >
                      <Icon name="trash" size={14} />
                    </button>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 text-[11.5px]">
                    <div className="rounded-[9px] bg-[var(--eco-bg-canvas)] px-3 py-1.5">
                      <span className="block text-[10px] text-[var(--eco-ink-500)]">Emissions</span>
                      <span className="font-bold text-[var(--eco-forest-800)]">
                        {emp.totalEmissionsKg} kg CO₂e
                      </span>
                    </div>
                    <div className="rounded-[9px] bg-[var(--eco-bg-canvas)] px-3 py-1.5">
                      <span className="block text-[10px] text-[var(--eco-ink-500)]">Goals</span>
                      <span className="font-bold text-[var(--eco-ink-900)]">
                        {emp.goalsCompleted} / {emp.goalsTotal} done
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleInspectEmployee(emp.id)}
                    className="mt-3 w-full cursor-pointer rounded-[8px] border border-[var(--eco-border)] bg-[var(--eco-bg-canvas)] py-1.5 text-[12px] font-semibold text-[var(--eco-forest-700)] hover:bg-white"
                  >
                    View Emissions &amp; Goals →
                  </button>
                </div>
              )
            })
          )}
        </div>

        {/* Selected Employee Inspector */}
        <div className="lg:col-span-7">
          {loadingOverview ? (
            <div className="rounded-[18px] border border-[var(--eco-border)] bg-white p-10 text-center text-[13px] text-[var(--eco-ink-500)]">
              Loading employee details…
            </div>
          ) : !selectedOverview ? (
            <div className="rounded-[18px] border border-dashed border-[var(--eco-border-strong)] bg-white p-12 text-center text-[13px] text-[var(--eco-ink-500)]">
              Select an employee on the left to inspect their carbon footprint logs and goals.
            </div>
          ) : (
            <div className="space-y-5 rounded-[18px] border border-[var(--eco-border)] bg-white p-6 shadow-[var(--eco-shadow-sm)]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--eco-border)] pb-4">
                <div>
                  <h3 className="eco-font-display text-[18px] font-bold text-[var(--eco-ink-900)]">
                    {selectedOverview.employee.name || selectedOverview.employee.email}
                  </h3>
                  <p className="text-[12px] text-[var(--eco-ink-500)]">
                    {selectedOverview.employee.email}
                  </p>
                </div>
                <div className="rounded-[12px] bg-[var(--eco-moss-100)] px-4 py-2 text-right">
                  <span className="block text-[9.5px] font-bold text-[var(--eco-forest-700)] uppercase">
                    Total Emissions
                  </span>
                  <span className="eco-font-display text-[20px] font-extrabold text-[var(--eco-forest-900)]">
                    {selectedOverview.emissionsSummary.total} kg CO₂e
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="rounded-[10px] bg-[var(--eco-bg-canvas)] p-3">
                  <span className="block text-[10px] text-[var(--eco-ink-500)] uppercase">
                    Travel
                  </span>
                  <span className="eco-font-display text-[15px] font-bold">
                    {selectedOverview.emissionsSummary.transportation} kg
                  </span>
                </div>
                <div className="rounded-[10px] bg-[var(--eco-bg-canvas)] p-3">
                  <span className="block text-[10px] text-[var(--eco-ink-500)] uppercase">
                    Home Energy
                  </span>
                  <span className="eco-font-display text-[15px] font-bold">
                    {selectedOverview.emissionsSummary.energy} kg
                  </span>
                </div>
                <div className="rounded-[10px] bg-[var(--eco-bg-canvas)] p-3">
                  <span className="block text-[10px] text-[var(--eco-ink-500)] uppercase">
                    Waste
                  </span>
                  <span className="eco-font-display text-[15px] font-bold">
                    {selectedOverview.emissionsSummary.waste} kg
                  </span>
                </div>
                <div className="rounded-[10px] bg-[var(--eco-bg-canvas)] p-3">
                  <span className="block text-[10px] text-[var(--eco-ink-500)] uppercase">
                    Others
                  </span>
                  <span className="eco-font-display text-[15px] font-bold">
                    {(selectedOverview.emissionsSummary.other ?? 0) +
                      (selectedOverview.emissionsSummary.food ?? 0)}{' '}
                    kg
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                <h4 className="eco-font-display text-[14px] font-bold text-[var(--eco-ink-900)]">
                  Sustainability Goals ({selectedOverview.goals.length})
                </h4>
                {selectedOverview.goals.length === 0 ? (
                  <p className="text-[12px] text-[var(--eco-ink-500)]">No goals set yet.</p>
                ) : (
                  selectedOverview.goals.map((g) => (
                    <div
                      key={g.id}
                      className="rounded-[12px] border border-[var(--eco-border)] bg-[var(--eco-bg-canvas)] p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[13px] font-semibold text-[var(--eco-ink-900)]">
                          {g.goal}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${getDifficultyBadgeClass(
                              g.difficulty
                            )}`}
                          >
                            {g.difficulty}
                          </span>
                          <span className="text-[11px] font-bold text-[var(--eco-forest-700)]">
                            {g.consumedPercent ?? 0}% used
                          </span>
                        </div>
                      </div>
                      <p className="mt-1 text-[11px] text-[var(--eco-ink-500)]">
                        {getCategoryLabel(g.category)} · {getTimeframeLabel(g.timeframe)} ·{' '}
                        {g.usedKg ?? 0} / {g.carbonLimitKg ?? 0} kg CO₂e
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export function OrganizationPage() {
  const { user } = useAuth()
  if (user?.role === 'super_admin') {
    return <SuperAdminView />
  }
  return <OrgAdminView />
}
