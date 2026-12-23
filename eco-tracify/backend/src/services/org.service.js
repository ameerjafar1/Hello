import crypto from 'node:crypto'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import Organization from '../models/Organization.js'
import User from '../models/User.js'
import CarbonFootprint from '../models/CarbonFootprint.js'
import SustainabilityGoal from '../models/SustainabilityGoal.js'
import { env } from '../config/env.js'
import { AppError } from '../utils/appError.js'
import { calculateActivityEmissions, roundMetric } from '../utils/carbonCalculator.js'
import { serializeCarbonFootprint } from './carbon.service.js'
import { serializeGoalWithUsage } from './goal.service.js'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function assertValidEmail(rawEmail, label = 'email') {
  const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : ''
  if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
    throw new AppError(`Please provide a valid ${label}.`, 400, 'VALIDATION_ERROR')
  }
  return email
}

/**
 * Super Admin: Create an organization and assign an org_admin email.
 */
export async function createOrganization(superAdminId, { name, adminEmail }) {
  const orgName = typeof name === 'string' ? name.trim() : ''
  if (orgName.length < 2 || orgName.length > 120) {
    throw new AppError('Organization name must be between 2 and 120 characters.', 400, 'VALIDATION_ERROR')
  }

  const normalizedAdminEmail = assertValidEmail(adminEmail, 'adminEmail')
  const nameNormalized = orgName.toLowerCase()

  const existing = await Organization.exists({ nameNormalized })
  if (existing) {
    throw new AppError('An organization with this name already exists.', 409, 'ORG_EXISTS')
  }

  const existingAdminUser = await User.findOne({ email: normalizedAdminEmail })

  const org = await Organization.create({
    name: orgName,
    nameNormalized,
    adminEmail: normalizedAdminEmail,
    adminUser: existingAdminUser ? existingAdminUser._id : null,
    createdBy: superAdminId,
  })

  if (existingAdminUser && existingAdminUser.role !== 'super_admin') {
    existingAdminUser.role = 'org_admin'
    existingAdminUser.organization = org._id
    await existingAdminUser.save({ validateBeforeSave: false })
  }

  return {
    message: 'Organization created and admin assigned.',
    organization: {
      id: String(org._id),
      name: org.name,
      adminEmail: org.adminEmail,
      adminLinked: Boolean(existingAdminUser),
      isActive: org.isActive !== false,
      createdAt: org.createdAt,
    },
  }
}

/**
 * Super Admin: List all organizations and super admins (without exposing employee private goals/logs).
 */
export async function listOrganizationsForSuperAdmin() {
  const [orgs, superAdminUsers] = await Promise.all([
    Organization.find().sort({ createdAt: -1 }),
    User.find({
      $or: [{ role: 'super_admin' }, { email: { $in: env.superAdminEmails } }],
    }).select('name email createdAt'),
  ])

  const orgIds = orgs.map((o) => o._id)
  const employeeCounts = await User.aggregate([
    { $match: { organization: { $in: orgIds }, role: 'employee' } },
    { $group: { _id: '$organization', count: { $sum: 1 } } },
  ])

  const countMap = new Map(employeeCounts.map((c) => [String(c._id), c.count]))

  const superAdmins = superAdminUsers.map((u) => ({
    id: String(u._id),
    name: u.name || '',
    email: u.email,
  }))

  return {
    superAdmins,
    organizations: orgs.map((o) => ({
      id: String(o._id),
      name: o.name,
      adminEmail: o.adminEmail,
      adminLinked: Boolean(o.adminUser),
      isActive: o.isActive !== false,
      employeeCount: countMap.get(String(o._id)) || 0,
      createdAt: o.createdAt,
    })),
  }
}

/**
 * Super Admin: Activate or deactivate an organization.
 */
export async function setOrganizationStatus(orgId, isActive) {
  if (!mongoose.isValidObjectId(orgId)) {
    throw new AppError('Organization not found.', 404, 'NOT_FOUND')
  }
  if (typeof isActive !== 'boolean') {
    throw new AppError('isActive must be a boolean.', 400, 'VALIDATION_ERROR')
  }

  const org = await Organization.findByIdAndUpdate(
    orgId,
    { $set: { isActive } },
    { new: true }
  )
  if (!org) {
    throw new AppError('Organization not found.', 404, 'NOT_FOUND')
  }

  return {
    message: isActive
      ? `${org.name} has been reactivated.`
      : `${org.name} has been deactivated.`,
    organization: {
      id: String(org._id),
      name: org.name,
      adminEmail: org.adminEmail,
      adminLinked: Boolean(org.adminUser),
      isActive: org.isActive !== false,
      createdAt: org.createdAt,
    },
  }
}

