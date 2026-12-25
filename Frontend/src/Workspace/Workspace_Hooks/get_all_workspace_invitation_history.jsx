import { set_workspace_invitations_history, set_workspace_invitations_history_loading } from '@/Redux_Store/workspaceSlice'
import axios from 'axios'
import React, { useCallback, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'

const get_all_workspace_invitation_history = (enable = true, history_search, history_sort) => {
    let dispatch = useDispatch()
    let { selected_workspace } = useSelector(state => state.workspace)

    let get_workspace_activity = useCallback(async (show_loading = false) => {

        if (!enable || !selected_workspace) {
            dispatch(set_workspace_invitations_history([]))
            return
        }

        try {
            if (!show_loading) dispatch(set_workspace_invitations_history_loading(true))

            let res = await axios.get(`${import.meta.env.VITE_workspace_endpoint}/workspace_invitation_activity/${selected_workspace}?queary=${history_search}&sort=${history_sort}`, { withCredentials: true })

            if (res.data.success) {
                dispatch(set_workspace_invitations_history(res.data.invitation))                
            }
        } catch (error) {
            console.log(error)
        } finally {
            if (!show_loading) setTimeout(() => { dispatch(set_workspace_invitations_history_loading(false)) }, 300)
        }
    
    }, [dispatch, enable, selected_workspace, history_search, history_sort])


    useEffect(() => {
        get_workspace_activity()
    }, [get_workspace_activity])

    return get_workspace_activity
}

export default get_all_workspace_invitation_history
