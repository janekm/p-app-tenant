// @ts-nocheck
import { ConvexError, v } from 'convex/values'
import {
  awaabLabels,
  buildReportTitle,
  categoryLabels,
  derivePriority,
  formatAddress,
  fullName,
  priorityLabels,
  splitName,
  statusLabels,
} from '../shared/domain'
import { mutation, query } from './_generated/server'
import { authComponent } from './auth'

function authUserId(authUser: any) {
  return String(authUser.userId ?? authUser._id)
}

async function getViewerContext(ctx: any) {
  const authUser = await authComponent.getAuthUser(ctx)
  const profile = await ctx.db
    .query('appUsers')
    .withIndex('by_auth_user_id', (q) => q.eq('authUserId', authUserId(authUser)))
    .unique()

  if (!profile) {
    throw new ConvexError('Profile not found')
  }

  return { authUser, profile }
}

async function getOptionalViewerContext(ctx: any) {
  const authUser = await authComponent.safeGetAuthUser(ctx)
  if (!authUser) {
    return null
  }

  const profile = await ctx.db
    .query('appUsers')
    .withIndex('by_auth_user_id', (q) => q.eq('authUserId', authUserId(authUser)))
    .unique()

  if (!profile) {
    return {
      authUser,
      profile: null,
    }
  }

  return { authUser, profile }
}

async function ensureProfileForAuthUser(ctx: any, authUser: any) {
  const existing = await ctx.db
    .query('appUsers')
    .withIndex('by_auth_user_id', (q) => q.eq('authUserId', authUserId(authUser)))
    .unique()

  if (existing) {
    return existing
  }

  const { firstName, lastName } = splitName(authUser.name)
  const now = Date.now()

  const profileId = await ctx.db.insert('appUsers', {
    authUserId: authUserId(authUser),
    email: String(authUser.email ?? '').toLowerCase(),
    firstName,
    lastName,
    phoneNumber: undefined,
    role: 'tenant',
    propertyId: undefined,
    vulnerableResident: false,
    wellbeingNotes: undefined,
    createdAt: now,
    updatedAt: now,
  })

  return await ctx.db.get(profileId)
}

async function assertCanAccessReport(ctx: any, reportId: any) {
  const { profile } = await getViewerContext(ctx)
  const report = await ctx.db.get(reportId)

  if (!report) {
    throw new ConvexError('Report not found')
  }

  if (profile.role === 'tenant' && report.tenantId !== profile._id) {
    throw new ConvexError('You cannot access this report')
  }

  return { report, profile }
}

async function getReportListItem(ctx: any, report: any) {
  const [tenant, property, manager] = await Promise.all([
    ctx.db.get(report.tenantId),
    ctx.db.get(report.propertyId),
    report.assignedManagerId ? ctx.db.get(report.assignedManagerId) : null,
  ])

  return {
    _id: report._id,
    tenantId: report.tenantId,
    category: report.category,
    title: report.title,
    description: report.description,
    status: report.status,
    priority: report.priority,
    room: report.room ?? null,
    createdAt: report.createdAt,
    updatedAt: report.updatedAt,
    lastMessageAt: report.lastMessageAt,
    unreadForTenant: report.unreadForTenant,
    unreadForManagers: report.unreadForManagers,
    awaabRisk: report.awaabRisk,
    wellbeingImpact: report.wellbeingImpact,
    tenantName: tenant ? fullName(tenant.firstName, tenant.lastName) : 'Unknown tenant',
    tenantVulnerability: tenant?.vulnerableResident ?? false,
    assignedManagerId: report.assignedManagerId ?? null,
    assignedManagerName: manager?.firstName ?? null,
    fieldAgentName: report.assignedFieldAgentName ?? null,
    propertyLabel: property
      ? formatAddress({
          line1: property.line1,
          line2: property.line2,
          city: property.city,
          postcode: property.postcode,
        })
      : '',
  }
}