/**
 * Super Admin: List all non-super-admin accounts so they can be activated/deactivated.
 */
export async function listAccountsForSuperAdmin() {
  const users = await User.find({
    role: { $ne: 'super_admin' },
    email: { $nin: env.superAdminEmails },
  })
    .populate('organization', 'name')
    .sort({ createdAt: -1 })
    .limit(100)

  return {
    accounts: users.map((u) => ({
      id: String(u._id),
      name: u.name || '',
      email: u.email,
      role: u.role || 'user',
      organizationName: u.organization?.name || null,
      isActive: u.isActive !== false,
      createdAt: u.createdAt,
    })),
  }
}

/**
 * Super Admin: Activate or deactivate a user account.
 */
export async function setUserAccountStatus(superAdminId, userId, isActive) {
  if (!mongoose.isValidObjectId(userId)) {
    throw new AppError('Account not found.', 404, 'NOT_FOUND')
  }
  if (typeof isActive !== 'boolean') {
    throw new AppError('isActive must be a boolean.', 400, 'VALIDATION_ERROR')
  }
  if (String(superAdminId) === String(userId)) {
    throw new AppError('You cannot deactivate your own Super Admin account.', 400, 'VALIDATION_ERROR')
  }

  const user = await User.findById(userId)
  if (!user) {
    throw new AppError('Account not found.', 404, 'NOT_FOUND')
  }
  if (user.role === 'super_admin' || env.superAdminEmails.includes(user.email)) {
    throw new AppError('Super Admin accounts cannot be deactivated.', 403, 'FORBIDDEN')
  }

  user.isActive = isActive
  await user.save({ validateBeforeSave: false })

  return {
    message: isActive
      ? `${user.email} has been reactivated.`
      : `${user.email} has been deactivated.`,
    account: {
      id: String(user._id),
      name: user.name || '',
      email: user.email,
      role: user.role || 'user',
      isActive: user.isActive !== false,
      createdAt: user.createdAt,
    },
  }
}

async function resolveAdminOrganization(adminUser) {
  const org =
    (adminUser.organizationId && (await Organization.findById(adminUser.organizationId))) ||
    (await Organization.findOne({ adminEmail: adminUser.email }))

  if (!org) {
    throw new AppError('No organization is assigned to your account.', 404, 'ORG_NOT_FOUND')
  }
  return org
}

/**
 * Org Admin: Get their organization and employees with goal completion & emission totals.
 */
export async function getManagedOrganization(adminUser) {
  const org = await resolveAdminOrganization(adminUser)
  const employees = await User.find({
    organization: org._id,
    role: 'employee',
  }).sort({ createdAt: -1 })

  const employeeSummaries = await Promise.all(
    employees.map(async (emp) => {
      const [goals, logs] = await Promise.all([
        SustainabilityGoal.find({ user: emp._id }),
        CarbonFootprint.find({ user: emp._id }),
      ])

      const goalsTotal = goals.length
      const goalsCompleted = goals.filter((g) => g.completed).length
      let totalEmissionsKg = 0
      for (const log of logs) {
        totalEmissionsKg += calculateActivityEmissions(log, env.emissionFactors).total
      }

      return {
        id: String(emp._id),
        name: emp.name || '',
        email: emp.email,
        goalsTotal,
        goalsCompleted,
        carbonRecords: logs.length,
        totalEmissionsKg: roundMetric(totalEmissionsKg),
        joinedAt: emp.createdAt,
      }
    })
  )

  return {
    organization: {
      id: String(org._id),
      name: org.name,
      adminEmail: org.adminEmail,
      createdAt: org.createdAt,
    },
    employees: employeeSummaries,
  }
}

/**
 * Org Admin: Directly add or invite an employee by email into the organization.
 */
