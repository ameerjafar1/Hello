import { asyncHandler } from '../utils/asyncHandler.js'
import {
  addEmployeeToOrganization,
  createOrganization,
  getEmployeeOverview,
  getManagedOrganization,
  listAccountsForSuperAdmin,
  listOrganizationsForSuperAdmin,
  removeEmployeeFromOrganization,
  setOrganizationStatus,
  setUserAccountStatus,
} from '../services/org.service.js'

export const adminCreateOrg = asyncHandler(async (req, res) => {
  const result = await createOrganization(req.user.id, req.body || {})
  res.status(201).json(result)
})

export const adminListOrgs = asyncHandler(async (_req, res) => {
  const result = await listOrganizationsForSuperAdmin()
  res.status(200).json(result)
})

export const adminToggleOrgStatus = asyncHandler(async (req, res) => {
  const result = await setOrganizationStatus(req.params.orgId, req.body?.isActive)
  res.status(200).json(result)
})

export const adminListAccounts = asyncHandler(async (_req, res) => {
  const result = await listAccountsForSuperAdmin()
  res.status(200).json(result)
})

export const adminToggleAccountStatus = asyncHandler(async (req, res) => {
  const result = await setUserAccountStatus(req.user.id, req.params.userId, req.body?.isActive)
  res.status(200).json(result)
})

export const getMyOrg = asyncHandler(async (req, res) => {
  const result = await getManagedOrganization(req.user)
  res.status(200).json(result)
})

export const addEmployee = asyncHandler(async (req, res) => {
  const result = await addEmployeeToOrganization(req.user, req.body || {})
  res.status(201).json(result)
})

export const removeEmployee = asyncHandler(async (req, res) => {
  await removeEmployeeFromOrganization(req.user, req.params.employeeId)
  res.status(204).send()
})

export const employeeOverview = asyncHandler(async (req, res) => {
  const result = await getEmployeeOverview(req.user, req.params.employeeId)
  res.status(200).json(result)
})
