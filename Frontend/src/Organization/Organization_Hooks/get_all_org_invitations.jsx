import { set_organization_invitation_loading, set_organization_invitation_tab_count, set_organization_invitations } from '@/Redux_Store/organizationSlice'
import axios from 'axios'
import React, { useCallback, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useParams } from 'react-router-dom'

const get_all_org_invitations = (enable = true, invitation_type) => {
    let dispatch = useDispatch()
    let { id: org_id } = useParams()

    let { selected_org } = useSelector(state => state.organization)
    let { selected_workspace } = useSelector(state => state.workspace)
    let active_org_id = org_id || selected_org


    let invitations = useCallback(async (show_loading = true) => {
        if (!enable || !selected_workspace || !active_org_id) return

        try {
            if (show_loading) dispatch(set_organization_invitation_loading(true))
            let res = await axios.get(`${import.meta.env.VITE_organization_endpoint}/get_sended_invitations/${selected_workspace}/${active_org_id}?tab=${invitation_type}`, { withCredentials: true })

            if (res.data?.success) {
                dispatch(set_organization_invitations(res.data.invitations || []))
                dispatch(set_organization_invitation_tab_count(res.data.counts || {}))
            }
        } catch (error) {
            dispatch(set_organization_invitations([]))
            dispatch(set_organization_invitation_tab_count({}))
            console.log(error)
        } finally {
            dispatch(set_organization_invitation_loading(false))
        }
    }, [enable , active_org_id, selected_workspace, invitation_type, dispatch])

    useEffect(() => {
        invitations()
    }, [invitations])

    return invitations
}

export default get_all_org_invitations
