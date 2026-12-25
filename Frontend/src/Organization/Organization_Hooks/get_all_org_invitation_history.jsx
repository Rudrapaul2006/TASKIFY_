import { set_organization_invitations_history, set_organization_invitations_history_loading } from '@/Redux_Store/organizationSlice'
import axios from 'axios'
import { useCallback, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useParams } from 'react-router-dom'

const get_all_org_invitation_history = (enable = true) => {
    let dispatch = useDispatch()
    let { id: org_id } = useParams()

    let { selected_workspace } = useSelector(state => state.workspace)
    let { selected_org } = useSelector(state => state.organization)
    let active_org_id = org_id || selected_org

    let get_invitation_history = useCallback(async () => {
        if (!enable || !selected_workspace || !active_org_id) {
            dispatch(set_organization_invitations_history_loading(false))
            return
        }

        dispatch(set_organization_invitations_history_loading(true))

        try {
            let res = await axios.get(`${import.meta.env.VITE_organization_endpoint}/org_invitation_history/${selected_workspace}/${active_org_id}`, { withCredentials: true })

            if (res.data.success) {
                dispatch(set_organization_invitations_history(res.data.history))
            }
        } catch (error) {
            dispatch(set_organization_invitations_history([]))
            console.log(error)
        } finally {
            dispatch(set_organization_invitations_history_loading(false))
        }
    }, [dispatch, enable, active_org_id, selected_workspace])

    useEffect(() => {
        get_invitation_history()
    }, [get_invitation_history])

    return get_invitation_history
}

export default get_all_org_invitation_history
