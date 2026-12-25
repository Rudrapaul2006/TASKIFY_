import { set_organization_activity, set_organization_activity_loading } from '@/Redux_Store/organizationSlice'
import axios from 'axios'
import React, { useCallback, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useParams } from 'react-router-dom'

const get_all_org_activity = (range) => {

    let dispatch = useDispatch()
    let { id: org_id } = useParams()
    let { selected_workspace } = useSelector(state => state.workspace)
    let { selected_org } = useSelector(state => state.organization)
    let active_org_id = org_id || selected_org


    let get_all_activity = useCallback(async (silent = false) => {
        if (!active_org_id || !selected_workspace) {
            dispatch(set_organization_activity([]))
            return
        }

        try {
            if (!silent) dispatch(set_organization_activity_loading(true))
            let res = await axios.get(`${import.meta.env.VITE_organization_endpoint}/get_organization_activities/${selected_workspace}/${active_org_id}?date_range=${range}`, { withCredentials: true })

            if (res.data.success) {
                dispatch(set_organization_activity(res.data.activities))
            }
        } catch (error) {
            dispatch(set_organization_activity([]))
            console.log(error)
        } finally {
            if (!silent) setTimeout(() => { dispatch(set_organization_activity_loading(false)) }, 300)
        }
    }, [dispatch, range, active_org_id, selected_workspace])

    useEffect(() => {
        get_all_activity()
    }, [get_all_activity])

    return get_all_activity
}

export default get_all_org_activity
