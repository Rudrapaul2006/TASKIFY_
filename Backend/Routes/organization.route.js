import express from 'express'
import { protection } from '../Authentication/Auth.js'
import { upload } from '../Utils/Multer.js'
import {
    create_organization, get_organization, get_organization_by_id, update_organization,
    send_invitation_to_user, get_my_pending_invitations, get_owner_pending_invitations, user_accept_organization_invitation,
    user_decline_organization_invitation, approve_invitation_by_workspace_owner, reject_invitation_by_workspace_owner,
    cancel_invitation, resend_invitation,
    search_member,
    get_organization_activity,
    search_user_for_invitation,
    get_sended_invitations,
    users_org_invitation_history,
    total_org_members,
    
} from '../Controllers/organization.controller.js'

let OrganizationRouter = express.Router()

// Organization CRUD
OrganizationRouter.post('/create/:workspaceid', protection, upload.single('logo'), create_organization)
OrganizationRouter.get('/search_member/:workspaceid', protection, search_member)
OrganizationRouter.get('/get_all_organization/:workspaceid', protection, get_organization)
OrganizationRouter.get('/get_organization_by_id/:workspaceid/:organizationid', protection, get_organization_by_id)
OrganizationRouter.patch('/update_organization/:workspaceid/:organizationid', protection, upload.single('logo'), update_organization)


//search user for invitation :
OrganizationRouter.get('/organization/search_for_invitation/:workspaceid/:organizationid', protection, search_user_for_invitation)

// organization all members
OrganizationRouter.get('/org_members/:workspaceid/:organizationid', protection, total_org_members)


// organization activities
OrganizationRouter.get('/get_organization_activities/:workspaceid/:organizationid', protection, get_organization_activity)

// Organization invitations
OrganizationRouter.post('/send_invitation_to_user/:workspaceid/:organizationid', protection, send_invitation_to_user)
OrganizationRouter.get('/get_sended_invitations/:workspaceid/:organizationid', protection, get_sended_invitations ) // [workspace owner / org admin route]
OrganizationRouter.get('/org_invitation_history/:workspaceid/:organizationid', protection, users_org_invitation_history) // [workspace owner / org admin route]
OrganizationRouter.get('/get_my_pending_invitations', protection, get_my_pending_invitations) // [user]
OrganizationRouter.get('/owner_pending_invitations/:organizationid', protection, get_owner_pending_invitations)
OrganizationRouter.post('/user_accept_invitation/:invitationid', protection, user_accept_organization_invitation)
OrganizationRouter.post('/user_decline_invitation/:invitationid', protection, user_decline_organization_invitation)
OrganizationRouter.patch('/workspace_approve_invitation/:workspaceid/:invitationid', protection, approve_invitation_by_workspace_owner)
OrganizationRouter.patch('/reject_invitation/:workspaceid/:invitationid', protection, reject_invitation_by_workspace_owner)
OrganizationRouter.patch('/cancel_invitation/:workspaceid/:organizationid/:invitationid', protection, cancel_invitation) // [org admin / workspace owner]
OrganizationRouter.patch('/resend_invitation/:workspaceid/:organizationid/:invitationid', protection, resend_invitation)

export default OrganizationRouter
