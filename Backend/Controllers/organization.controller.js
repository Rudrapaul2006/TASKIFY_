import mongoose, { set } from "mongoose";
import { workspaceInvitation, workspaceMemberShip } from "../Models/workspace.model.js";
import { organizationActivity, organizationInvitation, organizationMembership, organizationModel } from "../Models/organization.model.js";
import { uploadImageOnCloudinary } from '../Utils/Cloudinary.js'
import userModel from "../Models/user.model.js";
import { workspace_activity } from "./workspace.controller.js";



// let create organization activity :
let create_organization_activity = async (data) => {
    try {
        let org_activity = await organizationActivity.create(data)
        return org_activity

    } catch (error) {
        console.log(error)
        return res.status(500).json({
            message: "server error in create organization activity api",
            success: false
        })
    }
}


// get the organization activity by organization id :
export let get_organization_activity = async (req, res) => {
    try {
        let user = req.user
        if (!user || !mongoose.Types.ObjectId.isValid(user?._id)) {
            return res.status(400).json({ message: "Please provide a authenticated user", success: false })
        }

        let organization_id = req.params.organizationid
        if (!organization_id || !mongoose.Types.ObjectId.isValid(organization_id)) {
            return res.status(400).json({ message: "Please provide a valid organization id", success: false })
        }

        let user_membership_in_workspace = await workspaceMemberShip.findOne({ user: user?._id, workspace: req.params.workspaceid })
        if (!user_membership_in_workspace) {
            return res.status(403).json({ message: "You are not a member of this workspace", success: false })
        }

        let user_membership_in_organization = await organizationMembership.findOne({ user: user?._id, organization: organization_id })
        if (!user_membership_in_organization && user_membership_in_workspace?.role !== 'workspace_owner') {
            return res.status(403).json({ message: "You are not a member of this organization", success: false })
        }

        let organization = await organizationModel.findById(organization_id)
        if (!organization) {
            return res.status(404).json({ message: "Organization not found", success: false })
        }

        let activities = await organizationActivity.find({ organization: organization_id })
            .sort({ createdAt: -1 }).lean().populate('actor', 'name email avatar online').populate('targetUser', 'name email avatar online')


        return res.status(200).json({
            activities,
            success: true
        })

    } catch (error) {
        console.log(error)
        return res.status(500).json({
            message: "server error in get organization activity api",
            success: false
        })
    }
}


let expire_stail_organization_invitations = async (organization_id, invited_email) => {
    if (!organization_id || !mongoose.Types.ObjectId.isValid(organization_id)) return
    if (typeof invited_email !== 'string' || !invited_email.trim()) return

    await organizationInvitation.updateMany({
        organization: organization_id,
        invitedEmail: invited_email.trim().toLowerCase(),
        status: { $in: ['pending', 'pending_workspace_approval'] },
        expiresAt: { $lte: new Date() }
    }, { status: 'expired' })
}



// create organization under a workspace : [POST] [workspace_owner]
// full route : ../api/organization/create/:workspaceid
// body => { update_organization?.name, privacy, organizationLeader }
// optional file => logo
// Returns => organization
export let create_organization = async (req, res) => {
    try {
        let user = req.user
        if (!user || !mongoose.Types.ObjectId.isValid(user?._id)) {
            return res.status(400).json({ message: "Please provide a authenticated user", success: false })
        }

        let workspace_id = req.params.workspaceid
        if (!workspace_id || !mongoose.Types.ObjectId.isValid(workspace_id) || workspace_id === '') {
            return res.status(400).json({ message: "Please provide a workspace id", success: false })
        }

        let { organization_name, description, teamLeaderEmail } = req.body

        if (typeof organization_name !== 'string' || !(organization_name = organization_name.trim())) {
            return res.status(400).json({ message: 'Please provide a valid organization name', success: false })
        }

        if (typeof description !== 'string') {
            return res.status(400).json({ message: 'Please provide a valid organization description', success: false })
        }

        if (typeof teamLeaderEmail !== 'string' || !(teamLeaderEmail = teamLeaderEmail.trim())) {
            return res.status(400).json({ message: 'Please provide a valid organization leader email', success: false })
        }

        teamLeaderEmail = teamLeaderEmail.toLowerCase().trim()

        let user_membership_in_workspace = await workspaceMemberShip.findOne({
            user: user?._id,
            workspace: workspace_id,
            role: 'workspace_owner'
        }).lean()

        if (!user_membership_in_workspace) {
            return res.status(403).json({ message: 'You are not allowed to create organization in this workspace', success: false })
        }

        let org_leader = await userModel.findOne({ email: teamLeaderEmail }).select('_id email').lean()
        if (!org_leader) {
            return res.status(404).json({ message: 'Organization leader not found', success: false })
        }

        let org_leader_membership = await workspaceMemberShip.findOne({
            user: org_leader?._id,
            workspace: workspace_id,
            role: { $in: ['workspace_owner', 'workspace_member'] }
        }).lean()

        if (!org_leader_membership) {
            return res.status(403).json({ message: 'Organization leader is not a member of this workspace', success: false })
        }

        let existing_org = await organizationModel.findOne({
            workspace: workspace_id,
            name: { $regex: new RegExp(`^${organization_name.trim()}$`, 'i') }
        })
        if (existing_org) {
            return res.status(400).json({
                message: 'An organization with this name already exists in this workspace',
                success: false
            })
        }

        let logo = ''
        if (req.file) {
            let upload_on_cloudinary = await uploadImageOnCloudinary(req.file.path)
            if (!upload_on_cloudinary) {
                return res.status(400).json({ message: 'Error in upload logo', success: false })
            }
            logo = upload_on_cloudinary
        }

        let organization = await organizationModel.create({
            name: organization_name,
            description: description,
            logo,
            workspace: workspace_id,
            orgAdmin: org_leader?._id
        })

        await organizationMembership.create({
            user: org_leader?._id,
            workspace: workspace_id,
            organization: organization?._id,
            role: 'organization_admin'
        })

        // create workspace activity 
        await workspace_activity({
            workspace: workspace_id,
            actor: user?._id,
            type: 'organization created',
            meta: {
                orgName: organization?.name,
                organizationId: organization?._id,
                message: `created the "${organization?.name}" organization`,
            },
            visibility: 'workspace_owner'
        })

        // create organization activity
        await create_organization_activity({
            organization: organization?._id,
            workspace: workspace_id,
            actor: user?._id,

            meta: {
                message: ` created the "${organization_name}" organization`,
                organizationName: organization_name,
                organizationId: organization?._id,
                organizationLogo: logo,
                organizationDescription: description,
                organizationAdmin: org_leader?._id,
            },

            visibility: ['organization_admin', 'workspace_owner']
        })

        return res.status(200).json({
            message: 'Organization created successfully',
            organization,
            success: true
        })

    } catch (error) {
        console.log(error);
        if (error?.code === 11000) {
            return res.status(400).json({
                message: 'An organization with this name already exists in this workspace',
                success: false
            })
        }
        return res.status(500).json({
            message: "server error in create organization api",
            success: false
        })
    }
}


// search workspce-member by email : [for organization creating]
export let search_member = async (req, res) => {
    try {
        let user = req.user
        if (!user || !mongoose.Types.ObjectId.isValid(user?._id)) {
            return res.status(400).json({ message: "Please provide an authenticated user", success: false })
        }

        let workspace_id = req.params.workspaceid
        if (!workspace_id || workspace_id === '' || !mongoose.Types.ObjectId.isValid(workspace_id)) {
            return res.status(400).json({
                message: 'please provide a valid workspace id',
                success: false
            })
        }

        let isMember = await workspaceMemberShip.exists({
            workspace: workspace_id,
            user: user?._id
        })
        if (!isMember) {
            return res.status(403).json({
                message: 'You are not a member of this workspace',
                success: false
            })
        }

        // get from frontend
        let search = (req.query.email || req.query.query || req.query.search || '').toString().trim()

        let membersQuery = { workspace: workspace_id }

        if (search) {
            let matchedUsers = await userModel.find({
                $or: [
                    { email: { $regex: search, $options: 'i' } },
                    { name: { $regex: search, $options: 'i' } }
                ]
            }).select('_id').lean()

            if (!matchedUsers.length) {
                return res.status(200).json({
                    success: true,
                    members: []
                })
            }

            membersQuery.user = { $in: matchedUsers.map(u => u?._id) }
        }

        let limit = parseInt(req.query.limit) || 3
        let members = await workspaceMemberShip.find(membersQuery)
            .populate("user", 'name email avatar online')
            .limit(limit)
            .lean()

        return res.status(200).json({
            success: true,
            members: members || []
        })

    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: 'something error in search member api',
            success: false
        })
    }
}