async function addEvent(
  ctx: any,
  input: {
    reportId: any
    actorUserId?: any
    actorName: string
    actorRole: 'tenant' | 'manager' | 'system'
    type:
      | 'created'
      | 'status_changed'
      | 'priority_changed'
      | 'assigned'
      | 'field_agent'
      | 'opened'
    summary: string
  },
) {
  await ctx.db.insert('reportEvents', {
    ...input,
    createdAt: Date.now(),
  })
}

function formatPropertyLabel(property: any) {
  if (!property) {
    return ''
  }

  return formatAddress({
    line1: property.line1,
    line2: property.line2,
    city: property.city,
    postcode: property.postcode,
  })
}

async function addConversationMessage(
  ctx: any,
  input: {
    tenantId: any
    reportId?: any
    kind: 'text' | 'report_context'
    senderUserId?: any
    senderName: string
    senderRole: 'tenant' | 'manager' | 'system'
    body?: string
  },
) {
  await ctx.db.insert('conversationMessages', {
    ...input,
    createdAt: Date.now(),
  })
}

async function getConversationSummaries(
  ctx: any,
  viewerProfile: any,
  reports: Array<any>,
) {
  const tenantIds = [...new Set(reports.map((report) => String(report.tenantId)))]
  const summaries = await Promise.all(
    tenantIds.map(async (tenantId) => {
      const tenant = await ctx.db.get(tenantId as any)
      if (!tenant) {
        return null
      }

      const [property, latestMessage] = await Promise.all([
        tenant.propertyId ? ctx.db.get(tenant.propertyId) : null,
        ctx.db
          .query('conversationMessages')
          .withIndex('by_tenant_and_created', (q) => q.eq('tenantId', tenant._id))
          .order('desc')
          .first(),
      ])

      const tenantReports = reports.filter((report) => report.tenantId === tenant._id)
      const unread =
        latestMessage?.createdAt &&
        (viewerProfile.role === 'tenant'
          ? latestMessage.senderRole !== 'tenant' &&
            latestMessage.createdAt > (tenant.chatLastReadAtTenant ?? 0)
          : latestMessage.senderRole === 'tenant' &&
            latestMessage.createdAt > (tenant.chatLastReadAtManager ?? 0))

      return {
        tenantId: tenant._id,
        tenantName: fullName(tenant.firstName, tenant.lastName),
        propertyLabel: formatPropertyLabel(property),
        reportCount: tenantReports.length,
        unread: Boolean(unread),
        lastMessageAt: latestMessage?.createdAt ?? null,
        lastMessagePreview:
          latestMessage?.kind === 'report_context'
            ? `Context card: ${tenantReports[0]?.title ?? 'issue update'}`
            : latestMessage?.body ?? null,
      }
    }),
  )

  return summaries
    .filter(Boolean)
    .sort(
      (left: any, right: any) =>
        (right.lastMessageAt ?? 0) - (left.lastMessageAt ?? 0),
    )
}

async function getChatTenant(ctx: any, profile: any, tenantId?: any) {
  if (profile.role === 'tenant') {
    return profile
  }

  if (!tenantId) {
    throw new ConvexError('Tenant conversation not selected')
  }

  const tenant = await ctx.db.get(tenantId)
  if (!tenant || tenant.role !== 'tenant') {
    throw new ConvexError('Tenant not found')
  }

  return tenant
}

export const viewer = query({
  args: {},
  handler: async (ctx) => {
    const result = await getOptionalViewerContext(ctx)

    if (!result) {
      return { authenticated: false }
    }

    if (!result.profile) {
      return {
        authenticated: true,
        ready: false,
        authUser: {
          email: result.authUser.email,
          name: result.authUser.name,
        },
      }
    }

    const property = result.profile.propertyId
      ? await ctx.db.get(result.profile.propertyId)
      : null

    return {
      authenticated: true,
      ready: true,
      profile: {
        _id: result.profile._id,
        role: result.profile.role,
        firstName: result.profile.firstName,
        lastName: result.profile.lastName,
        email: result.profile.email,
        phoneNumber: result.profile.phoneNumber ?? null,
        vulnerableResident: result.profile.vulnerableResident,
        wellbeingNotes: result.profile.wellbeingNotes ?? null,
      },
      property: property
        ? {
            _id: property._id,
            label: formatPropertyLabel(property),
          }
        : null,
    }
  },
})

