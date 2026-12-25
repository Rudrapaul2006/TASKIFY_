import { set_organization_members, set_organization_members_loading } from '@/Redux_Store/organizationSlice'
import axios from 'axios'
import { Crown, Search, X } from 'lucide-react'
import React, { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate, useParams } from 'react-router-dom'

const Organization_Members = () => {
  let dispatch = useDispatch()
  let navigate = useNavigate()
  let { id: org_id } = useParams()

  let { theme } = useSelector(state => state.theme)
  let { selected_workspace } = useSelector(state => state.workspace)
  let { organization, selected_org, organization_members, organization_members_loading } = useSelector(state => state.organization)
  let active_org_id = org_id || selected_org
  let hasOrgAccess = Boolean(active_org_id && Array.isArray(organization) && organization.some((o) => (o?.organization?._id || o?._id) === active_org_id))

  let [count, setCount] = useState(0)

  // search and sort with debounce  
  let useDebounce = (value, delay = 300) => {
    let [debounce, setDebounce] = useState(value)

    useEffect(() => {
      let timer = setTimeout(() => { setDebounce(value) }, delay)
      return () => {
        clearTimeout(timer)
      }
    }, [value])

    return debounce
  }

  let [search, setSearch] = useState('')
  let [sort, setSort] = useState('')
  let [noAccess, setNoAccess] = useState(false)

  let debounced_search = useDebounce(search, 300)
  let effective_search = sort ? '' : debounced_search

  useEffect(() => {
    dispatch(set_organization_members([]))
    setCount(0)
    setNoAccess(false)
  }, [active_org_id, selected_workspace, dispatch])

  // get organization members :
  useEffect(() => {
    if (!active_org_id && !selected_workspace) {
      dispatch(set_organization_members([]))
      setCount(0)
      return
    }

    let controller = new AbortController()
    dispatch(set_organization_members_loading(true))

    let get_members = async () => {
      try {
        let res = await axios.get(`${import.meta.env.VITE_organization_endpoint}/org_members/${selected_workspace}/${active_org_id}?query=${effective_search}&sort=${sort}`, { withCredentials: true, signal: controller.signal })

        if (res.data.success) {
          dispatch(set_organization_members(res.data.members))
          setCount(res.data.count)
        }

      } catch (error) {
        if (!axios.isCancel(error)) {
          if (error?.response?.status === 403 || error?.response?.status === 404) {
            setNoAccess(true)
          }
          dispatch(set_organization_members([]))
          setCount(0)
          console.log(error)
        }
      } finally {
        if (!controller.signal.aborted) {
          dispatch(set_organization_members_loading(false))
        }
      }
    }

    get_members()

    return () => controller.abort()

  }, [active_org_id, selected_workspace, effective_search, sort, navigate])

  
  return (
    <>
      <div className='flex items-center justify-between'>
        <div className='flex flex-col'>
          <span className='text-lg font-semibold'>Members</span>
          <span className={`text-sm ${theme === "dark" ? "text-[#c5c0c0c1]" : "text-black"}`}>{count ?? 0} people is in the organization</span>
        </div>
      </div>


      {/* Search and Sort */}
      {!noAccess && hasOrgAccess && (
      <div className="mt-12 pb-2">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full lg:max-w-80 lg:flex-1">
            <Search
              size={17}
              className={`pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 ${theme === "dark" ? "text-slate-400" : "text-slate-500"}`}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setSort('')
              }}
              placeholder="Search name or email"
              className={`h-10 w-full rounded-xl border pr-3 pl-10 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 
                ${theme === "dark" ? "border-white/10 bg-[#2A2A2D] text-white placeholder:text-slate-400" : "border-slate-300 bg-white text-slate-900 placeholder:text-slate-500"}`}
            />
          </div>

          <div className="w-full sm:w-auto">
            <select
              name="sort"
              defaultValue=""
              value={sort}
              onChange={(e) => {
                setSearch('')
                setSort(e.target.value)
              }}
              className={`h-10 w-full rounded-xl border px-3 outline-none sm:w-50 
                ${theme === "dark" ? "border-white/10 bg-[#2A2A2D] text-white focus:ring focus:ring-blue-500" : "border-slate-300 bg-white text-slate-900 focus:ring focus:ring-blue-500"}`}
            >
              <option value="">Sort</option>
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="a-to-z">A to Z</option>
              <option value="z-to-a">Z to A</option>
            </select>
          </div>
        </div>

        <hr className={`mt-3 border-t ${theme === "dark" ? "border-white/10" : "border-slate-200"}`} />
      </div>
      )}

      {/* Table */}
      <div className="mt-4">
        {organization_members_loading ? (
          <div className="flex justify-center py-10" role="status" aria-label="Loading members">
            <div className={`h-8 w-8 animate-spin rounded-full border-3 border-t-transparent ${theme === "dark" ? "border-slate-500" : "border-blue-600"}`} />
          </div>
        ) : (
          <div className={`overflow-auto rounded-lg border ${theme === "dark" ? "border-white/10" : "border-slate-300"}`}>

            <table className=" w-full min-w-[480px] text-left">
              <thead className={`sticky top-0 z-10 ${theme === "dark" ? "bg-[#2A2A2D] text-slate-200" : "bg-slate-50 text-slate-700"}`}>
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">User name</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Email</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Joining Date</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Role</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Profile</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>

              <tbody>
                {organization_members?.length > 0 ? organization_members?.map((orgMem) => (
                  <tr key={orgMem?._id} className={`border-t ${theme === "dark" ? "border-white/10" : "border-slate-300"}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-green-600 bg-green-500 text-sm font-semibold text-white">
                          {orgMem?.user?.name?.trim().split(/\s+/).filter(Boolean).map((part, index, parts) => (index === 0 || index === parts.length - 1) ? part[0].toUpperCase() : "").join("") || "?"}
                        </span>
                        <span className="truncate">{orgMem?.user?.name || "Null"}</span>
                      </div>
                    </td>

                    <td className="px-4 py-3">{orgMem?.user?.email || "Null"}</td>

                    <td className="px-4 py-3">
                      {orgMem?.createdAt ? new Date(orgMem.createdAt).toLocaleDateString() : "Null"}
                    </td>

                    <td className="px-4 py-3">
                      {orgMem?.role === 'organization_admin' ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500 px-2.5 py-1 text-sm font-medium text-amber-600">
                          <Crown size={14} /> Admin
                        </span>
                      ) : orgMem?.role}
                    </td>

                    <td className="px-4 py-3">
                      <button
                        type="button"
                        className={`px-3 py-1 bg-transparent border rounded-xl cursor-pointer ${theme === "dark" ? "border-white/10 text-slate-200 hover:bg-[#2A2A2D]" : "border-slate-300 hover:underline hover:bg-gray-100 duration-200 text-slate-700"}`}
                      >
                        View
                      </button>
                    </td>

                    <td className="px-4 py-3">
                      {orgMem?.role !== 'organization_admin' && (
                        <button
                          type="button"
                          className={`cursor-pointer inline-flex items-center gap-2 rounded-lg border px-5 py-1.5 text-sm duration-300 active:scale-[0.98] ${theme === "dark" ? "border-white/10 text-slate-200 hover:bg-[#2A2A2D]" : "border-slate-300 hover:bg-gray-200 duration-200 text-slate-700"}`}
                        >
                          <X className="mt-0.5" color="red" size={18} />
                          <span>Remove</span>
                        </button>
                      )}
                    </td>
                  </tr>
                )) : (
                  <tr className={`border-t ${theme === "dark" ? "border-white/10" : "border-slate-300"}`}>
                    <td colSpan={6} className="px-4 py-6 text-center text-sm">
                      No members found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}

export default Organization_Members