// Get organizations in workspace : [GET] [organization owner and user]
// Route: /api/organization/get_all_organization/:workspaceid
// Requires an authenticated workspace member
// Returns => organizations
export let get_organization = async (req, res) => {
    try {
        let user = req.user
        if (!user || !mongoose.Types.ObjectId.isValid(user?._id)) {
            return res.status(400).json({ message: "Please provide a authenticated user", success: false })
        }

        let workspace_id = req.params.workspaceid
        if (!workspace_id || !mongoose.Types.ObjectId.isValid(workspace_id) || workspace_id === '') {
            return res.status(400).json({ message: "Please provide a workspace id", success: false })
        }

        let user_membership_in_workspace = await workspaceMemberShip.findOne({ user: user?._id, workspace: workspace_id }).lean()
        if (!user_membership_in_workspace) {
            return res.status(400).json({ message: 'You are not a member of this workspace', success: false })
        }

        let organization_query = { workspace: workspace_id }

        if (user_membership_in_workspace.role !== 'workspace_owner') {
            let user_organization_memberships = await organizationMembership.find({
                user: user?._id,
                workspace: workspace_id
            }).select('organization').lean()

            organization_query._id = {
                $in: user_organization_memberships.map(membership => membership.organization)
            }
        }

        let organizations = await organizationModel.find(organization_query).populate('orgAdmin', 'name email')

        return res.status(200).json({
            organizations,
            success: true
        })

    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: "server error in get organization api",
            success: false
        })
    }
}


// Get an organization by id : [GET] [organization member / workspace member]
// Route: /api/organization/get_organization_by_id/:workspaceid/:organizationid
// Returns => organization
export let get_organization_by_id = async (req, res) => {
    try {
        let user = req.user
        if (!user || !mongoose.Types.ObjectId.isValid(user?._id)) {
            return res.status(400).json({ message: "Please provide a authenticated user", success: false })
        }

        let workspace_id = req.params.workspaceid
        if (!workspace_id || !mongoose.Types.ObjectId.isValid(workspace_id) || workspace_id === '') {
            return res.status(400).json({ message: "Please provide a workspace id", success: false })
        }

        let organization_id = req.params.organizationid
        if (!organization_id || !mongoose.Types.ObjectId.isValid(organization_id) || organization_id === '') {
            return res.status(400).json({ message: "Please provide a organization id", success: false })
        }

        let user_membership_in_workspace = await workspaceMemberShip.findOne({ user: user?._id, workspace: workspace_id })
        if (!user_membership_in_workspace) {
            return res.status(403).json({ message: 'You are not a member of this workspace', success: false })
        }

        let user_membership_in_org = await organizationMembership.findOne({
            user: user?._id,
            workspace: workspace_id,
            organization: organization_id
        })
        if (!user_membership_in_org && user_membership_in_workspace?.role !== 'workspace_owner') {
            return res.status(403).json({ message: 'You are not a member of this organization', success: false })
        }

        let organization = await organizationModel.findOne({ _id: organization_id, workspace: workspace_id })
            .populate({
                path: "workspace",
                select: "description logo name privacy",
                populate: {
                    path: "workspaceOwner",
                    select: "name email online"
                }
            })
            .populate('orgAdmin', 'name email online')

        if (!organization) {
            return res.status(404).json({ message: 'Organization not found in this workspace', success: false })
        }

        let org_members = await organizationMembership.countDocuments({ workspace: workspace_id, organization: organization_id })

        return res.status(200).json({
            organization: organization,
            org_membership: user_membership_in_org,
            members: org_members,
            success: true
        })

    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: "server error in get organization by id api",
            success: false
        })
    }
}


// Update organization name and logo : [PATCH] [organization_owner]
// Route: /api/organization/update_organization/:workspaceid/:organizationid
// Body => { updated_name } (optional when uploading a logo)
// Optional file => logo
// Returns => organization
export let update_organization = async (req, res) => {
    try {
        let user = req.user
        if (!user || !mongoose.Types.ObjectId.isValid(user?._id)) {
            return res.status(400).json({ message: "Please provide an authenticated user", success: false })
        }

        let { updated_name, description } = req.body

        if (updated_name !== undefined && (typeof updated_name !== 'string' || updated_name.trim() === '')) {
            return res.status(400).json({ message: 'Please provide a valid organization name', success: false })
        }

        if (description !== undefined && typeof description !== 'string') {
            return res.status(400).json({ message: 'Please provide a valid description', success: false })
        }

        let logo = ''
        if (req.file) {
            let upload_on_cloudinary = await uploadImageOnCloudinary(req.file.path)
            if (!upload_on_cloudinary) {
                return res.status(400).json({ message: 'Error in upload image', success: false })
            }
            logo = upload_on_cloudinary
        }

        let workspace_id = req.params.workspaceid
        if (!workspace_id || !mongoose.Types.ObjectId.isValid(workspace_id) || workspace_id === '') {
            return res.status(400).json({ message: "Please provide a valid workspace id", success: false })
        }

        let organization_id = req.params.organizationid
        if (!organization_id || !mongoose.Types.ObjectId.isValid(organization_id) || organization_id === '') {
            return res.status(400).json({ message: "Please provide a valid organization id", success: false })
        }

        let had_org = await organizationModel.findOne({ name: updated_name?.trim(), workspace: workspace_id, _id: { $ne: organization_id } })
        if (had_org) {
            return res.status(400).json({ message: 'An organization with this name already exists', success: false })
        }

        let user_workspace_membership = await workspaceMemberShip.findOne({ workspace: workspace_id, user: user?._id })

        let user_organization_membership = await organizationMembership.findOne({ user: user?._id, workspace: workspace_id, organization: organization_id })

        if (user_organization_membership?.role !== 'organization_admin' && user_workspace_membership?.role !== 'workspace_owner') {
            return res.status(403).json({ message: 'You are not authorized to update this organization', success: false })
        }

        let update_organization = await organizationModel.findOne({ _id: organization_id, workspace: workspace_id })
        if (!update_organization) {
            return res.status(404).json({ message: 'Organization not found', success: false })
        }

        if (typeof updated_name === 'string' && updated_name.trim()) update_organization.name = updated_name?.trim()
        if (typeof description === 'string') update_organization.description = description
        if (logo) update_organization.logo = logo
        await update_organization.save()


        // create workspace activity for workspace owner
        await workspace_activity({
            workspace: workspace_id,
            actor: user?._id,
            type: 'organization updated',
            meta: {
                orgName: update_organization?.name,
                organizationId: update_organization?._id,
                message: `updated the "${update_organization?.name}" organization details`,
            },
            visibility: 'workspace_owner'
        })


        // create organization activity : 
        await create_organization_activity({
            organization: update_organization?._id,
            workspace: workspace_id,
            actor: user?._id,

            meta: {
                message: ` updated organization details`,
                organizationName: update_organization?.name,
                organizationId: update_organization?._id,
                organizationLogo: update_organization?.logo,
                organizationDescription: update_organization?.description,
                organizationAdmin: update_organization?.orgAdmin,
            },

            visibility: ['workspace_owner', 'organization_admin', 'organization_member']
        })

        return res.status(200).json({
            message: 'Organization updated successfully',
            organization: update_organization,
            success: true
        })

    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: "server error in update organization api",
            success: false
        })
    }
}


