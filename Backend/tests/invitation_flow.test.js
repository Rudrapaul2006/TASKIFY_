import test, { after, before, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import mongoose from 'mongoose'

import userModel from '../Models/user.model.js'
import { workspaceInvitation, workspaceMemberShip, workspaceModel } from '../Models/workspace.model.js'
import { organizationInvitation, organizationMembership, organizationModel } from '../Models/organization.model.js'
import {
    approve_invitation_by_workspace_owner,
    cancel_invitation,
    get_owner_pending_invitations,
    reject_invitation_by_workspace_owner,
    resend_invitation,
    search_user_for_invitation,
    send_invitation_to_user,
    user_accept_organization_invitation
} from '../Controllers/organization.controller.js'
import {
    accept_workspace_invitation,
    invite_user_in_workspace
} from '../Controllers/workspace.controller.js'
import { redisClient } from '../Utils/RedisClint.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(__dirname, '../.env') })

function makeRes() {
    let statusCode = 200
    let body = null
    return {
        status(code) {
            statusCode = code
            return this
        },
        json(payload) {
            body = payload
            return this
        },
        get result() {
            return { status: statusCode, body }
        }
    }
}

async function callController(fn, req) {
    const res = makeRes()
    await fn(req, res)
    return res.result
}

const TEST_DB_NAME = `taskify_invitation_test_${Date.now()}`

before(async () => {
    const mongoUrl = process.env.MONGO_URL
    assert.ok(mongoUrl, 'MONGO_URL must be set in Backend/.env to run integration tests')
    await mongoose.connect(mongoUrl, { dbName: TEST_DB_NAME })
    await Promise.all([
        userModel.syncIndexes(),
        workspaceModel.syncIndexes(),
        workspaceMemberShip.syncIndexes(),
        workspaceInvitation.syncIndexes(),
        organizationModel.syncIndexes(),
        organizationMembership.syncIndexes(),
        organizationInvitation.syncIndexes()
    ])
})

after(async () => {
    if (mongoose.connection.readyState === 1) {
        await mongoose.connection.dropDatabase()
        await mongoose.disconnect()
    }
    try {
        redisClient.disconnect(false)
    } catch (_) {}
})

async function seedFixture() {
    const ts = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
    const owner = await userModel.create({ name: 'Owner', email: `owner_${ts}@test.com`, password: 'secret' })
    const adminA = await userModel.create({ name: 'AdminA', email: `admina_${ts}@test.com`, password: 'secret' })
    const adminB = await userModel.create({ name: 'AdminB', email: `adminb_${ts}@test.com`, password: 'secret' })
    const invitee = await userModel.create({ name: 'Invitee', email: `invitee_${ts}@test.com`, password: 'secret' })

    const ws1 = await workspaceModel.create({ name: `WS1_${ts}`, workspaceOwner: owner._id })
    const ws2 = await workspaceModel.create({ name: `WS2_${ts}`, workspaceOwner: owner._id })

    await workspaceMemberShip.create([
        { user: owner._id, workspace: ws1._id, role: 'workspace_owner' },
        { user: adminA._id, workspace: ws1._id, role: 'workspace_member' },
        { user: adminB._id, workspace: ws1._id, role: 'workspace_member' },
        { user: owner._id, workspace: ws2._id, role: 'workspace_owner' }
    ])

    const orgA = await organizationModel.create({ name: `OrgA_${ts}`, workspace: ws1._id, orgAdmin: adminA._id })
    const orgB = await organizationModel.create({ name: `OrgB_${ts}`, workspace: ws1._id, orgAdmin: adminB._id })
    const orgC = await organizationModel.create({ name: `OrgC_${ts}`, workspace: ws1._id, orgAdmin: adminA._id })
    const orgOtherWs = await organizationModel.create({ name: `OrgOther_${ts}`, workspace: ws2._id, orgAdmin: owner._id })

    await organizationMembership.create([
        { user: adminA._id, workspace: ws1._id, organization: orgA._id, role: 'organization_admin' },
        { user: adminB._id, workspace: ws1._id, organization: orgB._id, role: 'organization_admin' },
        { user: adminA._id, workspace: ws1._id, organization: orgC._id, role: 'organization_admin' },
        { user: owner._id, workspace: ws2._id, organization: orgOtherWs._id, role: 'organization_admin' }
    ])

    return { owner, adminA, adminB, invitee, ws1, ws2, orgA, orgB, orgC, orgOtherWs }
}

beforeEach(async () => {
    await Promise.all([
        organizationInvitation.deleteMany({}),
        organizationMembership.deleteMany({}),
        organizationModel.deleteMany({}),
        workspaceInvitation.deleteMany({}),
        workspaceMemberShip.deleteMany({}),
        workspaceModel.deleteMany({}),
        userModel.deleteMany({})
    ])
})

test('1. Owner workspace invite blocked by pending and pending_workspace_approval org invite with distinct 409 messages', async () => {
    const { owner, adminA, invitee, ws1, orgA } = await seedFixture()

    const orgSend = await callController(send_invitation_to_user, {
        user: adminA,
        params: { workspaceid: ws1._id.toString(), organizationid: orgA._id.toString() },
        body: { invited_user_email: invitee.email }
    })
    assert.equal(orgSend.status, 200)

    // Blocked while org invite is pending
    const wsBlockedPending = await callController(invite_user_in_workspace, {
        user: owner,
        params: { workspaceid: ws1._id.toString() },
        body: { email: invitee.email }
    })
    assert.equal(wsBlockedPending.status, 409)
    assert.match(wsBlockedPending.body.message, /pending organization invitation/i)

    // Invitee accepts org invite -> becomes pending_workspace_approval
    const acceptOrg = await callController(user_accept_organization_invitation, {
        user: invitee,
        params: { invitationid: orgSend.body.invitation._id.toString() }
    })
    assert.equal(acceptOrg.status, 200)

    // Blocked while org invite is pending_workspace_approval with distinct message
    const wsBlockedApproval = await callController(invite_user_in_workspace, {
        user: owner,
        params: { workspaceid: ws1._id.toString() },
        body: { email: invitee.email }
    })
    assert.equal(wsBlockedApproval.status, 409)
    assert.match(wsBlockedApproval.body.message, /waiting for your approval/i)
    assert.notEqual(wsBlockedApproval.body.message, wsBlockedPending.body.message)
})

test('2. Admin org invite blocked by pending workspace invite (409) and search_for_invitation flags it', async () => {
    const { owner, adminA, invitee, ws1, orgA } = await seedFixture()

    const wsSend = await callController(invite_user_in_workspace, {
        user: owner,
        params: { workspaceid: ws1._id.toString() },
        body: { email: invitee.email }
    })
    assert.equal(wsSend.status, 200)

    const searchRes = await callController(search_user_for_invitation, {
        user: adminA,
        params: { workspaceid: ws1._id.toString(), organizationid: orgA._id.toString() },
        query: { email: invitee.email }
    })
    assert.equal(searchRes.status, 200)
    assert.equal(searchRes.body.users[0].has_active_workspace_invitation, true)
    assert.ok(searchRes.body.users[0].message)

    const orgSend = await callController(send_invitation_to_user, {
        user: adminA,
        params: { workspaceid: ws1._id.toString(), organizationid: orgA._id.toString() },
        body: { invited_user_email: invitee.email }
    })
    assert.equal(orgSend.status, 409)
    assert.match(orgSend.body.message, /pending workspace invitation/i)
})

test('3. Org A + Org B accepted -> owner approves A -> user in workspace + both orgs, plain pending Org C untouched, other workspaces untouched', async () => {
    const { owner, adminA, adminB, invitee, ws1, ws2, orgA, orgB, orgC, orgOtherWs } = await seedFixture()

    // Send Org A, Org B, Org C in WS1 and OrgOther in WS2
    const sendA = await callController(send_invitation_to_user, {
        user: adminA,
        params: { workspaceid: ws1._id.toString(), organizationid: orgA._id.toString() },
        body: { invited_user_email: invitee.email }
    })
    const sendB = await callController(send_invitation_to_user, {
        user: adminB,
        params: { workspaceid: ws1._id.toString(), organizationid: orgB._id.toString() },
        body: { invited_user_email: invitee.email }
    })
    const sendC = await callController(send_invitation_to_user, {
        user: adminA,
        params: { workspaceid: ws1._id.toString(), organizationid: orgC._id.toString() },
        body: { invited_user_email: invitee.email }
    })
    const sendOtherWs = await callController(send_invitation_to_user, {
        user: owner,
        params: { workspaceid: ws2._id.toString(), organizationid: orgOtherWs._id.toString() },
        body: { invited_user_email: invitee.email }
    })
    assert.equal(sendA.status, 200)
    assert.equal(sendB.status, 200)
    assert.equal(sendC.status, 200)
    assert.equal(sendOtherWs.status, 200)

    // Invitee accepts A, B, and OtherWs (leaves C as plain pending)
    await callController(user_accept_organization_invitation, {
        user: invitee,
        params: { invitationid: sendA.body.invitation._id.toString() }
    })
    await callController(user_accept_organization_invitation, {
        user: invitee,
        params: { invitationid: sendB.body.invitation._id.toString() }
    })
    await callController(user_accept_organization_invitation, {
        user: invitee,
        params: { invitationid: sendOtherWs.body.invitation._id.toString() }
    })

    // Owner pending list groups A & B into one row
    const ownerPending = await callController(get_owner_pending_invitations, {
        user: owner,
        params: { organizationid: orgA._id.toString() }
    })
    assert.equal(ownerPending.status, 200)
    assert.equal(ownerPending.body.invitations.length, 1)
    assert.equal(ownerPending.body.invitations[0].organizations.length, 2)

    // Owner approves A -> resolves both A and B in WS1
    const approveRes = await callController(approve_invitation_by_workspace_owner, {
        user: owner,
        params: {
            workspaceid: ws1._id.toString(),
            invitationid: sendA.body.invitation._id.toString()
        }
    })
    assert.equal(approveRes.status, 200)

    const ws1Member = await workspaceMemberShip.findOne({ workspace: ws1._id, user: invitee._id })
    const orgAMember = await organizationMembership.findOne({ organization: orgA._id, user: invitee._id })
    const orgBMember = await organizationMembership.findOne({ organization: orgB._id, user: invitee._id })
    const orgCMember = await organizationMembership.findOne({ organization: orgC._id, user: invitee._id })
    assert.ok(ws1Member, 'Invitee should be in WS1')
    assert.ok(orgAMember, 'Invitee should be in Org A')
    assert.ok(orgBMember, 'Invitee should be in Org B')
    assert.equal(orgCMember, null, 'Invitee should NOT be in Org C')

    const invC = await organizationInvitation.findById(sendC.body.invitation._id)
    assert.equal(invC.status, 'pending', 'Plain pending Org C invite stays pending')

    const remainingApprovals = await organizationInvitation.countDocuments({
        workspace: ws1._id,
        invitedEmail: invitee.email,
        status: 'pending_workspace_approval'
    })
    assert.equal(remainingApprovals, 0)

    // WS2 is untouched
    const ws2Member = await workspaceMemberShip.findOne({ workspace: ws2._id, user: invitee._id })
    const invOtherWs = await organizationInvitation.findById(sendOtherWs.body.invitation._id)
    assert.equal(ws2Member, null, 'WS2 membership must remain untouched')
    assert.equal(invOtherWs.status, 'pending_workspace_approval', 'WS2 org invite must remain untouched')
})

test('4. Two concurrent org sends for the same org and user -> one succeeds (200), one fails (409)', async () => {
    const { adminA, invitee, ws1, orgA } = await seedFixture()

    const req = {
        user: adminA,
        params: { workspaceid: ws1._id.toString(), organizationid: orgA._id.toString() },
        body: { invited_user_email: invitee.email }
    }

    const [r1, r2] = await Promise.all([
        callController(send_invitation_to_user, req),
        callController(send_invitation_to_user, req)
    ])

    const statuses = [r1.status, r2.status].sort()
    assert.deepEqual(statuses, [200, 409])
})

test('5. User accepts workspace invite -> joins workspace and auto-resolves pending_workspace_approval org invites in that workspace only', async () => {
    const { owner, adminA, invitee, ws1, ws2, orgA, orgOtherWs } = await seedFixture()

    // Create a pending_workspace_approval org invite in WS1 and WS2 directly, plus a workspace invite in WS1
    const orgInvWs1 = await organizationInvitation.create({
        invitedBy: adminA._id,
        invitedEmail: invitee.email,
        workspace: ws1._id,
        organization: orgA._id,
        status: 'pending_workspace_approval',
        expiresAt: new Date(Date.now() + 86400000)
    })
    const orgInvWs2 = await organizationInvitation.create({
        invitedBy: owner._id,
        invitedEmail: invitee.email,
        workspace: ws2._id,
        organization: orgOtherWs._id,
        status: 'pending_workspace_approval',
        expiresAt: new Date(Date.now() + 86400000)
    })
    const wsInv1 = await workspaceInvitation.create({
        invitedEmail: invitee.email,
        invitedUser: invitee._id,
        invitedBy: owner._id,
        workspace: ws1._id,
        status: 'pending'
    })

    const acceptWs = await callController(accept_workspace_invitation, {
        user: invitee,
        params: { invitationid: wsInv1._id.toString() }
    })
    assert.equal(acceptWs.status, 200)

    assert.ok(await workspaceMemberShip.findOne({ workspace: ws1._id, user: invitee._id }))
    assert.ok(await organizationMembership.findOne({ organization: orgA._id, user: invitee._id }))
    assert.equal((await organizationInvitation.findById(orgInvWs1._id)).status, 'accepted')
    assert.equal((await organizationInvitation.findById(orgInvWs2._id)).status, 'pending_workspace_approval')
})

test('6. Resend after cancel and after workspace reject always creates a new invitation and preserves old history', async () => {
    const { owner, adminA, invitee, ws1, orgA } = await seedFixture()

    // 1) Send -> Cancel -> Resend
    const s1 = await callController(send_invitation_to_user, {
        user: adminA,
        params: { workspaceid: ws1._id.toString(), organizationid: orgA._id.toString() },
        body: { invited_user_email: invitee.email }
    })
    assert.equal(s1.status, 200)
    const firstId = s1.body.invitation._id.toString()

    const c1 = await callController(cancel_invitation, {
        user: adminA,
        params: { workspaceid: ws1._id.toString(), organizationid: orgA._id.toString(), invitationid: firstId }
    })
    assert.equal(c1.status, 200)

    const r1 = await callController(resend_invitation, {
        user: adminA,
        params: { workspaceid: ws1._id.toString(), organizationid: orgA._id.toString(), invitationid: firstId }
    })
    assert.equal(r1.status, 200)
    const secondId = r1.body.invitation._id.toString()
    assert.notEqual(secondId, firstId)
    assert.equal((await organizationInvitation.findById(firstId)).status, 'canceled')
    assert.equal((await organizationInvitation.findById(secondId)).status, 'pending')

    // 2) User accepts second -> Owner rejects -> Resend creates third
    const a2 = await callController(user_accept_organization_invitation, {
        user: invitee,
        params: { invitationid: secondId }
    })
    assert.equal(a2.status, 200)

    const rej2 = await callController(reject_invitation_by_workspace_owner, {
        user: owner,
        params: { workspaceid: ws1._id.toString(), invitationid: secondId }
    })
    assert.equal(rej2.status, 200)

    const r2 = await callController(resend_invitation, {
        user: adminA,
        params: { workspaceid: ws1._id.toString(), organizationid: orgA._id.toString(), invitationid: secondId }
    })
    assert.equal(r2.status, 200)
    const thirdId = r2.body.invitation._id.toString()
    assert.notEqual(thirdId, secondId)
    assert.equal((await organizationInvitation.findById(secondId)).status, 'workspace_rejected')
    assert.equal((await organizationInvitation.findById(thirdId)).status, 'pending')
})
