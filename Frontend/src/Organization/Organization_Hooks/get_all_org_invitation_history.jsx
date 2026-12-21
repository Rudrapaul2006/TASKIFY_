import { set_organization_invitations_history, set_organization_invitations_history_loading } from '@/Redux_Store/organizationSlice'
import axios from 'axios'
import { useCallback, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'

const get_all_org_invitation_history = (enable = true) => {
    let dispatch = useDispatch()

    let { selected_workspace } = useSelector(state => state.workspace)
    let { selected_org } = useSelector(state => state.organization)

    let get_invitation_history = useCallback(async () => {
        if (!enable || !selected_workspace || !selected_org) {
            dispatch(set_organization_invitations_history_loading(false))
            return
        }

        dispatch(set_organization_invitations_history_loading(true))

        try {
            let res = await axios.get(`${import.meta.env.VITE_organization_endpoint}/org_invitation_history/${selected_workspace}/${selected_org}`, { withCredentials: true })

            if (res.data.success) {
                dispatch(set_organization_invitations_history(res.data.history))
            }
        } catch (error) {
            console.log(error)
        } finally {
            dispatch(set_organization_invitations_history_loading(false))
        }
    }, [dispatch, enable, selected_org, selected_workspace])

    useEffect(() => {
        get_invitation_history()
    }, [get_invitation_history])

    return get_invitation_history
}

export default get_all_org_invitation_history
