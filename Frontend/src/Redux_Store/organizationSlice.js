import { createSlice, current } from "@reduxjs/toolkit";

let load_org_map = () => {
    try {
        return JSON.parse(localStorage.getItem("selected_org_by_workspace")) || {}
    } catch {
        return {}
    }
}

let organizationSlice = createSlice({
    name: 'organization',

    initialState: {
        organization: [],
        organization_loading: false,

        // organization total members :
        organization_members: [],
        organization_members_loading: false,
        organization_member_count: 0,

        selected_org: typeof window !== "undefined" ? window.localStorage.getItem("selected_org_id") : null,
        selected_org_by_workspace: load_org_map(),


        // organization activity :
        organization_activity: [],
        organization_activity_loading: false,

        // organization invitations :
        organization_invitations: [],
        organization_invitations_tab_count: {},
        organization_invitation_loading: false,

        organization_invitations_history : [],
        organization_invitations_history_loading : false
    },

    reducers: {
        set_organization: (state, action) => {
            state.organization = action.payload
        },
        set_organization_loading: (state, action) => {
            state.organization_loading = action.payload
        },

        add_organization: (state, action) => {
            state.organization.push(action.payload)
        },

        // org members count :
        set_organization_members: (state, action) => {
            state.organization_members = action.payload
        },
        set_organization_members_loading: (state, action) => {
            state.organization_members_loading = action.payload
        },
        set_organization_member_count: (state, action) => {
            state.organization_member_count = action.payload
        },

        // selected org_id stored in local storage :
        set_selected_org: (state, action) => {
            state.selected_org = action.payload

            if (action.payload) {
                localStorage.setItem("selected_org_id", action.payload)
            } else {
                localStorage.removeItem("selected_org_id")
            }
        },
        set_org_for_workspace: (state, action) => {
            let { workspace_id, org_id } = action.payload
            state.selected_org_by_workspace[workspace_id] = org_id
            localStorage.setItem("selected_org_by_workspace", JSON.stringify(state.selected_org_by_workspace))
        },


        // curd :
        update_org_details: (state, action) => {
            let target_org_id = action.payload?._id

            state.organization = state.organization.map(org => org?._id === target_org_id ? { ...org, ...action.payload } : org)
        },



        // organization activity :
        set_organization_activity: (state, action) => {
            state.organization_activity = action.payload
        },
        set_organization_activity_loading: (state, action) => {
            state.organization_activity_loading = action.payload
        },


        // organization invitations :
        set_organization_invitations: (state, action) => {
            state.organization_invitations = action.payload
        },
        set_organization_invitation_tab_count: (state, action) => {
            state.organization_invitations_tab_count = action.payload
        },

        set_organization_invitation_loading: (state, action) => {
            state.organization_invitation_loading = action.payload
        }, 

        add_organization_invitation: (state, action) => {
            state.organization_invitations.push(action.payload)
        },


        // organization invitation history :
        set_organization_invitations_history: (state, action) => {
            state.organization_invitations_history = action.payload
        },
        set_organization_invitations_history_loading: (state, action) => {
            state.organization_invitations_history_loading = action.payload
        }
    }
})

export let {
    set_organization, set_organization_loading,
    add_organization, set_organization_members, set_organization_members_loading, set_organization_member_count, set_selected_org, set_org_for_workspace, update_org_details,
    set_organization_activity, set_organization_activity_loading,
    set_organization_invitations, set_organization_invitation_loading, add_organization_invitation, set_organization_invitation_tab_count,
    set_organization_invitations_history, set_organization_invitations_history_loading
} = organizationSlice.actions
export let Add_Organization = add_organization
export default organizationSlice.reducer