import { set_workspace_join_request, set_workspace_join_request_count, set_workspace_join_request_loading } from '@/Redux_Store/workspaceSlice'
import axios from 'axios'
import React, { useCallback, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'

const get_all_join_request = (enable = true, type, search = '', sort = '') => {

    let dispatch = useDispatch()
    let { selected_workspace } = useSelector(state => state.workspace)

    let get_all_join_req = useCallback(async (show_loading = false) => {

        if (!enable || !selected_workspace) {
            dispatch(set_workspace_join_request([]))
            return
        }

        try {
            if (!show_loading) dispatch(set_workspace_join_request_loading(true))
            let res = await axios.get(`${import.meta.env.VITE_workspace_endpoint}/get_pending_join_request/${selected_workspace}?type=${type}&search=${search}&sort=${sort}`, { withCredentials: true })

            if (res.data.success) {
                console.log(res.data)
                
                dispatch(set_workspace_join_request(res.data.joinRequests))
                dispatch(set_workspace_join_request_count(res.data.counts))
            } else {
                dispatch(set_workspace_join_request([]))
            }
        } catch (error) {
            console.log(error)
        } finally {
            dispatch(set_workspace_join_request_loading(false))
        }

    }, [enable, type, selected_workspace, dispatch, search, sort])

    useEffect(() => {
        get_all_join_req()
    }, [get_all_join_req])

    return get_all_join_req
}

export default get_all_join_request