// Send organization invitation : [POST] [organization owner]
// Full route: /api/organization/send_invitation_to_user/:workspaceid/:organizationid
// Body => { invited_user_email }
// Returns => invitation
export let send_invitation_to_user = async (req, res) => {
    try {
        let user = req.user
        if (!user || !mongoose.Types.ObjectId.isValid(user?._id)) {
            return res.status(401).json({ message: 'Please provide an authenticated user', success: false })
        }

        let { invited_user_email } = req.body || {}
        if (typeof invited_user_email !== 'string' || !invited_user_email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(invited_user_email)) {
            return res.status(400).json({ message: 'Please provide invited user email', success: false })
        }
        invited_user_email = invited_user_email?.trim().toLowerCase()

        let workspace_id = req.params.workspaceid
        if (!workspace_id || !mongoose.Types.ObjectId.isValid(workspace_id)) {
            return res.status(400).json({ message: 'Please provide a valid workspace id', success: false })
        }

        let organization_id = req.params.organizationid
        if (!organization_id || !mongoose.Types.ObjectId.isValid(organization_id)) {
            return res.status(400).json({ message: 'Please provide a valid organization id', success: false })
        }

        let is_valid_organization = await organizationModel.findOne({ _id: organization_id, workspace: workspace_id })
        if (!is_valid_organization) {
            return res.status(404).json({ message: 'Organization not found in this workspace', success: false })
        }

        // user workspace membership :
        let user_workspace_membership = await workspaceMemberShip.findOne({
            user: user?._id,
            workspace: workspace_id
        })

        // only organization admin or workspace owner can send invitation 
        let user_organization_membership = await organizationMembership.findOne({
            user: user?._id,
            workspace: workspace_id,
            organization: organization_id,
            role: 'organization_admin'
        })
        if (user_organization_membership?.role !== 'organization_admin' && user_workspace_membership?.role !== 'workspace_owner') {
            return res.status(403).json({ message: 'You are not authorized to send invitation for this organization', success: false })
        }

        // is user exists on taskify or not 
        let existing_user = await userModel.findOne({ email: invited_user_email })
        if (!existing_user) {
            return res.status(404).json({ message: 'User not registered yet, please inform workspace owner to send workspace join invitation to user', success: false })
        }

        let is_user_already_in_organization = await organizationMembership.findOne({ user: existing_user?._id, workspace: workspace_id, organization: organization_id })
        if (is_user_already_in_organization) {
            return res.status(409).json({ message: 'User is already a member of this organization', success: false })
        }

        // expire stale open workspace invitations for this email in this workspace
        await workspaceInvitation.updateMany(
            {
                workspace: workspace_id,
                invitedEmail: invited_user_email,
                status: 'pending',
                expiresAt: { $lte: new Date() }
            },
            { status: 'expired', invitationToken: null }
        )

        let existing_workspace_invitation = await workspaceInvitation.findOne({
            workspace: workspace_id,
            invitedEmail: invited_user_email,
            status: 'pending',
            expiresAt: { $gt: new Date() }
        })
        if (existing_workspace_invitation) {
            return res.status(409).json({ message: 'This user already has a pending workspace invitation for this workspace', success: false })
        }

        // mark stale open invitations as expired
        await expire_stail_organization_invitations(organization_id, invited_user_email)

        // find invited user's active invitation's
        let existing_invitation = await organizationInvitation.findOne({
            organization: organization_id,
            workspace: workspace_id,
            invitedEmail: invited_user_email,
            status: { $in: ['pending', 'pending_workspace_approval'] },
            expiresAt: { $gt: new Date() }
        })

        if (existing_invitation) {
            return res.status(409).json({ message: `${existing_invitation?.status === "pending" ? "This user already has a pending invitation for this organization" : "This user has a pending workspace approval for this organization"}`, success: false })
        }

        let invitation = await organizationInvitation.create({
            invitedBy: user?._id,
            invitedEmail: invited_user_email,
            organization: organization_id,
            workspace: workspace_id,
            role: 'organization_member',
            status: 'pending',
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // expire in 7 days
        })

        // create workspace activity for workspace owner
        await workspace_activity({
            workspace: workspace_id,
            actor: user?._id,
            type: 'organization invitation sent',
            meta: {
                message: `sent a organization invitation to "${existing_user?.name}" with email "${existing_user?.email}" from "${is_valid_organization?.name}" organization`,
                orgName: is_valid_organization?.name,
                organizationId: is_valid_organization?._id
            },
            visibility: 'workspace_owner'
        })

        // create organization activity for invitation sent
        await create_organization_activity({
            organization: organization_id,
            workspace: workspace_id,
            actor: user?._id,
            targetUser: existing_user?._id,

            meta: {
                message: ` sent organization invitation to "${existing_user?.name}" with email "${existing_user?.email}"`,
                organizationName: is_valid_organization?.name,
                organizationId: is_valid_organization?._id,
                organizationLogo: is_valid_organization?.logo,
                organizationDescription: is_valid_organization?.description,
                organizationAdmin: is_valid_organization?.orgAdmin,
            },

            visibility: ['organization_admin', 'workspace_owner']
        })

        return res.status(200).json({
            message: 'Invitation sent to user successfully',
            invitation,
            success: true
        })

    } catch (error) {
        if (error?.code === 11000) {
            return res.status(409).json({ message: 'This user already has an active invitation for this organization', success: false })
        }
        console.log(error)
        return res.status(500).json({
            message: 'server error in send invitation to user api',
            success: false
        })
    }
}


// search user for inviting :
// full route => ../api/organization/search_for_invitation/:workspaceid/:organizationid
// params => { email, name }
// returning => users
export let search_user_for_invitation = async (req, res) => {
    try {
        let user = req.user
        if (!user || !mongoose.Types.ObjectId.isValid(user?._id)) {
            return res.status(400).json({ message: "Please provide an authenticated user", success: false })
        }

        let workspace_id = req.params.workspaceid
        if (!workspace_id || !mongoose.Types.ObjectId.isValid(workspace_id)) {
            return res.status(400).json({ message: 'Provide a valid workspace id', success: false })
        }

        let organization_id = req.params.organizationid
        if (!organization_id || !mongoose.Types.ObjectId.isValid(organization_id)) {
            return res.status(400).json({ message: 'Provide a valid organization id', success: false })
        }

        let search = (req.query.email || req.query.query || req.query.search || req.query.name || '').toString().trim()

        if (!search) {
            return res.status(400).json({
                message: 'Provide an email or name',
                success: false
            })
        }

        let find_all_users = await userModel.find({
            _id: { $ne: user?._id },
            $or: [
                { email: { $regex: search, $options: 'i' } },
                { name: { $regex: search, $options: 'i' } }
            ]
        }).select('_id name email avatar online').limit(6).lean()

        let user_ids = find_all_users?.map(user => user?._id)
        let user_emails = find_all_users?.map(user => user?.email?.trim()?.toLowerCase()).filter(Boolean)

        let workspace_memberships = await workspaceMemberShip.find({
            workspace: workspace_id,
            user: { $in: user_ids }
        }).select('user role').lean()

        let organization_memberships = await organizationMembership.find({
            workspace: workspace_id,
            organization: organization_id,
            user: { $in: user_ids }
        }).select('user').lean()

        let requester_workspace_membership = await workspaceMemberShip.findOne({
            workspace: workspace_id,
            user: user?._id
        }).select('role').lean()

        let requester_organization_membership = await organizationMembership.findOne({
            workspace: workspace_id,
            organization: organization_id,
            user: user?._id,
            role: 'organization_admin'
        }).select('_id').lean()

        let is_requester_workspace_owner = requester_workspace_membership?.role === 'workspace_owner'
        let is_requester_org_admin = Boolean(requester_organization_membership)

        let active_invitation_ids = await organizationInvitation.find({
            workspace: workspace_id,
            organization: organization_id,
            invitedEmail: { $in: user_emails },
            status: { $in: ['pending', 'pending_workspace_approval'] },
            expiresAt: { $gt: new Date() }
        }).select('invitedEmail').lean()

        let active_workspace_invitations = await workspaceInvitation.find({
            workspace: workspace_id,
            invitedEmail: { $in: user_emails },
            status: 'pending',
            expiresAt: { $gt: new Date() }
        }).select('invitedEmail').lean()

        let workspace_member_ids = new Set(workspace_memberships?.map(membership => membership?.user?.toString()))
        let organization_member_ids = new Set(organization_memberships?.map(membership => membership?.user?.toString()))
        let workspace_owner_id = new Set(workspace_memberships?.filter(membership => membership?.role === 'workspace_owner')
            .map(membership => membership?.user?.toString()))

        // users who have the active invitation [invitation status = 'pending', 'pending_workspace_approval']
        let users_active_invitations_emails = new Set(active_invitation_ids?.map(invitation => invitation?.invitedEmail?.trim()?.toLowerCase()))
        let users_active_workspace_invitations_emails = new Set(active_workspace_invitations?.map(invitation => invitation?.invitedEmail?.trim()?.toLowerCase()))

        return res.status(200).json({
            users: find_all_users?.map(user => {
                let user_id = user?._id?.toString()
                let normalized_email = user?.email?.trim()?.toLowerCase()
                let has_active_org_invitation = users_active_invitations_emails?.has(normalized_email)
                let has_active_workspace_invitation = users_active_workspace_invitations_emails?.has(normalized_email)

                let message = ''
                if (has_active_workspace_invitation) {
                    message = 'User already has a pending workspace invitation'
                } else if (has_active_org_invitation) {
                    message = 'User already has an active organization invitation'
                } else if (!workspace_member_ids?.has(user_id) && !is_requester_workspace_owner) {
                    message = `owner's approval is needed`
                }

                return {
                    ...user,
                    workspace_membership: workspace_member_ids?.has(user_id),
                    organization_membership: organization_member_ids?.has(user_id),
                    workspace_owner: workspace_owner_id?.has(user_id),
                    has_active_org_invitation,
                    has_active_workspace_invitation,
                    message
                }
            }),
            success: true
        })

    } catch (error) {
        console.log(error);
        return res.status(500).json({ message: 'server error in search for invitation api', success: false })
    }
}


