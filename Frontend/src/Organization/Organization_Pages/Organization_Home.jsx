import { set_organization_activity, set_organization_member_count, update_org_details } from '@/Redux_Store/organizationSlice'
import axios from 'axios'
import { Pencil } from 'lucide-react'
import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate, useParams } from 'react-router-dom'
import Organization_Home_Loading from '../Organization_Components/Organization_Home_Loading'
import { FcRight } from 'react-icons/fc'
import { IoIosMail } from 'react-icons/io'
import { FaRegClipboard } from "react-icons/fa6";
import { BsPeopleFill } from "react-icons/bs";
import { formatRelativeTime } from './Organization_Activity'
import get_all_org_activity from '../Organization_Hooks/get_all_org_activity'

const Organization_Home = () => {
  let dispatch = useDispatch()
  let navigate = useNavigate()
  let refetch_activity = get_all_org_activity("All Time")

  let { id: org_id } = useParams()

  let { theme } = useSelector(state => state.theme)
  let dark = theme === "dark"

  let { user } = useSelector(state => state.user)
  let { selected_workspace, workspace } = useSelector(state => state.workspace)
  let { organization, selected_org, organization_member_count, organization_activity } = useSelector(state => state.organization)

  let redux_org = organization?.find(org => org?._id === org_id)

  // org edit div :
  let [edit_div, set_edit_div] = useState(false)


  // fetch current org details :
  let [loading, setLoading] = useState(false)
  let [noAccess, setNoAccess] = useState(false)
  let [current_org, set_current_org] = useState({})
  let [membership, set_membership] = useState(null)

  let current_ws = workspace?.find(ws => (ws?.workspace?._id || ws?._id)?.toString() === selected_workspace?.toString())
  let isWsOwner = current_ws?.role === 'workspace_owner'
  let orgAdminId = (current_org?.orgAdmin?._id || current_org?.orgAdmin || redux_org?.orgAdmin?._id || redux_org?.orgAdmin)?.toString()
  let isOrgAdmin = Boolean(user?._id && orgAdminId && user._id.toString() === orgAdminId) || membership?.role === 'organization_admin'
  let canAccessOrgInvitations = isWsOwner || isOrgAdmin

  useEffect(() => {
    let active_org_id = org_id || selected_org

    if (!selected_workspace || !active_org_id) {
      set_current_org({})
      return
    }

    let is_active = true

    let get_current_org = async () => {
      try {
        setLoading(true)
        setNoAccess(false)
        set_current_org({})

        let res = await axios.get(`${import.meta.env.VITE_organization_endpoint}/get_organization_by_id/${selected_workspace}/${active_org_id}`, { withCredentials: true })

        if (is_active && res.data.success) {
          set_current_org(res.data.organization)
          dispatch(update_org_details(res.data.organization))
          set_membership(res.data.org_membership)
          dispatch(set_organization_member_count(res.data.members))
        }
      } catch (error) {
        if (is_active && (error?.response?.status === 403 || error?.response?.status === 404)) {
          setNoAccess(true)
          dispatch(update_org_details({}))
          dispatch(set_organization_member_count(0))
          dispatch(set_organization_activity([]))
        }
        if (is_active) console.log(error)
      } finally {
        if (is_active) setTimeout(() => { setLoading(false) }, 300)
      }
    }

    get_current_org()

    return () => { is_active = false }

  }, [selected_workspace, selected_org, org_id])


  // close edit div when org id change
  useEffect(() => {
    if (!selected_org || !org_id) return

    set_edit_div(false)
  }, [selected_org, org_id])


  // update organization details :
  let [name, setName] = useState("")
  let [description, setDescription] = useState("")
  let [logo, setLogo] = useState(null)

  let [update_loading, set_update_loading] = useState(false)

  let submit_handler = async (e) => {
    e.preventDefault()

    if (!current_org?._id || !selected_org) return

    let form = new FormData()

    form.append("updated_name", name)
    form.append("description", description)
    if (logo) { form.append("logo", logo) }

    try {
      set_update_loading(true)
      let res = await axios.patch(`${import.meta.env.VITE_organization_endpoint}/update_organization/${selected_workspace}/${current_org?._id || selected_org}`, form, { withCredentials: true })

      if (res.data.success) {
        set_edit_div(false)

        setLogo(null)
        set_current_org(prev => ({ ...prev, ...res.data.organization }))
        dispatch(update_org_details(res.data.organization))
        toast.success(res.data.message)

        await refetch_activity(true)
      }
    } catch (error) {
      console.log(error)
      toast.error(error?.response?.data?.message || "something went wrong in organization update api")
    } finally {
      setTimeout(() => { set_update_loading(false) }, 300)
    }
  }


  let inputCls = `text-xs w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500 ${dark ? "border-[#3A3A3D] bg-[#2A2A2D] text-slate-100" : "border-[#E5E7EB] bg-white text-slate-900"}`
  let labelCls = `text-sm font-semibold ${dark ? "text-slate-400" : "text-slate-600"}`


  return (
    <>
      {loading ? (<> <Organization_Home_Loading /> </>) : <>

        {edit_div === false && <main className={`relative z-10 flex w-full min-w-0 items-center gap-3 border-b pb-4 ${dark ? "border-b-white/10" : "border-b-gray-200"}`}>
          <div className='flex min-w-0 flex-1 flex-col gap-2'>

            <div className='flex min-w-0 items-center  gap-5'>
              <div className='flex min-w-0 items-center gap-4 sm:gap-5'>
                {current_org?.logo ? (
                  <img className={`h-13 w-13 shrink-0 rounded-lg border object-cover ${dark ? "border-emerald-400/50" : "border-emerald-300"}`}
                    src={current_org?.logo || redux_org?.logo }
                    alt={ current_org?.name || redux_org?.name || "Organization logo"}
                  />
                ) : (
                  <div className={`flex h-13 w-13 shrink-0 items-center justify-center rounded-lg border text-lg font-bold ${dark ? "border-emerald-600 bg-emerald-600 text-white" : "border-emerald-500 bg-emerald-600 text-white"}`} >
                    {(current_org?.name?.trim?.()[0] || redux_org?.name.trim?.()[0] || "O").toUpperCase()}
                  </div>
                )}
                <span className='min-w-0 truncate text-[20px] font-bold'>{current_org?.name || redux_org?.name || "Organization"}</span>
              </div>

              {!noAccess && (
                <button
                  onClick={() => {
                    setName(current_org?.name || redux_org?.name)
                    setDescription(current_org?.description || redux_org?.description || 'Description ..')
                    set_edit_div(true)
                  }}
                  className={`z-10 flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 
                    ${dark ? "border-[#3A3A3D] bg-[#232326] text-slate-300 hover:bg-[#2A2A2D] hover:text-green-400" : "border-[#E5E7EB] bg-white text-slate-600 hover:bg-green-50 hover:text-green-600"}`}>
                  <Pencil size={18} />
                </button>
              )}

            </div>

            <div className='font-semibold'>
              {current_org?.description || redux_org?.description || "Description ..."}
            </div>
          </div>
        </main>
        }

        {edit_div === true && <div>
          <form
            onSubmit={submit_handler}
            className="flex w-full max-w-md flex-col gap-3 pb-5"
          >
            <div className="flex flex-col gap-2">
              <label className={labelCls}> Name </label>
              <input name="name" value={name} onChange={(e) => setName(e.target.value)} required className={inputCls} />
            </div>

            <div className="flex flex-col gap-2">
              <label className={labelCls}>Description (optional)</label>
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} name="description" rows={1} className={inputCls} />
            </div>

            <div className="flex flex-col gap-2">
              <label className={labelCls}>Logo (optional)</label>

              <input
                id="workspace-logo"
                type="file"
                accept="image/*"
                onChange={(e) => setLogo(e.target.files?.[0] || null)}
                className="sr-only"
              />

              <div
                className={`flex h-10 overflow-hidden rounded-lg border ${dark ? "border-[#3A3A3D] bg-[#2A2A2D]" : "border-[#E5E7EB] bg-white"}`}
              >
                <label
                  htmlFor="workspace-logo"
                  className={`flex cursor-pointer items-center border-r px-4 text-sm font-semibold ${dark ? "border-[#3A3A3D] text-slate-100 hover:bg-[#343437]" : "border-[#E5E7EB] text-slate-800 hover:bg-slate-50"}`}
                >
                  Choose logo
                </label>

                <span className={`flex min-w-0 flex-1 items-center truncate px-3 text-xs ${dark ? "text-slate-400" : "text-slate-500"}`} >
                  {logo?.name || "No file chosen"}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 mt-4">
              <button
                type="submit"
                disabled={update_loading}
                className="rounded-lg bg-blue-500 px-4 py-1.5 text-base font-medium text-white transition-colors hover:bg-blue-600 disabled:opacity-50 cursor-pointer"
              >
                {update_loading ? "Saving..." : "Save"}
              </button>

              <button type="button"
                onClick={() => {
                  set_edit_div(false)
                  setName('')
                  setDescription('')
                  setLogo(null)
                }}
                className={`rounded-lg border px-4 py-1.5 text-base transition-colors cursor-pointer ${dark ? "border-[#3A3A3D] bg-[#232326] text-slate-300 hover:bg-[#2A2A2D] " : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}
              >
                Cancel
              </button>
            </div>
          </form>

          <hr className={`w-full border-t ${dark ? "border-[#3A3A3D]" : "border-[#E5E7EB]"}`} />
        </div>
        }

        {/* Cards */}
        <div className='mt-6 lg:mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(260px,1.1fr)]'>

          <div className='flex min-w-0 flex-col'>

            <div className="flex w-full flex-col gap-6 lg:gap-7 lg:flex-row">
              <div className="flex min-w-0 w-full flex-1 flex-col">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 lg:gap-5">
                  {[
                    { content: "All Members", value: noAccess ? '_' : organization_member_count },
                    { content: "Total Boards", value: '_' },
                    { content: "Total Tasks", value: '_' },
                    { content: "Completed Tasks", value: '_' }
                  ].map(({ content, value }) => (

                    <div
                      key={content}
                      className={`flex min-w-0 items-center rounded-xl border p-5 shadow-sm sm:p-5 lg:p-5 ${dark ? "border-[#3A3A3D] bg-[#1F1F21]" : "border-[#E5E7EB] bg-white"}`}
                    >
                      <div>
                        <p className={`text-[15px] font-bold ${dark ? "text-slate-400" : "text-slate-500"}`}>{content}</p>
                        <p className={`mt-2 text-3xl font-bold leading-none tracking-tight ${dark ? "text-slate-100" : "text-slate-800"}`}>
                          {value}
                        </p>
                      </div>
                    </div>

                  ))}
                </div>
              </div>
            </div>

            <div className={`mt-6 h-auto rounded-xl border px-5 py-4 shadow-sm ${dark ? "border-[#3A3A3D] bg-[#1F1F21]" : "border-[#E5E7EB] bg-white"}`}>
              <span className={`text-lg font-bold ${dark ? "text-slate-100" : "text-slate-800"}`}>
                Organization details
              </span>

              <div className='mt-4 flex flex-col'>
                <div className={`flex items-center justify-between gap-4 py-3 text-sm ${dark ? "text-slate-300" : "text-slate-600"}`}>
                  <span className='font-medium'>Organization Owner</span>
                  <span className={`min-w-0 truncate text-right font-semibold ${dark ? "text-slate-100" : "text-slate-800"}`}>
                    {current_org?.orgAdmin?.name || "—"}
                  </span>
                </div>

                <hr className={dark ? "border-white/10" : "border-gray-200"} />

                <div className={`flex items-center justify-between gap-4 py-3 text-sm ${dark ? "text-slate-300" : "text-slate-600"}`}>
                  <span className='font-medium'>Owners Email</span>
                  <span className={`min-w-0 truncate text-right font-semibold ${dark ? "text-slate-100" : "text-slate-800"}`}>
                    {current_org?.orgAdmin?.email || "—"}
                  </span>
                </div>

                <hr className={dark ? "border-white/10" : "border-gray-200"} />

                {membership != null && (
                  <>
                    <div className={`flex items-center justify-between gap-4 py-3 text-sm ${dark ? "text-slate-300" : "text-slate-600"}`}>
                      <span className='font-medium'>Joined At</span>
                      <span className={`text-right font-semibold ${dark ? "text-slate-100" : "text-slate-800"}`}>
                        {current_org?.createdAt ? new Date(current_org?.createdAt).toLocaleDateString() : "—"}
                      </span>
                    </div>

                    <hr className={dark ? "border-white/10" : "border-gray-200"} />
                  </>
                )}

                <div className={`flex items-center justify-between gap-4 py-3 text-sm ${dark ? "text-slate-300" : "text-slate-600"}`}>
                  <span className='font-medium'>Created At</span>
                  <span className={`text-right font-semibold ${dark ? "text-slate-100" : "text-slate-800"}`}>
                    {current_org?.createdAt ? new Date(current_org?.createdAt).toLocaleDateString() : "—"}
                  </span>
                </div>
              </div>
            </div>

          </div>

          <div className={`px-4 py-2 w-full rounded-md border ${dark ? "border-white/10 bg-[#1F1F21]" : "border-gray-200 bg-white"}`}>
            <div className='flex justify-between'>
              <span className='text-md font-bold'>Recent Activity</span>
              {!noAccess && (
                <button onClick={() => navigate(`/organization/activity/${org_id}`)} className={` cursor-pointer flex items-center gap-3 px-2 py-0.5 rounded-md border ${dark ? "border-white/10 hover:bg-[#272729] duration-100" : "border-gray-200 hover:bg-gray-100 duration-100"}`}>
                  view all
                  <span><FcRight aria-hidden="true" className="shrink-0" /></span>
                </button>
              )}
            </div>

            <hr className={`mt-2 ${dark ? "border-white/10" : "border-gray-200"}`} />

            {!noAccess && organization_activity?.length > 0 ? (
              <div className="mt-4 max-h-64 space-y-2.5 overflow-y-auto pr-2 ">
                {organization_activity?.slice(0, 5).map((activity, index) => (
                  <div key={activity?._id || activity?.id || index} className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3 py-2 rounded-lg border ${theme === 'dark' ? 'border-white/10' : 'border-gray-200'}`}>

                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative w-9 h-9 shrink-0 rounded-full overflow-hidden flex items-center justify-center text-sm font-semibold bg-emerald-600 text-white">
                        <span>{(activity?.actor?.name || activity?.actor?.email || '?').trim().charAt(0).toUpperCase()}</span>
                        {activity?.actor?.avatar && (
                          <img
                            src={activity.actor.avatar}
                            alt=""
                            className="absolute inset-0 w-full h-full object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none'
                            }}
                          />
                        )}
                      </div>

                      <p className="min-w-0 text-sm [overflow-wrap:anywhere]">
                        <span className="font-semibold"> {activity?.actor?.name || 'Unknown user'} </span>
                        {activity?.meta?.message && (
                          <span className={`ml-1 ${theme === 'dark' ? 'text-white/70' : 'text-gray-700'}`}> {activity.meta.message} </span>
                        )}
                      </p>
                    </div>

                    <span className={`text-xs shrink-0 ${theme === 'dark' ? 'text-white/60' : 'text-gray-500'}`}>
                      {formatRelativeTime(activity?.createdAt || activity?.created_at)}
                    </span>

                  </div>
                ))}
              </div>
            ) : (
              <div className={`mt-4 h-[80%] rounded-lg border px-3 py-4 text-center text-sm ${theme === 'dark' ? 'border-dashed border-white/10 text-white/60' : 'border-gray-200 text-gray-500'}`}>
                No recent activity
              </div>
            )}
          </div>

        </div>

        {/* buttons and org deletation div */}
        {!noAccess && (
          <div className='mt-6 lg:mt-6 flex flex-col lg:flex-row gap-6'>

          <div className={`w-full flex flex-col sm:flex-row justify-between gap-3 items-stretch lg:w-[75%] border rounded-lg p-3 sm:px-4 lg:py-2 ${dark ? "border-white/10" : "border-gray-200"}`}>

            <button onClick={() => navigate(`/organization/boards/${org_id}`)} className={`flex items-center justify-between border rounded-md w-full sm:flex-1 px-4 py-3 sm:py-4 lg:py-7 duration-200 cursor-pointer ${dark ? "border-white/10 hover:bg-[#222224]" : "border-gray-200 hover:bg-gray-100"}`}>
              <div className='flex gap-2 items-center'>
                <span><FaRegClipboard className='mb-0.5' size={16} /></span>
                <span className='text-sm font-medium'>Boards</span>
              </div>

              <span><FcRight aria-hidden="true" className="shrink-0" /></span>
            </button>

            <button onClick={() => navigate(`/organization/members/${org_id}`)} className={`flex items-center justify-between border rounded-md w-full sm:flex-1 px-4 py-3 sm:py-4 lg:py-7 duration-200 cursor-pointer ${dark ? "border-white/10 hover:bg-[#222224]" : "border-gray-200 hover:bg-gray-100"}`}>
              <div className='flex gap-2 items-center'>
                <span><BsPeopleFill className='mb-0.5' size={16} /></span>
                <span>Members</span>
              </div>

              <span><FcRight aria-hidden="true" className="shrink-0" /></span>
            </button>

            {canAccessOrgInvitations && (
              <button onClick={() => navigate(`/organization/invitations/${org_id}`)} className={`flex items-center justify-between border rounded-md w-full sm:flex-1 px-4 py-3 sm:py-4 lg:py-7 duration-200 cursor-pointer ${dark ? "border-white/10 hover:bg-[#222224]" : "border-gray-200 hover:bg-gray-100"}`}>
                <div className='flex gap-2 items-center'>
                  <span><IoIosMail size={20} className='mt-0.5' /></span>
                  <span>Invitations</span>
                </div>
                <span><FcRight aria-hidden="true" className="shrink-0" /></span>
              </button>
            )}

          </div>

          <section className={`w-full rounded-lg border p-4 sm:p-5 ${dark ? "border-red-500/40 " : "border-red-200 "}`} aria-labelledby="organization-danger-zone">
            <h2 id="organization-danger-zone" className={`text-base font-semibold ${dark ? "text-red-500" : "text-red-700"}`}>Danger zone</h2>

            <div className='mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
              <div className='min-w-0'>
                <p className={`text-sm font-medium ${dark ? "text-slate-200" : "text-slate-800"}`}>Delete this organization</p>
                <p className={`mt-1 text-sm ${dark ? "text-slate-400" : "text-slate-600"}`}>This action is permanent and cannot be undone. Please be certain.</p>
              </div>

              <button type="button" className={`cursor-pointer shrink-0 rounded-md bg-transparent border px-4 py-2 text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 ${dark ? "border-red-500 text-white hover:bg-red-700" : "border-red-500 text-red-700 hover:bg-red-500 hover:text-white"}`}>Delete organization</button>
            </div>
          </section>
        </div>
        )}
      </>

      }
    </>
  )
}

export default Organization_Home