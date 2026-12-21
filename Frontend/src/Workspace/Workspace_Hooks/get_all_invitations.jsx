import { set_workspace_invitations, set_workspace_invitations_counts, set_workspace_invitations_loading } from '@/Redux_Store/workspaceSlice'
import axios from 'axios'
import { useCallback, useEffect, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'

export const get_invitation = (enable = true, invitation_type, search, sort) => {
    
    let dispatch = useDispatch()
    let { selected_workspace } = useSelector(state => state.workspace)
    let requestIdRef = useRef(0)

    let get_all_invitations = useCallback(async (show_loading = true) => {
        let requestId = ++requestIdRef.current

        if (!enable || !selected_workspace) {
            dispatch(set_workspace_invitations([]))
            return
        }

        try {
            if (show_loading) {
                dispatch(set_workspace_invitations([]))
                dispatch(set_workspace_invitations_loading(true))
            }

            let res = await axios.get(`${import.meta.env.VITE_workspace_endpoint}/get_sended_invitations/${selected_workspace}?type=${invitation_type}&query=${search}&sort=${sort}`, { withCredentials: true })

            if (requestId !== requestIdRef.current) return

            if (res.data.success) {
                dispatch(set_workspace_invitations(res.data.invitation))
                dispatch(set_workspace_invitations_counts(res.data.counts))
            } else {
                dispatch(set_workspace_invitations([]))
            }
        } catch (error) {
            if (requestId !== requestIdRef.current) return
            console.error(error)
            dispatch(set_workspace_invitations([]))
        } finally {
            if (show_loading && requestId === requestIdRef.current) {
                dispatch(set_workspace_invitations_loading(false))
            }
        }
    }, [enable, selected_workspace, invitation_type, dispatch, search, sort])

    useEffect(() => {
        get_all_invitations()
    }, [get_all_invitations])

    return get_all_invitations
}
