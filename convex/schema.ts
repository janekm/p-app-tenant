import { defineSchema, defineTable } from 'convex/server'
import { v } from 'convex/values'

export default defineSchema({
  properties: defineTable({
    line1: v.string(),
    line2: v.optional(v.string()),
    city: v.string(),
    postcode: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index('by_postcode', ['postcode']),

  appUsers: defineTable({
    authUserId: v.string(),
    email: v.string(),
    firstName: v.string(),
    lastName: v.string(),
    phoneNumber: v.optional(v.string()),
    role: v.union(v.literal('tenant'), v.literal('manager')),
    propertyId: v.optional(v.id('properties')),
    vulnerableResident: v.boolean(),
    wellbeingNotes: v.optional(v.string()),
    chatLastReadAtTenant: v.optional(v.number()),
    chatLastReadAtManager: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index('by_auth_user_id', ['authUserId'])
    .index('by_email', ['email'])
    .index('by_role', ['role'])
    .index('by_property', ['propertyId']),

  reports: defineTable({
    tenantId: v.id('appUsers'),
    propertyId: v.id('properties'),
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
    title: v.string(),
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
    priority: v.union(
      v.literal('routine'),
      v.literal('priority'),
      v.literal('urgent'),
      v.literal('emergency'),
    ),
    status: v.union(
      v.literal('new'),
      v.literal('viewed'),
      v.literal('prioritised'),
      v.literal('assigned'),
      v.literal('in_progress'),
      v.literal('resolved'),
      v.literal('closed'),
    ),
    assignedManagerId: v.optional(v.id('appUsers')),
    assignedFieldAgentName: v.optional(v.string()),
    unreadForTenant: v.boolean(),
    unreadForManagers: v.boolean(),
    lastMessageAt: v.number(),
    lastStatusChangeAt: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index('by_tenant', ['tenantId'])
    .index('by_status', ['status'])
    .index('by_priority', ['priority'])
    .index('by_property', ['propertyId'])
    .index('by_assigned_manager', ['assignedManagerId'])
    .index('by_tenant_and_status', ['tenantId', 'status']),

  reportEvents: defineTable({
    reportId: v.id('reports'),
    actorUserId: v.optional(v.id('appUsers')),
    actorName: v.string(),
    actorRole: v.union(v.literal('tenant'), v.literal('manager'), v.literal('system')),
    type: v.union(
      v.literal('created'),
      v.literal('status_changed'),
      v.literal('priority_changed'),
      v.literal('assigned'),
      v.literal('field_agent'),
      v.literal('opened'),
    ),
    summary: v.string(),
    createdAt: v.number(),
  }).index('by_report', ['reportId']),

  messages: defineTable({
    reportId: v.id('reports'),
    senderUserId: v.id('appUsers'),
    senderName: v.string(),
    senderRole: v.union(v.literal('tenant'), v.literal('manager')),
    body: v.string(),
    createdAt: v.number(),
  }).index('by_report', ['reportId']),

  conversationMessages: defineTable({
    tenantId: v.id('appUsers'),
    reportId: v.optional(v.id('reports')),
    kind: v.union(v.literal('text'), v.literal('report_context')),
    senderUserId: v.optional(v.id('appUsers')),
    senderName: v.string(),
    senderRole: v.union(
      v.literal('tenant'),
      v.literal('manager'),
      v.literal('system'),
    ),
    body: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index('by_tenant', ['tenantId'])
    .index('by_tenant_and_created', ['tenantId', 'createdAt']),
})