// Get sended invitations : [GET] [workspace owner / org admin route]
// Full route => ..api/organization/get_sended_invitations/:workspaceid/:organizationid
// returning => invitations
export let get_sended_invitations = async (req, res) => {
    try {
        let user = req.user
        if (!user || !mongoose.Types.ObjectId.isValid(user?._id)) {
            return res.status(401).json({ message: 'Please provide an authenticated user', success: false })
        }

        let workspace_id = req.params.workspaceid
        if (!workspace_id || !mongoose.Types.ObjectId.isValid(workspace_id)) {
            return res.status(400).json({ message: 'Provide a valid workspace id', success: false })
        }

        let organization_id = req.params.organizationid
        if (!organization_id || !mongoose.Types.ObjectId.isValid(organization_id)) {
            return res.status(400).json({ message: 'Please provide a valid organization id', success: false })
        }

        let tab = req.query.tab || 'pending'
        if (!['pending', 'canceled', 'declined', 'expired', 'not_approved'].includes(tab)) {
            return res.status(400).json({ message: 'Invalid tab', success: false })
        }

        let user_workspace_membership = await workspaceMemberShip.findOne({ user: user?._id, workspace: workspace_id })
        let user_organization_membership = await organizationMembership.findOne({ user: user?._id, workspace: workspace_id, organization: organization_id })

        if (user_organization_membership?.role !== 'organization_admin' && user_workspace_membership?.role !== 'workspace_owner') {
            return res.status(403).json({ message: 'You are not authorized to get invitations', success: false })
        }

        let match = {
            workspace: new mongoose.Types.ObjectId(workspace_id),
            organization: new mongoose.Types.ObjectId(organization_id),
        }

        // time nikal chuke pending invitations ko expired mark karo
        // await expire_stail_organization_invitations(organization_id, )
        await organizationInvitation.updateMany(
            { ...match, status: 'pending', expiresAt: { $lt: new Date() } },
            { $set: { status: 'expired' } }
        )

        // har email ka sirf latest invitation
        let latest = await organizationInvitation.aggregate([
            { $match: match },
            { $sort: { createdAt: -1 } },
            { $group: { _id: '$invitedEmail', id: { $first: '$_id' }, status: { $first: '$status' } } },
        ])

        // type counts
        let counts = {
            pending: latest?.filter(i => ['pending', 'pending_workspace_approval'].includes(i?.status)).length,
            canceled: latest?.filter(i => i?.status === 'canceled').length,
            declined: latest?.filter(i => i?.status === 'declined').length,
            expired: latest?.filter(i => i?.status === 'expired').length,
            not_approved: latest?.filter(i => i?.status === 'workspace_rejected').length,
        }

        // selected tab ke statuses
        let status_filter = {
            pending: ['pending', 'pending_workspace_approval'],
            canceled: ['canceled'],
            declined: ['declined'],
            expired: ['expired'],
            not_approved: ['workspace_rejected'],
        }[tab]

        let ids = latest?.filter(i => status_filter?.includes(i?.status)).map(i => i?.id)

        let invitations = await organizationInvitation.find({ _id: { $in: ids } }).sort({ createdAt: -1 })
            .populate('workspace', 'name description logo').populate('organization', 'name description logo orgAdmin').populate('invitedBy', 'name email online')


        let invited_user_set = [...new Set(invitations?.map(i => i?.invitedEmail).filter(Boolean))]
        let populated_invited_users = await userModel.find({ email: { $in: invited_user_set } }).select('name email avatar')
        let invited_users_by_email = new Map(populated_invited_users.map(user => [user?.email, user]))

        return res.status(200).json({
            success: true,
            invitations: invitations?.map(invitation => ({
                ...invitation.toObject(),
                invitedUser: invited_users_by_email?.get(invitation?.invitedEmail) || null
            })),
            counts
        })

    } catch (error) {
        console.log(error)
        return res.status(500).json({
            message: 'server error in get sended invitations api',
            success: false
        })
    }
}


// Get user's invitations history :
// Full Route => ...api/org_invitation_history/:workpaceid/:organizationid
export let users_org_invitation_history = async (req, res) => {
    try {
        let user = req.user
        if (!user || !mongoose.Types.ObjectId.isValid(user?._id)) {
            return res.status(401).json({ message: 'Please provide an authenticated user', success: false })
        }

        let workspace_id = req.params.workspaceid
        if (!workspace_id || !mongoose.Types.ObjectId.isValid(workspace_id)) {
            return res.status(400).json({ message: 'Provide a valid workspace id', success: false })
        }

        let organization_id = req.params.organizationid
        if (!organization_id || !mongoose.Types.ObjectId.isValid(organization_id)) {
            return res.status(400).json({ message: 'Please provide a valid organization id', success: false })
        }

        let user_workspace_membership = await workspaceMemberShip.findOne({ user: user?._id, workspace: workspace_id })
        let user_organization_membership = await organizationMembership.findOne({ user: user?._id, workspace: workspace_id, organization: organization_id })

        if (user_organization_membership?.role !== 'organization_admin' && user_workspace_membership?.role !== 'workspace_owner') {
            return res.status(403).json({ message: 'You are not authorized to get invitations', success: false })
        }

        let history = await organizationInvitation.aggregate([
            {
                $match: {
                    workspace: new mongoose.Types.ObjectId(workspace_id),
                    organization: new mongoose.Types.ObjectId(organization_id)
                }
            },
            {
                $sort: {
                    createdAt: -1
                }
            },
            {
                $group: {
                    _id: '$invitedEmail',
                    invitedBy: { $first: '$invitedBy' },
                    latestInvitationAt: { $first: '$createdAt' },
                    totalSent: { $sum: 1 },
                    pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
                    pending_workspace_approval: { $sum: { $cond: [{ $eq: ['$status', 'pending_workspace_approval'] }, 1, 0] } },
                    workspace_rejected: { $sum: { $cond: [{ $eq: ['$status', 'workspace_rejected'] }, 1, 0] } },
                    accepted: { $sum: { $cond: [{ $eq: ['$status', 'accepted'] }, 1, 0] } },
                    declined: { $sum: { $cond: [{ $eq: ['$status', 'declined'] }, 1, 0] } },
                    canceled: { $sum: { $cond: [{ $eq: ['$status', 'canceled'] }, 1, 0] } },
                    organization_canceled: { $sum: { $cond: [{ $eq: ['$status', 'organization_canceled'] }, 1, 0] } },
                    expired: { $sum: { $cond: [{ $eq: ['$status', 'expired'] }, 1, 0] } }
                }
            },
            {
                $project: {
                    _id: 0,
                    email: '$_id',
                    invitedBy: 1,
                    latestInvitationAt: 1,
                    totalSent: 1,
                    pending: 1,
                    pending_workspace_approval: 1,
                    workspace_rejected: 1,
                    accepted: 1,
                    declined: 1,
                    canceled: 1,
                    organization_canceled: 1,
                    expired: 1
                }
            }
        ])

        let invited_emails = history?.map(item => item?.email).filter(Boolean)
        let inviter_ids = history?.map(item => item?.invitedBy).filter(Boolean)
        let related_users = await userModel.find({
            $or: [
                { email: { $in: invited_emails } },
                { _id: { $in: inviter_ids } }
            ]
        }).select('_id name email avatar').lean()

        let users_by_email = new Map(related_users?.map(related_user => [related_user?.email, related_user]))
        let users_by_id = new Map(related_users?.map(related_user => [related_user?._id.toString(), related_user]))
        history = history?.map(item => ({
            ...item,
            invitedUser: users_by_email.get(item?.email) || null,
            invitedBy: users_by_id.get(item?.invitedBy?.toString()) || null
        }))


        return res.status(200).json({
            success: true,
            history
        })


    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: 'server error in get organization invitation history api',
            success: false
        })
    }
}


