import { set_workspace_activity, set_workspace_activity_loading } from '@/Redux_Store/workspaceSlice'
import axios from 'axios'
import { useCallback, useEffect } from 'react'
import { useDispatch } from 'react-redux'

const get_activity = (workspace_id) => {
    let dispatch = useDispatch()

    let fetch_workspace_activity = useCallback(async (show_loading = true) => {
        if (!workspace_id) {
            dispatch(set_workspace_activity([]))
            return
        }

        try {
            if (show_loading) dispatch(set_workspace_activity_loading(true))

            let res = await axios.get(`${import.meta.env.VITE_workspace_endpoint}/activity/${workspace_id}`, { withCredentials: true })

            if (res.data.success) {
                dispatch(set_workspace_activity(res.data.activity || res.data.activities || []))
            } else {
                dispatch(set_workspace_activity([]))
            }
        } catch (error) {
            console.log(error)
            dispatch(set_workspace_activity([]))
        } finally {
            if (show_loading) dispatch(set_workspace_activity_loading(false))
        }
    }, [dispatch, workspace_id])

    useEffect(() => {
        fetch_workspace_activity()
    }, [fetch_workspace_activity])

    return fetch_workspace_activity
}

export default get_activity
