import { set_organization_activity, set_organization_activity_loading } from '@/Redux_Store/organizationSlice'
import axios from 'axios'
import React, { useCallback, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'

const get_all_org_activity = (range) => {

    let dispatch = useDispatch()
    let { selected_workspace } = useSelector(state => state.workspace)
    let { selected_org } = useSelector(state => state.organization)


    let get_all_activity = useCallback(async (silent = false) => {
        if (!selected_org || !selected_workspace) {
            dispatch(set_organization_activity([]))
            return
        }

        try {
            if (!silent) dispatch(set_organization_activity_loading(true))
            let res = await axios.get(`${import.meta.env.VITE_organization_endpoint}/get_organization_activities/${selected_workspace}/${selected_org}?date_range=${range}`, { withCredentials: true })

            if (res.data.success) {
                dispatch(set_organization_activity(res.data.activities))
            }
        } catch (error) {
            console.log(error)
        } finally {
            if (!silent) setTimeout(() => { dispatch(set_organization_activity_loading(false)) }, 300)
        }
    }, [dispatch, range, selected_org, selected_workspace])

    useEffect(() => {
        get_all_activity()
    }, [get_all_activity])

    return get_all_activity
}

export default get_all_org_activity