// organization admin cancel his invitation to user : [PATCH] [organization admin route]
// Route: ../api/organization/cancel_invitation/:workspaceid/:organizationid/:invitationid
export let cancel_invitation = async (req, res) => {
    try {
        let user = req.user
        if (!user || !mongoose.Types.ObjectId.isValid(user?._id)) {
            return res.status(400).json({ message: "Please provide a valid user", success: false })
        }

        let workspace_id = req.params.workspaceid
        if (!workspace_id || !mongoose.Types.ObjectId.isValid(workspace_id)) {
            return res.status(400).json({ message: 'Provide a valid workspace id', success: false })
        }

        let organization_id = req.params.organizationid
        if (!organization_id || !mongoose.Types.ObjectId.isValid(organization_id)) {
            return res.status(400).json({ message: 'Provide a valid organization id', success: false })
        }

        let invitation_id = req.params.invitationid
        if (!invitation_id || !mongoose.Types.ObjectId.isValid(invitation_id)) {
            return res.status(400).json({ message: 'Invalid invitation ID', success: false })
        }

        let invitation = await organizationInvitation.findOne({
            _id: invitation_id,
            workspace: workspace_id,
            organization: organization_id,
            status: { $in: ['pending', 'pending_workspace_approval'] },
            expiresAt: { $gt: new Date() }
        }).populate('workspace', 'name description logo').populate({
            path: 'organization',
            select: 'name description logo orgAdmin',
            populate: {
                path: 'orgAdmin',
                select: 'name email online'
            }
        }).populate('invitedBy', 'name email online')

        if (!invitation) return res.status(404).json({ message: 'Invitation not found or invalid', success: false })

        let workspace_membership = await workspaceMemberShip.findOne({ user: user?._id, workspace: invitation?.workspace })
        let org_membership = await organizationMembership.findOne({ user: user?._id, workspace: invitation?.workspace, organization: invitation?.organization })
        if (org_membership?.role !== 'organization_admin' && workspace_membership?.role !== 'workspace_owner') {
            return res.status(403).json({ message: 'Not authorized to cancel the invitation', success: false })
        }

        if (invitation?.status !== 'pending') {
            return res.status(400).json({ message: 'Only pending invitations can be cancelled', success: false })
        }

        invitation.status = 'canceled'
        await invitation.save()

        // create workspace activity for workspace owner
        await workspace_activity({
            workspace: workspace_id,
            actor: user?._id,
            type: 'organization invitation canceled',
            meta: {
                orgName: invitation?.organization?.name,
                organizationId: invitation?.organization?._id,
                message: `canceled organization invitation for "${invitation?.invitedBy?.name}" with "${invitation?.invitedEmail}" email from "${invitation?.organization?.name}" organization`,
            },
            visibility: 'workspace_owner'
        })

        // create organization activity for invitation canceled
        await create_organization_activity({
            organization: organization_id,
            workspace: workspace_id,
            actor: user?._id,
            targetUser: invitation?.invitedBy?._id,
            meta: {
                message: ` canceled organization invitation for "${invitation?.invitedBy?.name}" with "${invitation?.invitedEmail}" email`,
                organizationName: invitation?.organization?.name,
                organizationId: invitation?.organization?._id,
                organizationLogo: invitation?.organization?.logo,
                organizationDescription: invitation?.organization?.description,
                organizationAdmin: invitation?.organization?.orgAdmin,
            },
            visibility: ['organization_admin', 'workspace_owner']
        })

        return res.status(200).json({ message: 'Invitation canceled by organization owner', invitation: invitation, success: true })
    } catch (error) {
        return res.status(500).json({ message: 'server error on organization cancel invitation api', success: false })
    }
}


// user get organization invitation : [GET] [user route] 
// Get pending organization invitations for the authenticated user
// Route: ../api/organization/my_pending_invitations
// Returns => invitations
export let get_my_pending_invitations = async (req, res) => {
    try {
        let user = req.user
        if (!user || !mongoose.Types.ObjectId.isValid(user?._id)) {
            return res.status(401).json({ message: 'Please provide an authenticated user', success: false })
        }

        // Find all pending invitations for this user's email that haven't expired
        let pending_invitations = await organizationInvitation.find({
            invitedEmail: user.email.toLowerCase(),
            status: 'pending',
            expiresAt: { $gt: new Date() }
        }).populate('workspace', 'name description logo').populate('organization', 'name description logo orgAdmin').populate('invitedBy', 'name email online')

        return res.status(200).json({
            invitations: pending_invitations,
            success: true
        })

    } catch (error) {
        console.log(error)
        return res.status(500).json({
            message: 'server error in get my pending invitations api',
            success: false
        })
    }
}


// user accept the organization invitation : [POST] [user route]
// Route: /api/organization/user_accept_invitation/:invitationid
export let user_accept_organization_invitation = async (req, res) => {
    let session = await mongoose.startSession()
    try {
        let user = req.user
        if (!user || !mongoose.Types.ObjectId.isValid(user?._id)) {
            return res.status(401).json({ message: 'Please provide an authenticated user', success: false })
        }

        let invitation_id = req.params.invitationid
        if (!invitation_id || !mongoose.Types.ObjectId.isValid(invitation_id)) {
            return res.status(400).json({ message: 'Invalid invitation details', success: false })
        }

        let userEmail = user?.email?.toLowerCase().trim()
        let invitation = null
        let acceptedDirectly = false
        let notFound = false

        await session.withTransaction(async () => {
            invitation = await organizationInvitation.findOne({
                _id: invitation_id,
                invitedEmail: userEmail,
                status: 'pending',
                expiresAt: { $gt: new Date() }
            }).populate('organization', 'name description logo orgAdmin').populate('invitedBy', 'name email online').session(session)

            if (!invitation) {
                notFound = true
                return
            }

            let workspace_membership = await workspaceMemberShip.findOne({
                user: user?._id,
                workspace: invitation?.workspace
            }).session(session)

            if (workspace_membership) {
                let orgRole = invitation?.role === 'organization_owner' ? 'organization_admin' : 'organization_member'
                await organizationMembership.findOneAndUpdate(
                    {
                        organization: invitation?.organization?._id || invitation?.organization,
                        user: user?._id
                    },
                    {
                        $setOnInsert: {
                            user: user?._id,
                            workspace: invitation?.workspace,
                            organization: invitation?.organization?._id || invitation?.organization,
                            role: orgRole
                        }
                    },
                    { upsert: true, new: true, session }
                )

                invitation.status = 'accepted'
                acceptedDirectly = true
            } else {
                invitation.status = 'pending_workspace_approval'
                acceptedDirectly = false
            }

            invitation.acceptedBy = user?._id
            await invitation.save({ session })
        })

        if (notFound || !invitation) {
            return res.status(404).json({ message: `Invitation already accepted or declined`, success: false })
        }

        // create workspace activity for workspace owner
        await workspace_activity({
            workspace: invitation?.workspace,
            actor: user?._id,
            type: 'user accept organization invitation',
            meta: {
                message: `with email "${user?.email}" accepted organization invitation for "${invitation?.organization?.name}" organization`,
                userName: user?.name,
                userEmail: user?.email,
                orgName: invitation?.organization?.name,
                organizationId: invitation?.organization?._id
            },
            visibility: 'workspace_owner'
        })

        // create organization activity for invitation accepted
        await create_organization_activity({
            organization: invitation?.organization?._id || invitation?.organization,
            workspace: invitation?.workspace,
            actor: user?._id,

            meta: {
                message: ` accepted organization invitation `,
                organizationName: invitation?.organization?.name,
                organizationId: invitation?.organization?._id,
                organizationLogo: invitation?.organization?.logo,
                organizationDescription: invitation?.organization?.description,
                organizationAdmin: invitation?.organization?.orgAdmin,
            },

            visibility: ['organization_admin', 'workspace_owner']
        })

        return res.status(200).json({
            message: acceptedDirectly ? 'Invitation accepted and added to organization' : 'Invitation accepted, pending workspace approval',
            invitation,
            success: true
        })

    } catch (error) {
        if (error?.code === 11000) {
            return res.status(409).json({ message: 'Duplicate membership or invitation conflict', success: false })
        }
        return res.status(500).json({ message: 'server error in accept organization invitation api', success: false })
    } finally {
        await session.endSession()
    }
}


// user decline the organization invitation : [POST] [user route]
// Route: ../api/organization/user_decline_invitation/:invitationid
export let user_decline_organization_invitation = async (req, res) => {
    try {
        let user = req.user
        if (!user || !mongoose.Types.ObjectId.isValid(user?._id)) {
            return res.status(401).json({ message: 'Please provide an authenticated user', success: false })
        }

        let invitation_id = req.params.invitationid
        if (!invitation_id || !mongoose.Types.ObjectId.isValid(invitation_id)) {
            return res.status(400).json({ message: 'Invalid invitation ID', success: false })
        }

        let invitation = await organizationInvitation.findOne({
            _id: invitation_id,
            invitedEmail: user?.email.toLowerCase().trim(),
            status: 'pending_user_response',
            expiresAt: { $gt: new Date() }
        })
        if (!invitation) return res.status(404).json({ message: 'Invitation not found or invitation is expired', success: false })

        invitation.status = 'declined'
        await invitation.save()

        // create workspace activity for workspace owner
        await workspace_activity({
            workspace: invitation?.workspace,
            actor: user?._id,
            type: 'user decline organization invitation',
            meta: {
                message: `${user?.name} declined organization invitation from ${invitation?.organization?.name} organization`,
                orgName: invitation?.organization?.name,
                organizationId: invitation?.organization?._id,
                userName: user?.name,
                userEmail: user?.email
            },
            visibility: 'workspace_owner'
        })

        // create organization activity for invitation declined
        await create_organization_activity({
            organization: invitation?.organization,
            workspace: invitation?.workspace,
            actor: user?._id,

            meta: {
                message: `${user?.name} declined organization invitation`,
                organizationName: invitation?.organization?.name,
                organizationId: invitation?.organization?._id,
                organizationLogo: invitation?.organization?.logo,
                organizationDescription: invitation?.organization?.description,
                organizationAdmin: invitation?.organization?.orgAdmin,
            },

            visibility: ['organization_admin', 'workspace_owner']
        })

        return res.status(200).json({ message: 'Invitation declined', success: true })
    } catch (error) {
        return res.status(500).json({ message: 'server error', success: false })
    }
}


