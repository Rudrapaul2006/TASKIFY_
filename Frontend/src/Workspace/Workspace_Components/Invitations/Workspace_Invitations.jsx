﻿import axios from 'axios'
import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Calendar, Clock, History, RefreshCw, Search, UserX, X, XCircle } from "lucide-react"
import { useDispatch, useSelector } from 'react-redux'
import { get_invitation } from '@/Workspace/Workspace_Hooks/get_all_invitations'
import toast from 'react-hot-toast'
import get_all_members from '@/Workspace/Workspace_Hooks/get_all_members'
import get_all_workspace_invitation_history from '@/Workspace/Workspace_Hooks/get_all_workspace_invitation_history'

const Workspace_Invitation = () => {
  let dispatch = useDispatch()
  let params = useParams()
  let workspace_id = params.id

  let { selected_workspace, workspace_invitations, workspace_invitations_loading, workspace_invitations_counts, workspace_invitations_history, workspace_invitations_history_loading } = useSelector(state => state.workspace)
  let { theme } = useSelector(state => state.theme)

  let [invitation_search, set_invitation_search] = useState('')
  let [invitation_sort, set_invitation_sort] = useState('')
  let [history_search, set_history_search] = useState('')
  let [history_sort, set_history_sort] = useState('')

  let workspace_invitation_type = [
    { type: 'Pending', value: 'pending', count: `${workspace_invitations_counts.pending ?? 0}`, icon: <Calendar size={14} /> },
    { type: 'Canceled', value: 'cancelled', count: `${workspace_invitations_counts.canceled ?? 0}`, icon: <XCircle size={14} /> },
    { type: 'Declined', value: 'declined', count: `${workspace_invitations_counts.declined ?? 0}`, icon: <UserX size={14} /> },
    { type: 'Expired', value: 'expired', count: `${workspace_invitations_counts.expired ?? 0}`, icon: <Clock size={14} /> }
  ]

  let [invitation_type, setInvitationType] = useState('pending')
  let [showHistory, setShowHistory] = useState(false)


  // Get Workspace Invitations [hook]
  let refetch_invitation = get_invitation(!showHistory, invitation_type, invitation_search, invitation_sort)
  get_all_members(workspace_id, 'invitation')
  get_all_workspace_invitation_history(showHistory, history_search, history_sort)


  // cancel invitation :
  let cancel_invitation = async (invitation_id) => {
    try {
      let res = await axios.patch(`${import.meta.env.VITE_workspace_endpoint}/${workspace_id}/cancel_invitation/${invitation_id}`, {}, { withCredentials: true })

      if (res.data.success) {
        await refetch_invitation(false)
        toast.success(res.data.message)
      }
    } catch (error) {
      console.log(error)
      toast.error(error?.response?.data?.message || 'something error in cancel invitation api')
    }
  }

  // resend user invitation :
  let resend_invitation = async (user_email, user_id) => {
    try {
      let res = await axios.post(`${import.meta.env.VITE_workspace_endpoint}/resend_invitation/${workspace_id}/${user_id}`, { email: user_email }, { withCredentials: true })

      if (res.data.success) {
        await refetch_invitation(false)
        toast.success(res.data.message)
      }
    } catch (error) {
      console.log(error)
      toast.error(error?.response?.data?.message || 'something error in resend invitation api')
    }
  }


  //  navigate search and sorting on url
  useEffect(() => {
    set_invitation_search('')
    set_invitation_sort('')
  }, [workspace_id, dispatch])


  return (
    <div className="w-full">

      {/* workspace invitation type button */}
      <div className={`sticky top-[107.5px] sm:top-[115px] z-[40] pt-1.5 pb-1.5 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 ${theme === "dark" ? "bg-[#1a1a1b]" : "bg-gray-50"}`}>
        <div className="mt-2 flex flex-col gap-4 lg:flex-row lg:items-center">

          <div className={`py-1.5 pb-3 lg:pb-0 lg:py-0 flex w-full flex-wrap items-center gap-1 rounded-md lg:w-auto ${theme === 'dark' ? 'border border-white/10 bg-[#262729]' : 'border border-gray-200 bg-gray-100'}`}>
            {workspace_invitation_type?.map((i) => (
              <button
                key={i?.value}
                onClick={() => {
                  setInvitationType(i?.value)
                  setShowHistory(false)
                }}
                type="button"
                className={`inline-flex mt-1 lg:mt-0 min-h-9 ml-2 lg:ml-0 cursor-pointer items-center justify-center rounded-md px-3 py-1.5 text-sm font-medium capitalize transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2
                    ${theme === 'dark' ? (i?.value?.toLowerCase().trim() === invitation_type?.toLowerCase().trim()
                    ? 'border border-white/10 bg-black/70 text-zinc-100 shadow-sm sm:border-transparent' : 'border border-white/10 text-white/60 hover:border-white/10 hover:bg-black/50 hover:text-white/90 sm:border-transparent')
                    : (i?.value?.toLowerCase().trim() === invitation_type?.toLowerCase().trim() ? 'border border-gray-300 bg-emerald-600 text-white shadow-sm sm:border-transparent'
                      : 'border border-gray-300 bg-transparent text-gray-600 hover:bg-white hover:text-emerald-700 sm:border-transparent')}`}
              >
                <span className='flex items-center justify-center gap-2'>
                  {i?.icon} {i?.type}

                  <span className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-xs font-semibold tabular-nums ${i?.value?.toLowerCase().trim() === invitation_type?.toLowerCase().trim()
                    ? (theme === 'dark' ? 'bg-emerald-500/25 text-emerald-200' : 'bg-emerald-200 text-emerald-800')
                    : (theme === 'dark' ? 'bg-white/10 text-white/70' : 'bg-gray-100 text-gray-600')}`}>
                    {selected_workspace !== workspace_id ? '_' : (i?.count || '-')}
                  </span>
                </span>
              </button>
            ))}
          </div>

          <button
            type="button"
            aria-label="Invitation history"
            aria-pressed={showHistory}
            onClick={() => {
              setShowHistory(true)
              setInvitationType('')
              set_history_search('')
              set_history_sort('')
            }}
            className={`inline-flex h-9.5 w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md border px-3 text-sm font-medium transition-all duration-200 lg:ml-auto lg:w-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2
                ${theme === 'dark' ? (showHistory === true ? 'border-red-600 bg-black/70 shadow-sm' : 'border-transparent bg-[#262729] text-zinc-100 hover:border-white/10 hover:bg-black/60')
                : (showHistory ? 'border-emerald-600 bg-emerald-700 text-white shadow-sm' : 'border-gray-300 bg-transparent text-gray-600 hover:border-emerald-500/40 hover:bg-white hover:text-emerald-700')}`}
          >
            <History className="h-4 w-4" />
            <span>History</span>
          </button>
        </div>
      </div>

      <hr className={`mt-2 pb-2 border-t ${theme === "dark" ? "border-white/10" : "border-slate-200"}`} />

      {/* Search and Sorting For All Invitation*/}
      {showHistory === false && <div className="mt-2.5 lg:mt-2 flex w-full flex-col gap-2 sm:flex-row sm:items-center lg:w-auto lg:flex-1">
        <div className="relative h-10 w-full sm:max-w-85 sm:flex-1">
          <Search size={17}
            className={`pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 ${theme === "dark" ? "text-slate-400" : "text-slate-500"}`} />

          <input
            type="text"
            value={invitation_search}
            onChange={(e) => {
              set_invitation_search(e.target.value)
              set_invitation_sort('')
            }}
            placeholder="Search name or email"
            className={`h-9.5 w-full rounded-lg border pr-3 pl-10 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20
                      ${theme === "dark" ? "border-white/10 bg-[#2A2A2D] text-white placeholder:text-slate-400" : "border-slate-300 bg-white text-slate-900 placeholder:text-slate-500"}`}
          />
        </div>

        <div className="h-9.5 mb-0.5 w-full sm:w-auto">
          <select
            value={invitation_sort}
            onChange={(e) => {
              set_invitation_sort(e.target.value)
              set_invitation_search('')
            }}
            className={`h-full w-full rounded-lg border px-2 outline-none sm:w-48 ${theme === "dark" ? "border-white/10 bg-[#2A2A2D] text-white focus:ring focus:ring-blue-500" : "border-slate-300 bg-white text-slate-900 focus:ring focus:ring-blue-500"}`}
          >
            <option value="">Sort</option>
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
          </select>
        </div>
      </div>}

      {/* Search and Sorting  For Invitation History */}
      {showHistory === true && <div className="mt-2.5 lg:mt-2 flex w-full flex-col gap-2 sm:flex-row sm:items-center lg:w-auto lg:flex-1">
        <div className="relative h-10 w-full sm:max-w-85 sm:flex-1">
          <Search size={17}
            className={`pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 ${theme === "dark" ? "text-slate-400" : "text-slate-500"}`} />

          <input
            type="text"
            value={history_search}
            onChange={(e) => {
              set_history_search(e.target.value)
              set_history_sort('')
            }}
            placeholder="Search name or email"
            className={`h-9.5 w-full rounded-lg border pr-3 pl-10 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20
                      ${theme === "dark" ? "border-white/10 bg-[#2A2A2D] text-white placeholder:text-slate-400" : "border-slate-300 bg-white text-slate-900 placeholder:text-slate-500"}`}
          />
        </div>

        <div className="h-9.5 mb-0.5 w-full sm:w-auto">
          <select
            value={history_sort}
            onChange={(e) => {
              set_history_sort(e.target.value)
              set_history_search('')
            }}
            className={`h-full w-full rounded-lg border px-2 outline-none sm:w-48 ${theme === "dark" ? "border-white/10 bg-[#2A2A2D] text-white focus:ring focus:ring-blue-500" : "border-slate-300 bg-white text-slate-900 focus:ring focus:ring-blue-500"}`}
          >
            <option value="">Sort</option>
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
          </select>
        </div>
      </div>}

      <hr className={`mt-3.5 border-t ${theme === "dark" ? "border-white/10" : "border-slate-200"}`} />



      {showHistory ? (
        <>
          <div className={`mt-7 hidden grid-cols-[minmax(0,1.2fr)_minmax(0,1.4fr)_8.5rem_8.5rem] items-center gap-4 rounded-lg px-4 py-2.5 text-sm font-semibold lg:grid ${theme === "dark"
            ? "border border-white/10 bg-zinc-950" : "bg-emerald-700 text-white"}`}>
            <span className={`whitespace-nowrap ${theme === "dark" ? "text-emerald-400" : "text-white"}`}>Invited user</span>
            <span className="whitespace-nowrap px-2">Invitation breakdown</span>
            <span className="whitespace-nowrap border-l border-white/20 px-4">Last activity</span>
            <span className="whitespace-nowrap border-l border-white/20 px-4">Latest status</span>
          </div>

          {(workspace_invitations_history_loading || selected_workspace !== workspace_id) ? (
            <div className="flex justify-center py-14" role="status" aria-label="Loading invitation history">
              <div className={`h-8 w-8 animate-spin rounded-full border-4 border-t-transparent ${theme === "dark" ? "border-slate-500" : "border-blue-600"}`} />
            </div>
          ) : workspace_invitations_history.length > 0 ? workspace_invitations_history.map((item) => (
            <div
              key={item?.invitedEmail}
              className={`mt-5 lg:mt-3 overflow-hidden rounded-lg border transition-colors ${theme === "dark" ? "border-white/10 bg-transparent text-white hover:border-white/20" : "border-slate-200 bg-white text-slate-900 hover:border-slate-400"}`}
            >
              <div className="grid grid-cols-1 items-center gap-3 px-3 py-3 sm:px-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1.4fr)_8.5rem_8.5rem] lg:gap-4 lg:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    aria-hidden="true"
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-sm font-semibold uppercase text-white ring-2 ${theme === "dark" ? "ring-slate-700" : "ring-slate-100"}`}
                  >
                    {(item?.invitedUser?.name || item?.invitedEmail || "N").trim().charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {item?.invitedUser?.name || item?.invitedEmail || "Unknown"}
                    </p>
                    <p className={`truncate text-xs ${theme === "dark" ? "text-slate-400" : "text-slate-500"}`}>
                      {item?.invitedEmail || "—"}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs ${theme === 'dark' ? 'border-white/10 bg-white/[0.03] text-white/80' : 'border-gray-200 bg-gray-50 text-gray-700'}`}>
                    <span className="font-semibold text-emerald-500">{item?.sentCount ?? 0}x</span>
                    <span>Sent</span>
                  </span>
                  <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs ${theme === 'dark' ? 'border-white/10 bg-white/[0.03] text-white/80' : 'border-gray-200 bg-gray-50 text-gray-700'}`}>
                    <span className="font-semibold text-yellow-500">{item?.pendingCount ?? 0}x</span>
                    <span>Pending</span>
                  </span>
                  <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs ${theme === 'dark' ? 'border-white/10 bg-white/[0.03] text-white/80' : 'border-gray-200 bg-gray-50 text-gray-700'}`}>
                    <span className="font-semibold text-red-500">{item?.cancelledCount ?? 0}x</span>
                    <span>Cancelled</span>
                  </span>
                  <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs ${theme === 'dark' ? 'border-white/10 bg-white/[0.03] text-white/80' : 'border-gray-200 bg-gray-50 text-gray-700'}`}>
                    <span className="font-semibold text-amber-500">{item?.declinedCount ?? 0}x</span>
                    <span>Declined</span>
                  </span>
                  <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs ${theme === 'dark' ? 'border-white/10 bg-white/[0.03] text-white/80' : 'border-gray-200 bg-gray-50 text-gray-700'}`}>
                    <span className="font-semibold text-slate-400">{item?.expiredCount ?? 0}x</span>
                    <span>Expired</span>
                  </span>
                </div>

                <div className={`whitespace-nowrap text-xs sm:text-sm lg:border-l lg:px-4 ${theme === "dark" ? "lg:border-white/10 text-slate-300" : "lg:border-slate-200 text-slate-600"}`}>
                  <span className="lg:hidden font-medium mr-1">Last activity:</span>
                  {item?.latest?.updatedAt
                    ? new Date(item.latest.updatedAt).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })
                    : "—"}
                </div>

                <div className={`whitespace-nowrap text-xs sm:text-sm font-semibold capitalize lg:border-l lg:px-4 ${theme === "dark" ? "lg:border-white/10" : "lg:border-slate-200"} ${item?.latest?.status === 'pending' ? 'text-yellow-500'
                    : item?.latest?.status === 'accepted' ? 'text-green-500'
                      : item?.latest?.status === 'cancelled' ? 'text-red-500'
                        : 'text-slate-500'
                  }`}>
                  <span className="lg:hidden text-slate-400 mr-1">Status:</span>
                  {item?.latest?.status || "—"}
                </div>
              </div>
            </div>
          )) : (
            <div className={`py-15 text-center text-[14.5px] ${theme === "dark" ? "text-slate-400" : "text-slate-500"}`}>
              No invitation history found
            </div>
          )}
        </>
      ) : (
        <>
          <div className={`mt-7 hidden grid-cols-[minmax(0,1fr)_minmax(7rem,auto)_minmax(8rem,auto)_auto] items-center gap-4 rounded-lg px-4 py-2.5 text-sm font-semibold lg:grid ${theme === "dark"
            ? "border border-white/10 50 bg-zinc-950" : "bg-emerald-700 text-white"}`}>
            <span className={theme === "dark" ? "text-emerald-400" : "text-white"}>Invited user</span>
            <span className=" text-center px-2 mr-5">Status</span>
            <span className=" border-l border-white/20 px-5">Sent on</span>
            <span className=" border-l px-5 border-white/20 mr-38.5">Actions</span>
          </div>

          {(workspace_invitations_loading || selected_workspace !== workspace_id) ? (
            <div className="flex justify-center py-14" role="status" aria-label="Loading invitations">
              <div className={`h-8 w-8 animate-spin rounded-full border-4 border-t-transparent ${theme === "dark" ? "border-slate-500" : "border-blue-600"}`} />
            </div>

          ) : workspace_invitations.length > 0 ? workspace_invitations?.map((i) => (

            <div
              key={i?._id || i?.id}
              className={`mt-5 lg:mt-3 overflow-hidden rounded-lg border transition-colors ${theme === "dark" ? "border-white/10 bg-transparent text-white hover:border-white/20" : "border-slate-200 bg-white text-slate-900 hover:border-slate-400"}`}
            >
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 px-3 py-3 sm:gap-x-5 sm:gap-y-4 sm:px-4 md:grid-cols-[minmax(0,1fr)_auto_auto_auto] lg:px-5"
              >
                <div className="col-span-2 flex min-w-0 items-center gap-3 md:col-span-1">
                  <div
                    aria-hidden="true"
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-sm font-semibold uppercase text-white ring-2 ${theme === "dark" ? "ring-slate-700" : "ring-slate-100"}`}
                  >
                    {(i?.invitedUser?.name || i?.invitedEmail || "Null").trim().charAt(0)}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {i?.invitedUser?.name || i?.invitedEmail || "Null"}
                    </p>

                    <p
                      title={i?.invitedEmail}
                      className={`truncate text-sm ${theme === "dark" ? "text-slate-400" : "text-slate-500"}`}
                    >
                      {i?.invitedEmail || "Null"}
                    </p>
                  </div>
                </div>

                <div className="col-span-2 flex flex-col lg:flex-row min-w-0 items-start lg:items-center justify-between gap-0 lg:gap-3 md:contents">
                  <div className={`inline-flex min-w-0 shrink-0 items-center justify-center rounded-lg px-0 lg:px-3 py-1.5 text-sm font-semibold capitalize sm:min-w-28 sm:px-4
                  ${i?.status === 'pending' ? '  text-yellow-500' : i?.status === 'accepted' ? '  text-green-500' : i?.status === 'cancelled' ? ' text-red-500' : '  text-slate-500'}`}>
                    <span className="lg:hidden text-sm text-yellow-400 mr-1">Status : </span>
                    <span className=''>{i?.status || "Null"}</span>
                  </div>

                  <div className={`min-w-0 whitespace-nowrap text-right text-xs sm:text-sm md:min-w-32 md:border-l md:px-5 ${theme === "dark" ? "md:border-white/10" : "md:border-slate-200"}`}>
                    <span className='lg:hidden'>Sent on : </span>
                    {i?.createdAt || i?.sentAt
                      ? new Date(i?.createdAt || i?.sentAt).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })
                      : "—"}
                  </div>
                </div>

                <div className="col-span-2 flex w-full items-center justify-start gap-3 md:col-span-1 md:w-auto md:border-l md:px-5">
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowHistory(true)
                        setInvitationType('')
                      }}
                      className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${theme === "dark"
                        ? "border-slate-600 text-slate-200 hover:bg-[#2A2A2D]" : "border-slate-300 text-slate-700 hover:bg-slate-50"}`}
                    >
                      <History size={15} />
                      <span>History</span>
                    </button>
                    {i?.status === 'pending' ? (
                      <button
                        onClick={() => cancel_invitation(i?._id?.toString())}
                        type="button"
                        className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-red-700/70 px-3 py-1.5 text-sm font-medium text-red-500 transition-colors hover:bg-red-500/10"
                      >
                        <X size={16} />
                        <span>Cancel</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => resend_invitation(i?.invitedUser?.email?.toLowerCase().trim(), i?.invitedUser?._id?.toString())}
                        type="button"
                        className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-emerald-700/70 px-3 py-1.5 text-sm font-medium text-emerald-500 transition-colors hover:bg-emerald-500/10"
                      >
                        <RefreshCw size={16} />
                        <span>Resend</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

          )) : (
            <div className={`py-15 text-center text-[14.5px] ${theme === "dark" ? "text-slate-400" : "text-slate-500"}`}>
              No invitations sent yet
            </div>
          )}
        </>
      )}


    </div>
  )
}

export default Workspace_Invitation