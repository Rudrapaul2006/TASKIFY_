import mongoose, { model, Schema } from 'mongoose'

let workspaceRef = {
    type: Schema.Types.ObjectId,
    ref: 'workspace',
    required: true
}

let userRef = {
    type: Schema.Types.ObjectId,
    ref: 'user',
    required: true
}

let optionalUserRef = {
    type: Schema.Types.ObjectId,
    ref: 'user'
}

let organizationSchema = new Schema({
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    logo: { type: String },

    workspace: workspaceRef,
    orgAdmin: userRef
}, { timestamps: true })

organizationSchema.index(
    { workspace: 1, name: 1 },
    { unique: true }
)

export let organizationModel = model('organization', organizationSchema)


// user has 1 to many relationship with workspace organization :
let organizationMembershipSchema = new Schema({
    user: userRef,
    workspace: workspaceRef,

    organization: {
        type: mongoose.Types.ObjectId,
        required: true,
        ref: 'organization'
    },
    role: {
        type: String,
        enum: ['organization_admin', 'organization_member'],
        default: 'organization_member',
        required: true
    }
}, { timestamps: true })

organizationMembershipSchema.index(
    { organization: 1, user: 1 },
    { unique: true }
)
organizationMembershipSchema.index(
    { workspace: 1, user: 1 }
)

export let organizationMembership = model('organizationMembership', organizationMembershipSchema)


// Invitation in organization :
let organizationInvitationSchema = new Schema({
    invitedEmail: { type: String, trim: true, required: true, lowercase: true },
    invitedBy: userRef,
    acceptedBy: optionalUserRef,

    workspace: {
        type: Schema.Types.ObjectId,
        ref: 'workspace',
        required: true
    },
    organization: {
        type: Schema.Types.ObjectId,
        ref: 'organization',
        required: true
    },
    role: {
        type: String,
        enum: ['organization_member', 'organization_owner'],
        default: 'organization_member'
    },
    status: {
        type: String,
        enum: ['pending', 'pending_workspace_approval', 'workspace_rejected', 'accepted', 'declined', 'canceled', 'organization_canceled', 'expired'],
        default: 'pending'
    },
    expiresAt: { type: Date, required: true }
}, { timestamps: true })

organizationInvitationSchema.index(
    { workspace: 1, organization: 1, invitedEmail: 1 },
    {
        unique: true,
        partialFilterExpression: { status: { $in: ['pending', 'pending_workspace_approval'] } }
    }
)

export let organizationInvitation = model('organizationInvitation', organizationInvitationSchema)


// organization activity model :
let organizationActivitySchema = new Schema({
    organization: {
        type: Schema.Types.ObjectId,
        ref: 'organization',
        required: true
    },
    workspace: {
        type: Schema.Types.ObjectId,
        ref: 'workspace',
        required: true
    },

    actor: optionalUserRef,
    targetUser: optionalUserRef,
    type: {type: String},

    meta: {
        type: Object,
        default: {}
    },

    visibility: {
        type: [String],
        enum: ['organization_admin', 'organization_member', 'workspace_owner'],
        default: ['organization_member']
    }
}, { timestamps: true })

export let organizationActivity = model('organizationActivity', organizationActivitySchema)