// workspace owner get the pending invitation in his workspace (for workspace approval) : [GET] [workspace owner route]
// Route: ../api/organization/owner_pending_invitations/:organizationid
// Returns => invitations (grouped by user)
export let get_owner_pending_invitations = async (req, res) => {
    try {
        let user = req.user
        if (!user || !mongoose.Types.ObjectId.isValid(user?._id)) {
            return res.status(401).json({ message: 'Please provide an authenticated user', success: false })
        }

        let organization_id = req.params.organizationid
        if (!organization_id || !mongoose.Types.ObjectId.isValid(organization_id)) {
            return res.status(400).json({ message: 'Please provide a valid organization id', success: false })
        }

        let is_valid_organization = await organizationModel.findById(organization_id).select('workspace').lean()
        if (!is_valid_organization) {
            return res.status(404).json({ message: 'Organization not found', success: false })
        }

        let owner_membership = await workspaceMemberShip.findOne({
            user: user?._id,
            workspace: is_valid_organization.workspace,
            role: 'workspace_owner'
        }).lean()
        if (!owner_membership) {
            return res.status(403).json({ message: 'Not authorized: only workspace owner can view pending approvals', success: false })
        }

        // Find all pending_workspace_approval invitations across this workspace that haven't expired
        let pending_invitations = await organizationInvitation.find({
            workspace: is_valid_organization.workspace,
            status: 'pending_workspace_approval',
            expiresAt: { $gt: new Date() }
        })
            .populate('workspace', 'name description logo')
            .populate('organization', 'name description logo orgAdmin')
            .populate('invitedBy', 'name email online')
            .populate('acceptedBy', 'name email avatar online')
            .sort({ createdAt: -1 })
            .lean()

        // Group by user (invitedEmail) so owner sees one row per user with all requesting orgs
        let groupedMap = new Map()
        for (let inv of pending_invitations) {
            let emailKey = inv?.invitedEmail?.trim()?.toLowerCase()
            if (!emailKey) continue

            if (!groupedMap.has(emailKey)) {
                groupedMap.set(emailKey, {
                    _id: inv._id,
                    invitedEmail: emailKey,
                    acceptedBy: inv.acceptedBy || null,
                    workspace: inv.workspace,
                    organizations: [],
                    invitationIds: [],
                    createdAt: inv.createdAt,
                    expiresAt: inv.expiresAt
                })
            }

            let entry = groupedMap.get(emailKey)
            entry.invitationIds.push(inv._id)
            if (inv.organization && !entry.organizations.some(org => org._id.toString() === inv.organization._id.toString())) {
                entry.organizations.push(inv.organization)
            }
            if (!entry.acceptedBy && inv.acceptedBy) {
                entry.acceptedBy = inv.acceptedBy
            }
        }

        return res.status(200).json({
            invitations: Array.from(groupedMap.values()),
            success: true
        })

    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: 'server error in get owner pending invitations api',
            success: false
        })
    }
}


// workspace owner accept user invitations for workspace approval : [PATCH] [workspace owner route]
// Route: ../api/organization/workspace_approve_invitation/:workspaceid/:invitationid
export let approve_invitation_by_workspace_owner = async (req, res) => {
    let session = await mongoose.startSession()
    try {
        let user = req.user
        if (!user || !mongoose.Types.ObjectId.isValid(user?._id)) {
            return res.status(401).json({ message: "Provide a valid user", success: false })
        }

        let workspace_id = req.params.workspaceid
        if (!workspace_id || !mongoose.Types.ObjectId.isValid(workspace_id)) {
            return res.status(400).json({ message: 'Provide a valid workspace id', success: false })
        }

        let invitation_id = req.params.invitationid
        if (!invitation_id || !mongoose.Types.ObjectId.isValid(invitation_id)) {
            return res.status(400).json({ message: 'Provide a valid invitation id', success: false })
        }

        let workspace_membership = await workspaceMemberShip.findOne({
            user: user?._id,
            workspace: workspace_id,
            role: 'workspace_owner'
        })
        if (!workspace_membership) {
            return res.status(403).json({ message: 'Not authorized to approve for this workspace', success: false })
        }

        let errorResult = null
        let primaryInvitation = null
        let resolvedInvitations = []
        let invited_user = null
        let addedToWorkspace = false

        await session.withTransaction(async () => {
            let invitation = await organizationInvitation.findOne({
                _id: invitation_id,
                workspace: workspace_id
            }).populate('organization', 'name description logo orgAdmin').populate('workspace', 'name description logo').populate('invitedBy', 'name email online').session(session)

            if (!invitation) {
                errorResult = { status: 404, message: 'Invitation not found' }
                return
            }

            if (invitation.status !== 'pending_workspace_approval') {
                errorResult = { status: 400, message: 'Invitation is not pending workspace approval' }
                return
            }

            if (invitation.expiresAt <= new Date()) {
                invitation.status = 'expired'
                await invitation.save({ session })
                errorResult = { status: 400, message: 'Invitation has expired' }
                return
            }

            let targetWorkspaceId = invitation?.workspace?._id || workspace_id
            let targetOrganizationId = invitation?.organization?._id || invitation?.organization

            if (!targetOrganizationId) {
                errorResult = { status: 404, message: 'Organization not found for this invitation' }
                return
            }

            let normalizedEmail = invitation?.invitedEmail?.toLowerCase().trim()
            invited_user = invitation?.acceptedBy
                ? await userModel.findById(invitation?.acceptedBy).session(session)
                : await userModel.findOne({ email: normalizedEmail }).session(session)

            if (!invited_user) {
                errorResult = { status: 404, message: 'Invited user not found' }
                return
            }

            let targetUserId = invited_user._id

            let existing_workspace_membership = await workspaceMemberShip.findOne({
                user: targetUserId,
                workspace: targetWorkspaceId
            }).session(session)

            if (!existing_workspace_membership) {
                addedToWorkspace = true
            }

            // Idempotently add user to workspace
            await workspaceMemberShip.findOneAndUpdate(
                { user: targetUserId, workspace: targetWorkspaceId },
                {
                    $setOnInsert: {
                        user: targetUserId,
                        workspace: targetWorkspaceId,
                        role: 'workspace_member'
                    }
                },
                { upsert: true, new: true, session }
            )

            // Resolve this invitation AND all other pending_workspace_approval org invites for this user in this workspace
            // Plain 'pending' invites are NOT touched.
            let pendingApprovals = await organizationInvitation.find({
                workspace: targetWorkspaceId,
                invitedEmail: normalizedEmail,
                status: 'pending_workspace_approval',
                expiresAt: { $gt: new Date() }
            }).populate('organization', 'name description logo orgAdmin').session(session)

            for (let inv of pendingApprovals) {
                let orgId = inv?.organization?._id || inv?.organization
                let orgRole = inv?.role === 'organization_owner' ? 'organization_admin' : 'organization_member'

                await organizationMembership.findOneAndUpdate(
                    { organization: orgId, user: targetUserId },
                    {
                        $setOnInsert: {
                            user: targetUserId,
                            workspace: targetWorkspaceId,
                            organization: orgId,
                            role: orgRole
                        }
                    },
                    { upsert: true, new: true, session }
                )

                inv.status = 'accepted'
                if (!inv.acceptedBy) {
                    inv.acceptedBy = targetUserId
                }
                await inv.save({ session })
                resolvedInvitations.push(inv)
                if (inv._id.toString() === invitation._id.toString()) {
                    primaryInvitation = inv
                }
            }

            if (!primaryInvitation) {
                primaryInvitation = invitation
            }
        })

        if (errorResult) {
            return res.status(errorResult.status).json({ message: errorResult.message, success: false })
        }

        let targetWorkspaceId = primaryInvitation?.workspace?._id || workspace_id
        let targetUserId = invited_user._id

        // create workspace activity for workspace owner
        let orgNames = resolvedInvitations?.map(inv => inv?.organization?.name).filter(Boolean).join(', ')
        await workspace_activity({
            workspace: targetWorkspaceId,
            actor: user?._id,
            targetUser: targetUserId,
            type: 'organization invitation approved',
            meta: {
                message: `approved the invitation for ${invited_user?.name} (${invited_user?.email}) to join "${orgNames || primaryInvitation?.organization?.name}" organization${addedToWorkspace ? ` and added ${invited_user?.name} to the workspace` : ''}`,
                orgName: orgNames || primaryInvitation?.organization?.name,
                organizationId: primaryInvitation?.organization?._id || primaryInvitation?.organization
            },
            visibility: 'workspace_owner'
        })

        // create organization activity for each resolved invitation
        for (let inv of resolvedInvitations) {
            let orgId = inv?.organization?._id || inv?.organization
            await create_organization_activity({
                organization: orgId,
                workspace: targetWorkspaceId,
                actor: user?._id,
                targetUser: targetUserId,

                meta: {
                    message: `${user?.name} approved organization invitation for "${invited_user?.name}" with email ${invited_user?.email}, and ${invited_user?.name} is now a member of the organization`,
                    organizationName: inv?.organization?.name,
                    organizationId: orgId,
                    organizationLogo: inv?.organization?.logo,
                    organizationDescription: inv?.organization?.description,
                    organizationAdmin: inv?.organization?.orgAdmin,
                },

                visibility: ['organization_admin', 'workspace_owner']
            })
        }

        return res.status(200).json({
            message: 'Invitation approved and memberships created',
            invitation: primaryInvitation,
            resolvedCount: resolvedInvitations.length,
            success: true
        });
    } catch (error) {
        if (error?.code === 11000) {
            return res.status(409).json({ message: 'Duplicate membership or invitation conflict', success: false });
        }
        console.log(error);
        return res.status(500).json({ message: 'server error in approve organization invitation api', success: false });
    } finally {
        await session.endSession()
    }
}