export async function addEmployeeToOrganization(adminUser, { email, name }) {
  const org = await resolveAdminOrganization(adminUser)
  const empEmail = assertValidEmail(email, 'employee email')
  const empName = typeof name === 'string' ? name.trim().slice(0, 80) : ''

  if (empEmail === adminUser.email) {
    throw new AppError('You are already the admin of this organization.', 400, 'VALIDATION_ERROR')
  }

  if (env.superAdminEmails.includes(empEmail)) {
    throw new AppError('A Super Admin email cannot be added as an employee.', 409, 'ROLE_CONFLICT')
  }

  const isAssignedOrgAdmin = await Organization.exists({ adminEmail: empEmail })
  if (isAssignedOrgAdmin) {
    throw new AppError(
      'This email is already assigned as an organization admin.',
      409,
      'ROLE_CONFLICT'
    )
  }

  let employee = await User.findOne({ email: empEmail })

  if (employee) {
    if (employee.role === 'super_admin' || employee.role === 'org_admin') {
      throw new AppError(
        'This user is already an administrator and cannot be added as an employee.',
        409,
        'ROLE_CONFLICT'
      )
    }
    if (employee.organization && String(employee.organization) !== String(org._id)) {
      throw new AppError('This user already belongs to another organization.', 409, 'ORG_CONFLICT')
    }
    if (employee.organization && String(employee.organization) === String(org._id)) {
      throw new AppError(
        'This user is already an employee of your organization.',
        409,
        'DUPLICATE_EMPLOYEE'
      )
    }
    employee.role = 'employee'
    employee.organization = org._id
    if (empName && !employee.name) employee.name = empName
    await employee.save({ validateBeforeSave: false })
  } else {
    const tempPassword = `${crypto.randomBytes(12).toString('hex')}Aa1`
    const passwordHash = await bcrypt.hash(tempPassword, 12)
    employee = await User.create({
      name: empName,
      email: empEmail,
      role: 'employee',
      organization: org._id,
      passwordHash,
    })
  }

  return {
    message: `${empEmail} has been added to ${org.name}.`,
    employee: {
      id: String(employee._id),
      name: employee.name || '',
      email: employee.email,
      role: employee.role,
    },
  }
}

/**
 * Org Admin: Remove an employee from their organization.
 */
export async function removeEmployeeFromOrganization(adminUser, employeeId) {
  if (!mongoose.isValidObjectId(employeeId)) {
    throw new AppError('Employee not found.', 404, 'NOT_FOUND')
  }
  const org = await resolveAdminOrganization(adminUser)
  const employee = await User.findOne({
    _id: employeeId,
    organization: org._id,
    role: 'employee',
  })

  if (!employee) {
    throw new AppError('Employee not found in your organization.', 404, 'NOT_FOUND')
  }

  employee.role = 'user'
  employee.organization = null
  await employee.save({ validateBeforeSave: false })
}

/**
 * Org Admin: Inspect a specific employee's carbon footprint logs and sustainability goals.
 */
export async function getEmployeeOverview(adminUser, employeeId) {
  if (!mongoose.isValidObjectId(employeeId)) {
    throw new AppError('Employee not found.', 404, 'NOT_FOUND')
  }
  const org = await resolveAdminOrganization(adminUser)
  const employee = await User.findOne({
    _id: employeeId,
    organization: org._id,
    role: 'employee',
  })

  if (!employee) {
    throw new AppError('Employee not found in your organization.', 404, 'NOT_FOUND')
  }

  const [logs, goalDocs] = await Promise.all([
    CarbonFootprint.find({ user: employee._id }).sort({ createdAt: -1 }).limit(20),
    SustainabilityGoal.find({ user: employee._id }).sort({ createdAt: -1 }),
  ])

  const goals = await Promise.all(goalDocs.map((g) => serializeGoalWithUsage(employee._id, g)))
  const records = logs.map(serializeCarbonFootprint)

  const emissionsSummary = { transportation: 0, energy: 0, waste: 0, food: 0, other: 0, total: 0 }
  for (const r of records) {
    emissionsSummary.transportation += r.emissions.transportation
    emissionsSummary.energy += r.emissions.energy
    emissionsSummary.waste += r.emissions.waste
    emissionsSummary.food += r.emissions.food ?? 0
    emissionsSummary.other += r.emissions.other ?? 0
    emissionsSummary.total += r.emissions.total
  }

  return {
    employee: {
      id: String(employee._id),
      name: employee.name || '',
      email: employee.email,
    },
    emissionsSummary: {
      transportation: roundMetric(emissionsSummary.transportation),
      energy: roundMetric(emissionsSummary.energy),
      waste: roundMetric(emissionsSummary.waste),
      food: roundMetric(emissionsSummary.food),
      other: roundMetric(emissionsSummary.other),
      total: roundMetric(emissionsSummary.total),
    },
    records,
    goals,
  }
}