export const completeOnboarding = mutation({
  args: {
    role: v.union(v.literal('tenant'), v.literal('manager')),
    firstName: v.string(),
    lastName: v.optional(v.string()),
    phoneNumber: v.string(),
    vulnerableResident: v.boolean(),
    wellbeingNotes: v.optional(v.string()),
    property: v.optional(
      v.object({
        line1: v.string(),
        line2: v.optional(v.string()),
        city: v.string(),
        postcode: v.string(),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const authUser = await authComponent.getAuthUser(ctx)
    const existing = await ensureProfileForAuthUser(ctx, authUser)

    let propertyId = existing.propertyId
    const now = Date.now()

    if (args.role === 'tenant') {
      if (!args.property) {
        throw new ConvexError('Property details are required for tenants')
      }

      if (propertyId) {
        await ctx.db.patch(propertyId, {
          ...args.property,
          updatedAt: now,
        })
      } else {
        propertyId = await ctx.db.insert('properties', {
          ...args.property,
          createdAt: now,
          updatedAt: now,
        })
      }
    } else {
      propertyId = undefined
    }

    await ctx.db.patch(existing._id, {
      role: args.role,
      firstName: args.firstName.trim(),
      lastName: args.lastName?.trim() || '',
      phoneNumber: args.phoneNumber.trim(),
      vulnerableResident: args.vulnerableResident,
      wellbeingNotes: args.wellbeingNotes?.trim() || undefined,
      propertyId,
      updatedAt: now,
    })
  },
})

export const dashboard = query({
  args: {},
  handler: async (ctx) => {
    const { profile } = await getViewerContext(ctx)
    const reports =
      profile.role === 'tenant'
        ? await ctx.db
            .query('reports')
            .withIndex('by_tenant', (q) => q.eq('tenantId', profile._id))
            .order('desc')
            .collect()
        : await ctx.db.query('reports').order('desc').take(100)

    const list = await Promise.all(reports.map((report: any) => getReportListItem(ctx, report)))
    const managers = await ctx.db
      .query('appUsers')
      .withIndex('by_role', (q) => q.eq('role', 'manager'))
      .collect()
    const conversations = await getConversationSummaries(ctx, profile, reports)

    if (profile.role === 'tenant') {
      const tenantConversation = conversations[0] ?? null
      return {
        role: 'tenant',
        summary: {
          openCount: list.filter((report) => !['resolved', 'closed'].includes(report.status)).length,
          unreadCount: tenantConversation?.unread ? 1 : 0,
          urgentCount: list.filter((report) =>
            ['urgent', 'emergency'].includes(report.priority),
          ).length,
        },
        reports: list,
        conversations,
        managers: managers.map((manager) => ({
          _id: manager._id,
          firstName: manager.firstName,
          lastName: manager.lastName,
        })),
      }
    }

    return {
      role: 'manager',
      summary: {
        incoming: list.filter((report) => report.status === 'new').length,
        needsResponse: conversations.filter((conversation: any) => conversation.unread).length,
        urgent: list.filter((report) =>
          ['urgent', 'emergency'].includes(report.priority),
        ).length,
        assignedToMe: list.filter(
          (report) => report.assignedManagerId === profile._id,
        ).length,
      },
      reports: list,
      conversations,
      managers: managers.map((manager) => ({
        _id: manager._id,
        firstName: manager.firstName,
        lastName: manager.lastName,
      })),
    }
  },
})

export const reportDetails = query({
  args: {
    reportId: v.id('reports'),
  },
  handler: async (ctx, args) => {
    const { report, profile } = await assertCanAccessReport(ctx, args.reportId)
    const [tenant, property, assignedManager, events] = await Promise.all([
      ctx.db.get(report.tenantId),
      ctx.db.get(report.propertyId),
      report.assignedManagerId ? ctx.db.get(report.assignedManagerId) : null,
      ctx.db
        .query('reportEvents')
        .withIndex('by_report', (q) => q.eq('reportId', report._id))
        .collect(),
    ])

    if (!tenant || !property) {
      throw new ConvexError('Report context is incomplete')
    }

    return {
      report: {
        _id: report._id,
        category: report.category,
        categoryLabel: categoryLabels[report.category],
        title: report.title,
        description: report.description,
        room: report.room ?? null,
        status: report.status,
        statusLabel: statusLabels[report.status],
        priority: report.priority,
        priorityLabel: priorityLabels[report.priority],
        wellbeingImpact: report.wellbeingImpact,
        awaabRisk: report.awaabRisk,
        awaabLabel: awaabLabels[report.awaabRisk],
        assignedManagerId: report.assignedManagerId ?? null,
        assignedManagerName: assignedManager?.firstName ?? null,
        assignedFieldAgentName: report.assignedFieldAgentName ?? null,
        createdAt: report.createdAt,
        updatedAt: report.updatedAt,
      },
      tenant: {
        _id: tenant._id,
        name: fullName(tenant.firstName, tenant.lastName),
        phoneNumber: tenant.phoneNumber ?? null,
        vulnerableResident: tenant.vulnerableResident,
        wellbeingNotes: tenant.wellbeingNotes ?? null,
      },
      property: {
        _id: property._id,
        label: formatPropertyLabel(property),
      },
      events: events.map((event) => ({
        _id: event._id,
        summary: event.summary,
        actorName: event.actorName,
        actorRole: event.actorRole,
        type: event.type,
        createdAt: event.createdAt,
      })),
    }
  },
})

export const workspaceChat = query({
  args: {
    tenantId: v.optional(v.id('appUsers')),
  },
  handler: async (ctx, args) => {
    const { profile } = await getViewerContext(ctx)
    const tenant = await getChatTenant(ctx, profile, args.tenantId)
    const [property, messages] = await Promise.all([
      tenant.propertyId ? ctx.db.get(tenant.propertyId) : null,
      ctx.db
        .query('conversationMessages')
        .withIndex('by_tenant_and_created', (q) => q.eq('tenantId', tenant._id))
        .collect(),
    ])

    const reportIds = [...new Set(messages.map((message: any) => message.reportId).filter(Boolean))]
    const reports = await Promise.all(reportIds.map((reportId: any) => ctx.db.get(reportId)))
    const reportMap = new Map(reports.filter(Boolean).map((report: any) => [String(report._id), report]))

    return {
      tenant: {
        _id: tenant._id,
        name: fullName(tenant.firstName, tenant.lastName),
        phoneNumber: tenant.phoneNumber ?? null,
      },
      property: property
        ? {
            _id: property._id,
            label: formatPropertyLabel(property),
          }
        : null,
      unread:
        profile.role === 'tenant'
          ? messages.some(
              (message: any) =>
                message.senderRole !== 'tenant' &&
                message.createdAt > (tenant.chatLastReadAtTenant ?? 0),
            )
          : messages.some(
              (message: any) =>
                message.senderRole === 'tenant' &&
                message.createdAt > (tenant.chatLastReadAtManager ?? 0),
            ),
      messages: messages.map((message: any) => {
        const report = message.reportId ? reportMap.get(String(message.reportId)) : null
        return {
          _id: message._id,
          kind: message.kind,
          body: message.body ?? null,
          senderName: message.senderName,
          senderRole: message.senderRole,
          createdAt: message.createdAt,
          fromCurrentUser:
            message.senderUserId ? message.senderUserId === profile._id : false,
          reportContext: report
            ? {
                _id: report._id,
                title: report.title,
                categoryLabel: categoryLabels[report.category],
                status: report.status,
                statusLabel: statusLabels[report.status],
                priorityLabel: priorityLabels[report.priority],
              }
            : null,
        }
      }),
    }
  },
})

export const createReport = mutation({
  args: {
    category: v.union(
      v.literal('wellbeing'),
      v.literal('awaab'),
      v.literal('condensation'),
      v.literal('mould'),
      v.literal('cold'),
      v.literal('heating'),
      v.literal('leaks'),
      v.literal('locks'),
      v.literal('fire'),
      v.literal('other'),
    ),
    room: v.optional(v.string()),
    title: v.optional(v.string()),
    description: v.string(),
    wellbeingImpact: v.union(
      v.literal('none'),
      v.literal('monitor'),
      v.literal('support'),
      v.literal('urgent'),
    ),
    awaabRisk: v.union(
      v.literal('none'),
      v.literal('suspected'),
      v.literal('active'),
    ),
  },
  handler: async (ctx, args) => {
    const { profile } = await getViewerContext(ctx)

    if (profile.role !== 'tenant' || !profile.propertyId) {
      throw new ConvexError('Only tenants with a property can raise reports')
    }

    const now = Date.now()
    const reportId = await ctx.db.insert('reports', {
      tenantId: profile._id,
      propertyId: profile.propertyId,
      category: args.category,
      room: args.room?.trim() || undefined,
      title: buildReportTitle(args),
      description: args.description.trim(),
      wellbeingImpact: args.wellbeingImpact,
      awaabRisk: args.awaabRisk,
      priority: derivePriority(args),
      status: 'new',
      assignedManagerId: undefined,
      assignedFieldAgentName: undefined,
      unreadForTenant: false,
      unreadForManagers: true,
      lastMessageAt: now,
      lastStatusChangeAt: now,
      createdAt: now,
      updatedAt: now,
    })

    await addEvent(ctx, {
      reportId,
      actorUserId: profile._id,
      actorName: fullName(profile.firstName, profile.lastName),
      actorRole: 'tenant',
      type: 'created',
      summary: `${categoryLabels[args.category]} reported`,
    })

    await addConversationMessage(ctx, {
      tenantId: profile._id,
      reportId,
      kind: 'report_context',
      senderName: 'Civic Nest',
      senderRole: 'system',
      body: `${buildReportTitle(args)} added to your case history`,
    })

    return reportId
  },
})

export const openReport = mutation({
  args: {
    reportId: v.id('reports'),
  },
  handler: async (ctx, args) => {
    const { report, profile } = await assertCanAccessReport(ctx, args.reportId)

    if (profile.role === 'tenant') {
      if (report.unreadForTenant) {
        await ctx.db.patch(report._id, {
          unreadForTenant: false,
          updatedAt: Date.now(),
        })
      }
      return
    }

    const nextStatus = report.status === 'new' ? 'viewed' : report.status
    const patch: Record<string, unknown> = {
      unreadForManagers: false,
      updatedAt: Date.now(),
    }

    if (nextStatus !== report.status) {
      patch.status = nextStatus
      patch.lastStatusChangeAt = Date.now()
    }

    await ctx.db.patch(report._id, patch)

    if (nextStatus !== report.status) {
      await addEvent(ctx, {
        reportId: report._id,
        actorUserId: profile._id,
        actorName: profile.firstName,
        actorRole: 'manager',
        type: 'opened',
        summary: 'Manager viewed the case',
      })
    }
  },
})

export const openWorkspaceChat = mutation({
  args: {
    tenantId: v.optional(v.id('appUsers')),
  },
  handler: async (ctx, args) => {
    const { profile } = await getViewerContext(ctx)
    const tenant = await getChatTenant(ctx, profile, args.tenantId)
    const now = Date.now()

    await ctx.db.patch(tenant._id, {
      ...(profile.role === 'tenant'
        ? { chatLastReadAtTenant: now }
        : { chatLastReadAtManager: now }),
      updatedAt: now,
    })
  },
})

export const sendWorkspaceMessage = mutation({
  args: {
    tenantId: v.optional(v.id('appUsers')),
    reportId: v.optional(v.id('reports')),
    body: v.string(),
  },
  handler: async (ctx, args) => {
    const { profile } = await getViewerContext(ctx)
    const tenant = await getChatTenant(ctx, profile, args.tenantId)
    const now = Date.now()
    let report = null

    if (args.reportId) {
      report = await ctx.db.get(args.reportId)
      if (!report || report.tenantId !== tenant._id) {
        throw new ConvexError('Report context is invalid for this conversation')
      }
    }

    await addConversationMessage(ctx, {
      tenantId: tenant._id,
      reportId: report?._id,
      kind: 'text',
      senderUserId: profile._id,
      senderName:
        profile.role === 'manager'
          ? profile.firstName
          : fullName(profile.firstName, profile.lastName),
      senderRole: profile.role,
      body: args.body.trim(),
    })

    await ctx.db.patch(tenant._id, {
      ...(profile.role === 'tenant'
        ? { chatLastReadAtTenant: now }
        : { chatLastReadAtManager: now }),
      updatedAt: now,
    })

    if (report) {
      await ctx.db.patch(report._id, {
        lastMessageAt: now,
        updatedAt: now,
        unreadForTenant: profile.role === 'manager',
        unreadForManagers: profile.role === 'tenant',
      })
    }
  },
})

export const claimReport = mutation({
  args: {
    reportId: v.id('reports'),
  },
  handler: async (ctx, args) => {
    const { report, profile } = await assertCanAccessReport(ctx, args.reportId)
    if (profile.role !== 'manager') {
      throw new ConvexError('Only managers can claim reports')
    }

    const now = Date.now()
    await ctx.db.patch(report._id, {
      assignedManagerId: profile._id,
      status:
        report.status === 'new' || report.status === 'viewed'
          ? 'prioritised'
          : report.status,
      unreadForManagers: false,
      unreadForTenant: true,
      lastStatusChangeAt: now,
      updatedAt: now,
    })

    await addEvent(ctx, {
      reportId: report._id,
      actorUserId: profile._id,
      actorName: profile.firstName,
      actorRole: 'manager',
      type: 'assigned',
      summary: `${profile.firstName} picked up this case`,
    })
  },
})

export const updateWorkflow = mutation({
  args: {
    reportId: v.id('reports'),
    status: v.union(
      v.literal('new'),
      v.literal('viewed'),
      v.literal('prioritised'),
      v.literal('assigned'),
      v.literal('in_progress'),
      v.literal('resolved'),
      v.literal('closed'),
    ),
    priority: v.union(
      v.literal('routine'),
      v.literal('priority'),
      v.literal('urgent'),
      v.literal('emergency'),
    ),
    assignedManagerId: v.optional(v.id('appUsers')),
    assignedFieldAgentName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { report, profile } = await assertCanAccessReport(ctx, args.reportId)

    if (profile.role !== 'manager') {
      throw new ConvexError('Only managers can update workflow state')
    }

    const now = Date.now()
    const patch: Record<string, unknown> = {
      status: args.status,
      priority: args.priority,
      assignedManagerId: args.assignedManagerId,
      assignedFieldAgentName: args.assignedFieldAgentName?.trim() || undefined,
      unreadForTenant: true,
      updatedAt: now,
      lastStatusChangeAt: now,
    }

    await ctx.db.patch(report._id, patch)

    if (report.status !== args.status) {
      await addEvent(ctx, {
        reportId: report._id,
        actorUserId: profile._id,
        actorName: profile.firstName,
        actorRole: 'manager',
        type: 'status_changed',
        summary: `Status moved to ${statusLabels[args.status]}`,
      })
    }

    if (report.priority !== args.priority) {
      await addEvent(ctx, {
        reportId: report._id,
        actorUserId: profile._id,
        actorName: profile.firstName,
        actorRole: 'manager',
        type: 'priority_changed',
        summary: `Priority set to ${priorityLabels[args.priority]}`,
      })
    }

    if (report.assignedManagerId !== args.assignedManagerId && args.assignedManagerId) {
      const assigned = await ctx.db.get(args.assignedManagerId)
      if (assigned) {
        await addEvent(ctx, {
          reportId: report._id,
          actorUserId: profile._id,
          actorName: profile.firstName,
          actorRole: 'manager',
          type: 'assigned',
          summary: `Assigned to ${assigned.firstName}`,
        })
      }
    }

    if (report.assignedFieldAgentName !== args.assignedFieldAgentName?.trim()) {
      await addEvent(ctx, {
        reportId: report._id,
        actorUserId: profile._id,
        actorName: profile.firstName,
        actorRole: 'manager',
        type: 'field_agent',
        summary: args.assignedFieldAgentName?.trim()
          ? `Field agent set to ${args.assignedFieldAgentName.trim()}`
          : 'Field agent cleared',
      })
    }
  },
})