// workspace owner reject user invitations for workspace : [GET] [workspace owner route]
// Route: ../api/organization/reject_invitation/:workspaceid/:invitationid
export let reject_invitation_by_workspace_owner = async (req, res) => {
    try {
        let user = req.user
        if (!user || !mongoose.Types.ObjectId.isValid(user?._id)) {
            return res.status(400).json({ message: "Please provide a valid user", success: false })
        }

        let workspace_id = req.params.workspaceid
        if (!workspace_id || !mongoose.Types.ObjectId.isValid(workspace_id)) {
            return res.status(400).json({ message: 'Invalid workspace ID', success: false })
        }

        let invitation_id = req.params.invitationid
        if (!invitation_id || !mongoose.Types.ObjectId.isValid(invitation_id)) {
            return res.status(400).json({ message: 'Invalid invitation ID', success: false })
        }

        let invitation = await organizationInvitation.findOne({
            _id: invitation_id,
            workspace: workspace_id
        }).populate('workspace', 'name logo').populate('organization', 'name logo').populate('invitedBy', 'name email online')
        if (!invitation) return res.status(404).json({ message: 'Invitation not found or invitation is expired', success: false })

        let workspace_membership = await workspaceMemberShip.findOne({ user: user?._id, workspace: invitation.workspace, role: { $in: ['workspace_owner'] } })
        if (!workspace_membership) {
            return res.status(403).json({ message: 'Not authorized to reject for this workspace', success: false });
        }

        if (invitation?.status !== 'pending_workspace_approval') {
            return res.status(400).json({ message: 'Invitation not pending approval', success: false })
        }

        if (invitation.expiresAt <= new Date()) {
            invitation.status = 'expired'
            await invitation.save()
            return res.status(400).json({ message: 'Invitation has expired', success: false })
        }

        let invited_user = invitation?.acceptedBy
            ? await userModel.findById(invitation.acceptedBy)
            : await userModel.findOne({ email: invitation?.invitedEmail?.toLowerCase().trim() })

        invitation.status = 'workspace_rejected'
        await invitation.save()

        // create workspace activity for workspace owner
        await workspace_activity({
            workspace: invitation?.workspace,
            actor: user?._id,
            type: 'organization invitation rejected',
            meta: {
                message: `rejected the invitation for "${invited_user?.name}" with email "${invited_user?.email || invitation?.invitedEmail}" to join "${invitation?.organization?.name}" organization`,
                orgName: invitation?.organization?.name,
                organizationId: invitation?.organization?._id
            },
            visibility: 'workspace_owner'
        })

        // create organization activity for invitation rejected
        await create_organization_activity({
            organization: invitation?.organization,
            workspace: invitation?.workspace,
            actor: user?._id,
            targetUser: invited_user?._id || invitation?.acceptedBy,
            meta: {
                message: `${user?.name} rejected organization invitation for "${invited_user?.name || invitation?.invitedEmail}" with email ${invited_user?.email || invitation?.invitedEmail}`,
                organizationName: invitation?.organization?.name,
                organizationId: invitation?.organization?._id,
                organizationLogo: invitation?.organization?.logo,
                organizationDescription: invitation?.organization?.description,
                organizationAdmin: invitation?.organization?.orgAdmin,
            },
            visibility: ['organization_admin', 'workspace_owner']
        })

        return res.status(200).json({ message: 'Invitation rejected by workspace', success: true })

    } catch (error) {
        return res.status(500).json({ message: 'server error', success: false })
    }
}


// organization admin resend invitation to user : [PATCH] [organization admin route]
// Route: ../api/organization/resend_invitation/:workspaceid/:organizationid/:invitationid
export let resend_invitation = async (req, res) => {
    try {
        let user = req.user
        if (!user || !mongoose.Types.ObjectId.isValid(user?._id)) {
            return res.status(400).json({ message: "Please provide a valid user", success: false })
        }

        let invitation_id = req.params.invitationid
        if (!invitation_id || !mongoose.Types.ObjectId.isValid(invitation_id)) {
            return res.status(400).json({ message: 'Please provide a valid invitation id', success: false })
        }

        let workspace_id = req.params.workspaceid
        if (!workspace_id || !mongoose.Types.ObjectId.isValid(workspace_id)) {
            return res.status(400).json({ message: 'Please provide a valid workspace id', success: false })
        }

        let organization_id = req.params.organizationid
        if (!organization_id || !mongoose.Types.ObjectId.isValid(organization_id)) {
            return res.status(400).json({ message: 'Please provide a valid organization id', success: false })
        }

        let invitation = await organizationInvitation.findOne({
            _id: invitation_id,
            workspace: workspace_id,
            organization: organization_id,
            status: { $nin: ['pending', 'pending_workspace_approval', 'accepted'] }
        }).populate('workspace', 'name logo').populate('organization', 'name logo description orgAdmin').populate('invitedBy', 'name email online')
        if (!invitation) return res.status(404).json({ message: 'Invitation not found or cannot be resent', success: false })

        let user_membership_in_ws = await workspaceMemberShip.findOne({ user: user?._id, workspace: workspace_id, role: 'workspace_owner' })
        let user_membership_in_org = await organizationMembership.findOne({ user: user?._id, workspace: workspace_id, organization: organization_id, role: 'organization_admin' })
        if (!user_membership_in_org && user_membership_in_ws?.role !== 'workspace_owner') {
            return res.status(403).json({ message: 'Not authorized to resend invitation for this organization', success: false })
        }

        let invitedEmail = invitation?.invitedEmail?.trim().toLowerCase()
        let invitedUser = await userModel.findOne({ email: invitedEmail }).select('_id name email')
        if (invitedUser) {
            let alreadyInOrg = await organizationMembership.findOne({
                user: invitedUser._id,
                workspace: workspace_id,
                organization: organization_id
            })
            if (alreadyInOrg) {
                return res.status(409).json({ message: 'User is already a member of this organization', success: false })
            }
        }

        // Check for open workspace invitation
        let existing_workspace_invitation = await workspaceInvitation.findOne({
            workspace: workspace_id,
            invitedEmail,
            status: 'pending',
            expiresAt: { $gt: new Date() }
        })
        if (existing_workspace_invitation) {
            return res.status(409).json({ message: 'This user already has a pending workspace invitation for this workspace', success: false })
        }

        // Expire stale org invitations, then ensure no active org invitation exists
        await expire_stail_organization_invitations(organization_id, invitedEmail)
        let active_org_invitation = await organizationInvitation.findOne({
            workspace: workspace_id,
            organization: organization_id,
            invitedEmail,
            status: { $in: ['pending', 'pending_workspace_approval'] },
            expiresAt: { $gt: new Date() }
        })
        if (active_org_invitation) {
            return res.status(409).json({ message: 'This user already has an active invitation for this organization', success: false })
        }

        // Always create a NEW invitation document so canceled/rejected/declined/expired history is preserved
        let newInvitation = await organizationInvitation.create({
            invitedBy: user?._id,
            invitedEmail,
            organization: organization_id,
            workspace: workspace_id,
            role: invitation?.role || 'organization_member',
            status: 'pending',
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        })

        // create workspace activity for workspace owner
        await workspace_activity({
            workspace: invitation?.workspace?._id || workspace_id,
            actor: user?._id,
            type: 'organization invitation resent',
            meta: {
                message: ` resent organization invitation from "${invitation?.organization?.name}" organization for "${invitedUser?.name}" with email "${invitedUser?.email}"`,
                orgName: invitation?.organization?.name,
                organizationId: invitation?.organization?._id || organization_id
            },
            visibility: 'workspace_owner'
        })

        // create organization activity for invitation resent
        await create_organization_activity({
            organization: invitation?.organization?._id || organization_id,
            workspace: invitation?.workspace?._id || workspace_id,
            actor: user?._id,
            targetUser: invitedUser?._id || invitation?.invitedBy?._id,

            meta: {
                message: ` resent organization invitation to ${invitedUser?.name} with email ${invitedUser?.email}`,
                organizationName: invitation?.organization?.name,
                organizationId: invitation?.organization?._id || organization_id,
                organizationLogo: invitation?.organization?.logo,
                organizationDescription: invitation?.organization?.description,
                organizationAdmin: invitation?.organization?.orgAdmin,
            },

            visibility: ['organization_admin', 'workspace_owner']
        })

        return res.status(200).json({ message: 'Invitation resent successfully', invitation: newInvitation, success: true })
    } catch (error) {
        if (error?.code === 11000) {
            return res.status(409).json({ message: 'This user already has an active invitation for this organization', success: false })
        }
        return res.status(500).json({ message: 'server error', success: false })
    }
}


