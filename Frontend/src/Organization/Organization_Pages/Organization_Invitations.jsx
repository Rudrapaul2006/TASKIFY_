import axios from 'axios'
import { Calendar, XCircle, UserX, Clock, AlertTriangle, Send, History } from 'lucide-react'
import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useDispatch, useSelector } from 'react-redux'
import get_all_org_invitations from '../Organization_Hooks/get_all_org_invitations'
import get_all_org_invitation_history from '../Organization_Hooks/get_all_org_invitation_history'

const UserAvatar = ({ src, alt, fallbackLetter, className, fallbackClassName }) => {
  let [imgError, setImgError] = useState(false)

  useEffect(() => {
    setImgError(false)
  }, [src])

  if (src && !imgError) {
    return (
      <img
        src={src}
        alt={alt}
        onError={() => setImgError(true)}
        className={className}
      />
    )
  }

  return (
    <div aria-hidden="true" className={fallbackClassName}>
      {fallbackLetter}
    </div>
  )
}

const Organization_Invitations = () => {

  let { theme } = useSelector(state => state.theme)
  let { selected_workspace } = useSelector(state => state.workspace)
  let { organization, selected_org, organization_invitations, organization_invitations_tab_count, organization_invitation_loading, organization_invitations_history, organization_invitations_history_loading } = useSelector(state => state.organization)
  let { id: org_id } = useParams()
  let active_org_id = org_id || selected_org
  let hasOrgAccess = Boolean(active_org_id && Array.isArray(organization) && organization.some((o) => (o?.organization?._id || o?._id) === active_org_id))


  // Organization Invitation Type :
  let org_invitation_type = [
    { type: 'Pending', value: 'pending', count: `${organization_invitations_tab_count?.pending ?? 0}`, icon: <Calendar size={14} /> },
    { type: 'Canceled', value: 'canceled', count: `${organization_invitations_tab_count?.canceled ?? 0}`, icon: <XCircle size={14} /> },
    { type: 'User Declined', value: 'declined', count: `${organization_invitations_tab_count?.declined ?? 0}`, icon: <UserX size={14} /> },
    { type: 'Expired', value: 'expired', count: `${organization_invitations_tab_count?.expired ?? 0}`, icon: <Clock size={14} /> },
    { type: 'Not Approved', value: 'not_approved', count: `${organization_invitations_tab_count?.not_approved ?? 0}`, icon: <AlertTriangle size={14} /> }
  ]

  let [invitation_type, set_invitation_type] = useState('pending')
  let [showHistory, setShowHistory] = useState(false)

  let formatDate = (dateStr) => {
    if (!dateStr) return '_'
    let date = new Date(dateStr)
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  }

  let header_divider = theme === 'dark' ? 'lg:border-emerald-400/20' : 'lg:border-emerald-300'

  // Get Pending Invitations 
  let refetch_invitations = get_all_org_invitations(!showHistory, invitation_type) // get pending invitations [only for admin/ owner]
  get_all_org_invitation_history(showHistory)


  // search user for invitation
  let [searchValue, setSearchValue] = useState('')
  let [loading, setLoading] = useState(false)
  let [result, setResult] = useState([])

  useEffect(() => {
    let query = searchValue.trim()
    if (!query || !selected_workspace || !selected_org) {
      setLoading(false)
      setResult([])
      return
    }

    setLoading(true)

    let controller = new AbortController()

    let timer = setTimeout(async () => {
      try {
        let res = await axios.get(`${import.meta.env.VITE_organization_endpoint}/organization/search_for_invitation/${selected_workspace}/${selected_org}?email=${encodeURIComponent(query)}`,
          { withCredentials: true, signal: controller.signal }
        )

        if (res.data.success) {
          setResult(res.data.users || [])
        } else {
          setResult([])
        }
      } catch (error) {
        if (!axios.isCancel(error)) console.log(error)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }, 300)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }

  }, [searchValue, selected_workspace, selected_org])


  // sent invitation to user :
  let [sending_invitation_email, set_sending_invitation_email] = useState(null)

  let send_invitation = async (invited_user_email) => {
    if (!invited_user_email || !selected_workspace || !selected_org) return

    try {
      set_sending_invitation_email(invited_user_email)
      let res = await axios.post(`${import.meta.env.VITE_organization_endpoint}/send_invitation_to_user/${selected_workspace}/${selected_org}`, { invited_user_email: invited_user_email }, { withCredentials: true })

      if (res.data.success) {
        // dispatch(add_organization_invitation(res.data.invitation))

        setResult(users => users?.map(user =>
          user?.email === invited_user_email ? { ...user, has_active_org_invitation: true } : user
        ))

        // fetch invitation after send invitation :
        await refetch_invitations(false)

        toast.success(res.data.message)
      }
    } catch (error) {
      console.log(error)
      toast.error(error?.response?.data?.message || 'something error in sent invitation')
    } finally {
      // setTimeout(() => { set_sending_invitation_email(null) }, 300)
      set_sending_invitation_email(null)
    }
  }

  // cancel organization invitation :
  let cancel_user_org_invitation = async (invitation_id) => {
    try {
      let res = await axios.patch(`${import.meta.env.VITE_organization_endpoint}/cancel_invitation/${selected_workspace}/${selected_org}/${invitation_id}` , {} ,{withCredentials: true} )

      if (res.data.success){
        toast.success(res.data.message)
        await refetch_invitations(false)
      }
    } catch (error) {
      console.log(error);
      toast.error(error?.response?.data?.message || 'something error in cancel invitation')
    }
  }

  // Resend Invitation :
  let resend_org_invitation_to_user = async (invitation_id) => {
    try {
        let res = await axios.patch(`${import.meta.env.VITE_organization_endpoint}/resend_invitation/${selected_workspace}/${selected_org}/${invitation_id}` , {} , {withCredentials: true})

        if (res.data.success){
          toast.success(res.data.message)
          await refetch_invitations(false)
        }
    } catch (error) {
      console.log(error);
      toast.error(error?.response?.data?.message || 'something error in resend invitation')
    }
  }


  return (
    <>
      {/* user search */}
      {hasOrgAccess && (
        <div className={`w-full min-w-0 rounded-lg border px-3 py-3 sm:px-5 sm:py-5 ${theme === 'dark' ? 'border-white/10 bg-zinc-900/40' : 'border-gray-200 bg-white shadow-sm'}`}>
        <h2 className={`text-base font-qbold sm:text-lg ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
          Invite user to organization
        </h2>

        <div className='flex flex-col'>
          <form onSubmit={(e) => e.preventDefault()} className='mt-3 flex w-full min-w-0 flex-col gap-2 sm:flex-row sm:gap-3'>
            <div className="relative w-full sm:flex-1">
              <input type="email" placeholder="Search user by name or email"
                value={searchValue}
                onChange={(e) => { setSearchValue(e.target.value) }}
                className={`h-11 w-full min-w-0 rounded-md border px-3 pr-10 text-sm outline-none transition focus:ring-2 ${theme === 'dark' ? 'border-white/10 bg-transparent text-white placeholder:text-white/40 focus:border-white/20 focus:ring-white/10' : 'border-gray-300 bg-white text-gray-900 placeholder:text-gray-400 focus:border-gray-400 focus:ring-gray-200'}`}
              />
              {searchValue && (
                <button type="button" onClick={() => setSearchValue('')} aria-label="Clear search"
                  className={`absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-lg leading-none transition cursor-pointer ${theme === 'dark' ? 'text-white/60 bg-white/10 hover:bg-white/20 hover:text-white' : 'text-gray-500 bg-gray-100 hover:bg-gray-200 hover:text-gray-900'}`}
                >
                  ×
                </button>
              )}
            </div>
          </form>

          {searchValue && loading ? <p className={`mt-3 text-sm ${theme === 'dark' ? 'text-white/60' : 'text-gray-500'}`}> Loading... </p> :

            searchValue && result?.length === 0 ? (<p className={`mt-3 text-sm ${theme === 'dark' ? 'text-white/60' : 'text-gray-500'}`}>
              No user found with this email
            </p>) : (
              <>
                <div className="mt-3 max-h-80 space-y-2 overflow-y-auto pr-2">
                  {result?.map((user) => (
                    <div
                      key={user?._id || user?.email}
                      className={`flex min-w-0 flex-col items-stretch gap-2.5 rounded-lg border px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3 ${theme === 'dark' ? 'border-white/10 text-white' : 'border-gray-200 text-gray-900'}`}
                    >
                      <div className='flex min-w-0 flex-col sm:flex-1'>
                        <div className="min-w-0">
                          {user?.name && (<p className="truncate text-sm font-medium">{user?.name}</p>)}
                          {user?.email && (
                            <p className={`truncate text-sm ${user?.name ? 'mt-0.5 ' : ''}${theme === 'dark' ? 'text-white/60' : 'text-gray-500'}`}>
                              {user?.email}
                            </p>
                          )}
                        </div>

                        {user?.message && (<span className={`mt-1 w-fit text-xs font-medium sm:text-sm ${theme === 'dark' ? ' text-yellow-300' : 'text-red-800'}`}>
                          {user.message}
                        </span>
                        )}
                      </div>

                      {user?.workspace_owner === true ?
                        <span
                          className={`flex h-10 w-full shrink-0 cursor-not-allowed items-center justify-center whitespace-nowrap rounded-md border px-4 text-sm font-medium sm:w-auto sm:min-w-[150px] ${theme === 'dark' ? 'border-emerald-400/20 bg-emerald-500/30 text-emerald-300'
                            : 'border-emerald-300 bg-emerald-100 text-emerald-700'}`}
                        >
                          Workspace Owner
                        </span> : user?.organization_membership !== true ? <button
                          type="button"
                          disabled={sending_invitation_email === user?.email || user?.has_active_org_invitation === true || user?.has_active_workspace_invitation === true}
                          onClick={() => send_invitation(user?.email)}
                          className={`flex h-10 w-full shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md border px-4 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:min-w-[150px] 
                          ${theme === 'dark' ? `border-white/10 bg-white/10 text-white ${(user?.has_active_org_invitation === true || user?.has_active_workspace_invitation === true) ? '' : 'hover:bg-white/15'}`
                              : `border-gray-300 bg-white text-gray-900 ${(user?.has_active_org_invitation === true || user?.has_active_workspace_invitation === true) ? '' : 'hover:border-gray-400 hover:bg-gray-50'}`}`}
                        >
                          <Send size={14} />
                          {sending_invitation_email === user?.email ? "Sending..." : user?.has_active_workspace_invitation === true
                            ? "Workspace Invite Pending" : user?.has_active_org_invitation === true
                              ? "Invitation Sent" : "Send Invitation"}
                        </button> : <span
                          className={`flex h-10 w-full shrink-0 items-center justify-center whitespace-nowrap rounded-md border px-4 text-sm font-medium sm:w-auto sm:min-w-[150px] ${theme === 'dark'
                            ? 'border-blue-400/20 bg-blue-500/20 text-blue-300'
                            : 'border-blue-400 bg-blue-300 text-blue-700'}`}
                        >
                          Member
                        </span>}
                    </div>
                  ))}
                </div>

                {searchValue && <div className='mt-4 flex justify-end pr-3'>
                  <button
                    onClick={() => setSearchValue('')}
                    className="cursor-pointer rounded-md border border-red-500 bg-red-500 px-4 py-2 text-sm font-medium text-white transition hover:border-red-600 hover:bg-red-600"
                  >
                    Close
                  </button>
                </div>}
              </>
            )}
        </div>
      </div>
      )}

      {/* Buttons */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-4 lg:gap-3 lg:mt-8">
        <div className={`flex w-full flex-wrap items-center gap-2 lg:gap-1 rounded-md px-1 py-2 sm:w-fit sm:gap-2 lg:px-0 lg:py-0 ${theme === 'dark' ? 'border border-white/10 bg-[#262729]' : 'border border-gray-200 bg-gray-100'}`}>
          {org_invitation_type?.map((i) => (
            <button
              key={i?.value}
              type="button"
              aria-pressed={i?.value?.toLowerCase().trim() === invitation_type?.toLowerCase().trim()}
              onClick={() => {
                setShowHistory(false)
                set_invitation_type(i?.value)
              }}
              className={`inline-flex min-h-9 ml-1 lg:ml-0 cursor-pointer items-center justify-center rounded-md px-3 py-1.5 text-sm font-medium capitalize transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2
                ${theme === 'dark' ? (i?.value?.toLowerCase().trim() === invitation_type?.toLowerCase().trim() ? 'border border-white/10 bg-black/70 text-zinc-100 shadow-sm sm:border-transparent'
                  : 'border border-white/10 text-white/60 hover:border-white/10 hover:bg-black/50 hover:text-white/90 sm:border-transparent') : (i?.value?.toLowerCase().trim() === invitation_type?.toLowerCase().trim()
                    ? 'border border-gray-300 bg-emerald-600 text-white shadow-sm sm:border-transparent' : 'border border-gray-300 bg-transparent text-gray-600 hover:bg-white hover:text-emerald-700 sm:border-transparent')}`}
            >
              <span className='flex items-center justify-center gap-2'>
                {i?.icon} {i?.type}

                <span className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-xs font-semibold tabular-nums ${i?.value?.toLowerCase().trim() === invitation_type?.toLowerCase().trim() ? (theme === 'dark' ? 'bg-emerald-500/25 text-emerald-200' : 'bg-emerald-200 text-emerald-800')
                  : (theme === 'dark' ? 'bg-white/10 text-white/70' : 'bg-gray-100 text-gray-600')}`}>
                  {i?.count}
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
            set_invitation_type('')
          }}
          className={`inline-flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-md border px-3 py-1.5 text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2
            ${theme === 'dark' ? (showHistory ? 'border-red-600 bg-black/70  shadow-sm' : 'border-transparent bg-[#262729] text-zinc-100 hover:bg-black/60')
              : (showHistory ? 'border-emerald-700 text-emerald-600 shadow-sm' : 'border-gray-300 bg-transparent text-gray-600 hover:bg-white hover:text-emerald-700')}`}
        >
          <History className="h-4 w-4" />
          <span>History</span>
        </button>
      </div>

      <hr className={`my-3 border-0 border-t ${theme === 'dark' ? 'border-white/30' : 'border-gray-300'}`} />

      {/* pending organization invitations and invitation History*/}
      {showHistory ? (
        <div className={`mt-4 rounded-lg ${theme === 'dark' ? 'bg-zinc-900/40' : 'bg-white'}`}>
          <div className={`mt-7 hidden grid-cols-[minmax(0,1.2fr)_minmax(0,1.4fr)_8rem] items-center gap-4 rounded-lg px-4 py-2.5 text-sm font-semibold lg:grid ${theme === "dark"
            ? "border border-white/10 bg-zinc-950" : "bg-emerald-700 text-white"}`}>
            <span className={theme === "dark" ? "text-emerald-400" : "text-white"}>Invited user</span>
            <span className="px-2">Invitation breakdown</span>
            <span className="border-l border-white/20 px-4">Last activity</span>
          </div>

          {organization_invitations_history_loading ? (
            <div className="flex justify-center py-14" role="status" aria-label="Loading invitation history">
              <div className={`h-8 w-8 animate-spin rounded-full border-4 border-t-transparent ${theme === "dark" ? "border-slate-500" : "border-blue-600"}`} />
            </div>
          ) : Array.isArray(organization_invitations_history) && organization_invitations_history.length > 0 ? (
            organization_invitations_history?.map((item) => {
              let cancelledCount = (item?.canceled || 0) + (item?.organization_canceled || 0)
              return (
                <div
                  key={item?.email}
                  className={`mt-5 lg:mt-3 overflow-hidden rounded-lg border transition-colors ${theme === "dark" ? "border-white/10 bg-transparent text-white hover:border-white/20" : "border-slate-200 bg-white text-slate-900 hover:border-slate-400"}`}
                >
                  <div className="grid grid-cols-1 items-center gap-3 px-3 py-3 sm:px-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1.4fr)_8rem] lg:gap-4 lg:px-5">
                    <div className="flex min-w-0 items-center gap-3">
                      <UserAvatar
                        src={item?.invitedUser?.avatar}
                        alt={item?.invitedUser?.name || item?.email || 'User'}
                        fallbackLetter={(item?.invitedUser?.name || item?.email || "N").trim().charAt(0)}
                        className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-slate-100 dark:ring-slate-700"
                        fallbackClassName={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-sm font-semibold uppercase text-white ring-2 ${theme === "dark" ? "ring-slate-700" : "ring-slate-100"}`}
                      />

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">
                          {item?.invitedUser?.name || item?.email || "Unknown"}
                        </p>
                        <p
                          title={item?.email}
                          className={`truncate text-xs ${theme === "dark" ? "text-slate-400" : "text-slate-500"}`}
                        >
                          {item?.email || "—"}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs ${theme === 'dark' ? 'border-white/10 bg-white/[0.03] text-white/80' : 'border-gray-200 bg-gray-50 text-gray-700'}`}>
                        <span className="font-semibold text-emerald-500">{item?.totalSent ?? 0}x</span>
                        <span>Sent</span>
                      </span>
                      <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs ${theme === 'dark' ? 'border-white/10 bg-white/[0.03] text-white/80' : 'border-gray-200 bg-gray-50 text-gray-700'}`}>
                        <span className="font-semibold text-red-500">{cancelledCount}x</span>
                        <span>Cancelled</span>
                      </span>
                      <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs ${theme === 'dark' ? 'border-white/10 bg-white/[0.03] text-white/80' : 'border-gray-200 bg-gray-50 text-gray-700'}`}>
                        <span className="font-semibold text-amber-500">{item?.declined ?? 0}x</span>
                        <span>Declined</span>
                      </span>
                      <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs ${theme === 'dark' ? 'border-white/10 bg-white/[0.03] text-white/80' : 'border-gray-200 bg-gray-50 text-gray-700'}`}>
                        <span className="font-semibold text-slate-400">{item?.expired ?? 0}x</span>
                        <span>Expired</span>
                      </span>
                      <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs ${theme === 'dark' ? 'border-white/10 bg-white/[0.03] text-white/80' : 'border-gray-200 bg-gray-50 text-gray-700'}`}>
                        <span className="font-semibold text-rose-500">{item?.workspace_rejected ?? 0}x</span>
                        <span>WS Rejected</span>
                      </span>
                    </div>

                    <div className={`whitespace-nowrap text-xs sm:text-sm lg:border-l lg:px-4 ${theme === "dark" ? "lg:border-white/10 text-slate-300" : "lg:border-slate-200 text-slate-600"}`}>
                      <span className="lg:hidden font-medium mr-1">Last activity:</span>
                      {item?.latestInvitationAt ? formatDate(item.latestInvitationAt) : "—"}
                    </div>
                  </div>
                </div>
              )
            })
          ) : (
            <div className={`py-15 text-center text-[14.5px] ${theme === "dark" ? "text-slate-400" : "text-slate-500"}`}>
              No invitation history found
            </div>
          )}
        </div>
      ) :
        <div className={`mt-4 rounded-lg ${theme === 'dark' ? ' bg-zinc-900/40' : ' bg-white'}`}>

          <div className={`mt-7 h-10 hidden lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1.1fr)_minmax(0,0.9fr)_minmax(0,1fr)_216px] lg:items-center lg:gap-4 rounded-md border px-4 py-2.5 text-xs font-semibold tracking-wide ${theme === 'dark'
            ? 'border-white/10 bg-zinc-950 text-zinc-300 shadow-[inset_0_1px_0_0_rgba(0,0,0,0.4)]' : 'border-emerald-600 bg-emerald-600 text-white'}`}>
            <span className={theme === 'dark' ? 'text-emerald-300' : ''}>Invited user</span>
            <span className={`lg:ml-2 lg:border-l lg:pl-4 ${header_divider}`}>Sent by</span>
            <span className={`lg:ml-2 lg:border-l lg:pl-4 ${header_divider}`}>Sent on</span>
            <span className={`lg:ml-2 lg:border-l lg:pl-4 ${header_divider}`}>Status</span>
            <span className={`lg:ml-2 lg:border-l lg:pl-4 ${header_divider}`} aria-hidden="true" />
          </div>

          {organization_invitation_loading ? (
            <div className={`mt-15 w-full h-full flex items-center justify-center ${theme === 'dark' ? 'text-white/60' : 'text-gray-500'}`}>
              <div className="flex items-center gap-2 text-sm font-normal">
                <span className={`h-7 w-7 animate-spin rounded-full border-2 border-current border-t-transparent ${theme === 'dark' ? 'text-white/30' : 'text-gray-500'}`} aria-hidden="true" />
              </div>
            </div>
          ) : Array.isArray(organization_invitations) && organization_invitations.length > 0 ? (
            <div className="mt-3 max-h-[55vh] overflow-y-auto pr-2 lg:max-h-none lg:overflow-visible lg:pr-0">
              <div className="space-y-3">
              {organization_invitations?.map((org_invi) => {
                let isPendingSlot = invitation_type === 'pending'
                let statusLabel = org_invi?.status?.replace(/_/g, ' ') || 'pending'
                let statusTextColor =
                  org_invi?.status === 'pending' ? 'text-amber-400'
                    : org_invi?.status === 'pending_workspace_approval' ? 'text-blue-400'
                      : org_invi?.status === 'canceled' || org_invi?.status === 'organization_canceled' ? 'text-red-400'
                        : org_invi?.status === 'declined' ? 'text-orange-400'
                          : org_invi?.status === 'workspace_rejected' ? 'text-rose-400' : 'text-slate-400'

                return (
                  <div
                    key={org_invi?._id || org_invi?.invitedEmail}
                    className={`flex flex-col gap-3 rounded-md border px-4 py-3 transition lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1.1fr)_minmax(0,0.9fr)_minmax(0,1fr)_216px] lg:items-center lg:gap-4 ${theme === 'dark' ? 'border-white/10 bg-transparent text-white hover:border-white/30' : 'border-gray-300 bg-transparent text-gray-900 hover:border-gray-400'}`}
                  >
                    {/* Invited user */}
                    <div className="flex min-w-0 items-center gap-3">
                      <UserAvatar
                        src={org_invi?.invitedUser?.avatar}
                        alt={org_invi?.invitedUser?.name || org_invi?.invitedEmail || 'User'}
                        fallbackLetter={(org_invi?.invitedUser?.name || org_invi?.invitedEmail || '_').trim().charAt(0)}
                        className="h-9 w-9 shrink-0 rounded-full object-cover"
                        fallbackClassName="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-sm font-semibold uppercase text-white"
                      />

                      <div className="min-w-0">
                        <span className={`mb-0.5 block text-xs opacity-60 lg:hidden ${theme === 'dark' ? 'text-white/70' : 'text-gray-500'}`}>Invited user:</span>
                        <p className="truncate text-sm font-semibold leading-tight">
                          {org_invi?.invitedUser?.name || org_invi?.invitedEmail || 'Null'}
                        </p>
                        <p
                          title={org_invi?.invitedEmail}
                          className={`mt-0.5 truncate text-xs ${theme === 'dark' ? 'text-white/55' : 'text-gray-500'}`}
                        >
                          {org_invi?.invitedEmail || 'Null'}
                        </p>
                      </div>
                    </div>

                    {/* Sent by */}
                    <div className={`truncate w-fit rounded-md border px-3 py-1 text-sm lg:ml-2 lg:border-l lg:pl-4 ${theme === 'dark' ? 'border-white/20 bg-dark text-white/80' : 'border-gray-300 bg-gray-50 text-gray-700'}`}>
                      <span className="lg:hidden text-xs opacity-60 mr-1.5">Sent by:</span>
                      {org_invi?.invitedBy?.name || org_invi?.invitedBy?.email || 'Unknown'}
                    </div>

                    {/* Sent on */}
                    <div className={`whitespace-nowrap text-sm lg:ml-2 lg:border-l lg:pl-4 ${theme === 'dark' ? 'border-white/20 text-white/80' : 'border-gray-300 text-gray-700'}`}>
                      <span className="lg:hidden text-xs opacity-60 mr-1.5">Sent on:</span>
                      {org_invi?.createdAt ? formatDate(org_invi?.createdAt) : '_'}
                    </div>

                    {/* Status */}
                    <div className={`flex items-center gap-2 text-sm font-medium capitalize lg:ml-2 lg:border-l lg:pl-4 ${theme === 'dark' ? 'border-white/20' : 'border-gray-300'} ${statusTextColor}`}>
                      <span className="lg:hidden text-xs opacity-60 mr-1.5">Status:</span>
                      <span className="truncate">{statusLabel}</span>
                    </div>

                    {/* Actions */}
                    <div className={`flex flex-wrap items-center gap-2 lg:ml-2 lg:border-l lg:pl-4 lg:justify-end ${theme === 'dark' ? 'border-white/20' : 'border-gray-300'}`}>
                      <span className={`w-full text-xs opacity-60 lg:hidden ${theme === 'dark' ? 'text-white/70' : 'text-gray-500'}`}>Actions:</span>
                      <button
                        type="button"
                        onClick={() => {
                          setShowHistory(true)
                          set_invitation_type('')
                        }}
                        className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border bg-transparent px-3 text-xs font-medium transition ${theme === 'dark' ? 'border-white/15 text-white/85 hover:bg-white/10' : 'border-gray-300 text-gray-900 hover:bg-gray-100' }`}
                      >
                        <History size={14} />
                        <span className={theme === 'dark' ? 'text-white/85' : 'text-gray-900'}>History</span>
                      </button>

                      {isPendingSlot ? (
                        <button
                          type="button"
                          onClick={() => cancel_user_org_invitation(org_invi?._id)}
                          className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition ${theme === 'dark'
                              ? 'border-red-500/40 bg-transparent text-red-400 hover:bg-red-500/10'
                              : 'border-red-300 bg-red-50 text-red-600 hover:bg-red-100'
                            }`}
                        >
                          <XCircle size={14} />
                          <span>Cancel</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => resend_org_invitation_to_user(org_invi?._id)}
                          className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition ${theme === 'dark'
                              ? 'border-emerald-500/40 bg-transparent text-emerald-400 hover:bg-emerald-500/10'
                              : 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            }`}
                        >
                          <Send size={14} />
                          <span>Resend</span>
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
              </div>
            </div>
          ) : (
            <h3 className={`mt-15 mx-auto w-fit mb-3 text-sm font-normal ${theme === 'dark' ? 'text-white/50' : 'text-gray-900'}`}>
              No invitations found
            </h3>
          )}
        </div>}
    </>
  )
}


export default Organization_Invitations