// user leave organization : [PATCH] [user route]
// Route: ../api/organization/leave_organization/:workspaceid/:organizationid
// Requires an authenticated user
export let user_leave_organization = async (req, res) => {
    try {
        let user = req.user
        if (!user || !mongoose.Types.ObjectId.isValid(user?._id)) {
            return res.status(400).json({ message: "Please provide a valid user", success: false })
        }

        let workspace_id = req.params.workspaceid
        if (!workspace_id || !mongoose.Types.ObjectId.isValid(workspace_id)) {
            return res.status(400).json({ message: 'Please provide a valid workspace id', success: false })
        }

        let organization_id = req.params.organizationid
        if (!organization_id || !mongoose.Types.ObjectId.isValid(organization_id)) {
            return res.status(400).json({ message: 'Please provide a valid organization id', success: false })
        }

        let org_membership = await organizationMembership.findOne({ user: user?._id, workspace: workspace_id, organization: organization_id, role: 'organization_member' })
            .populate('organization', 'name description logo orgAdmin').populate('user', 'name email online')

        if (!org_membership) {
            return res.status(404).json({ message: 'Not found any organization membership', success: false })
        }

        if (org_membership.role === 'organization_owner') {
            return res.status(400).json({ message: 'Organization owner cannot leave the organization', success: false })
        }

        let result = await organizationMembership.deleteOne({ user: user?._id, workspace: workspace_id, organization: organization_id })

        if (result.deletedCount === 0) {
            return res.status(404).json({ message: 'Not found any organization membership to delete', success: false })
        }

        // create workspace activity for workspace owner
        await workspace_activity({
            workspace: workspace_id,
            actor: user?._id,
            type: 'organization member left',
            meta: {
                message: `${user?.name} left the ${org_membership?.organization?.name} organization`,
                organizationId: organization_id,
                workspaceId: workspace_id,
                userId: user?._id,
                userName: user?.name,
                userEmail: user?.email
            },
            visibility: 'workspace_owner'
        })

        // create organization activity for user leaving the organization
        await create_organization_activity({
            organization: organization_id,
            workspace: workspace_id,
            actor: user?._id,
            meta: {
                message: ` left the organization`,
                organizationId: organization_id,
                workspaceId: workspace_id,
                userId: user?._id,
                userName: user?.name,
                userEmail: user?.email
            },
            visibility: ['organization_admin', 'workspace_owner']
        })

        return res.status(200).json({ message: 'User left organization successfully', success: true })
    } catch (error) {
        return res.status(500).json({ message: 'server error', success: false })
    }
}


// organization admin remove organization member : [PATCH] [organization admin route]
// Route: ../api/organization/remove_member/:workspaceid/:organizationid/:memberid
export let remove_user_from_organization = async (req, res) => {
    try {
        let user = req.user
        if (!user || !mongoose.Types.ObjectId.isValid(user?._id)) {
            return res.status(400).json({ message: "Please provide a valid user", success: false })
        }

        let workspace_id = req.params.workspaceid
        if (!workspace_id || !mongoose.Types.ObjectId.isValid(workspace_id)) {
            return res.status(400).json({ message: 'Please provide a valid workspace id', success: false })
        }

        let organization_id = req.params.organizationid
        if (!organization_id || !mongoose.Types.ObjectId.isValid(organization_id)) {
            return res.status(400).json({ message: 'Please provide a valid organization id', success: false })
        }

        let memberid = req.params.memberid
        if (!memberid || !mongoose.Types.ObjectId.isValid(memberid)) {
            return res.status(400).json({ message: 'Please provide a valid member id', success: false })
        }

        let org_membership = await organizationMembership.findOne({ user: user?._id, workspace: workspace_id, organization: organization_id, role: 'organization_owner' })
        if (!org_membership) {
            return res.status(403).json({ message: 'Not authorized to remove user from organization', success: false })
        }

        if (memberid === user?._id) {
            return res.status(400).json({ message: 'You cannot remove yourself from the organization', success: false })
        }

        let member_membership = await organizationMembership.findOne({ user: memberid, workspace: workspace_id, organization: organization_id, role: 'organization_member' })
            .populate('user', 'name email online').populate('organization', 'name description logo orgAdmin')

        if (!member_membership) {
            return res.status(404).json({ message: 'Not found any organization membership', success: false })
        }

        let result = await organizationMembership.deleteOne({ user: memberid, workspace: workspace_id, organization: organization_id })

        if (result.deletedCount === 0) {
            return res.status(404).json({ message: 'Not found any organization membership to delete', success: false })
        }

        // create workspace activity for workspace owner
        await workspace_activity({
            workspace: workspace_id,
            actor: user?._id,
            targetUser: member_membership.user?._id,
            type: 'organization member removed',

            meta: {
                message: `${user?.name} removed ${member_membership.user?.name} from ${member_membership?.organization?.name} organization`,
                organizationId: organization_id,
                workspaceId: workspace_id,
                userId: memberid
            },
            visibility: 'workspace_owner'
        })

        // create organization activity for removing member from organization
        await create_organization_activity({
            organization: organization_id,
            workspace: workspace_id,
            actor: user?._id,
            targetUser: memberid,

            meta: {
                message: ` removed ${member_membership.user?.name} from organization`,
                organizationId: organization_id,
                workspaceId: workspace_id,
                userId: memberid
            },
            visibility: ['organization_admin', 'workspace_owner']
        })

        return res.status(200).json({
            message: 'User removed from organization successfully',
            success: true
        })

    } catch (error) {
        console.log(error)
        return res.status(500).json({ message: 'server error in remove user from organization api', success: false })
    }
}



// general routes : [get]
// Route: ../api/organization/total_members/:workspaceid/:organizationid
export let total_org_members = async (req, res) => {
    try {
        let user = req.user
        if (!user || !mongoose.Types.ObjectId.isValid(user?._id)) {
            return res.status(401).json({ message: 'Please provide an authenticated user', success: false })
        }

        let workspace_id = req.params.workspaceid
        if (!workspace_id || !mongoose.Types.ObjectId.isValid(workspace_id)) {
            return res.status(400).json({ message: 'Please provide a valid workspace id', success: false })
        }

        let organization_id = req.params.organizationid
        if (!organization_id || !mongoose.Types.ObjectId.isValid(organization_id)) {
            return res.status(400).json({ message: 'Please provide a valid organization id', success: false })
        }

        let user_membership_in_workspace = await workspaceMemberShip.findOne({ user: user?._id, workspace: workspace_id })
        if (!user_membership_in_workspace) {
            return res.status(403).json({ message: 'You are not a member of this workspace', success: false })
        }

        let user_membership_in_org = await organizationMembership.findOne({
            user: user?._id,
            workspace: workspace_id,
            organization: organization_id
        })
        if (!user_membership_in_org && user_membership_in_workspace?.role !== 'workspace_owner') {
            return res.status(403).json({ message: 'You are not a member of this organization', success: false })
        }

        let {query, sort} = req.query

        let totalMembers = await organizationMembership.find({
            workspace: workspace_id,
            organization: organization_id
        }).populate('user', 'name email online')

        let members_count = await organizationMembership.countDocuments({
            workspace: workspace_id,
            organization: organization_id
        })

        return res.status(200).json({
            totalMembersCount: totalMembers.length,
            members: totalMembers,
            count: members_count,
            success: true
        })

    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: 'server error in total organization members api',
            success: false
        })
    }
}


