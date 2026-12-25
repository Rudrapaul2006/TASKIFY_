import { accept_join_request, decline_join_request, setWorkspaceMembersCount } from '@/Redux_Store/workspaceSlice'
import get_all_join_request from '@/Workspace/Workspace_Hooks/get_all_join_request'
import axios from 'axios'
import { Calendar, Check, Clock, History, Search, UserX, X, XCircle } from 'lucide-react'
import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate, useParams } from 'react-router-dom'


const Join_Requests = () => {
  let navigate = useNavigate()
  let dispatch = useDispatch()
  let param = useParams()
  let workspace_id = param.id

  let [join_request_type, set_join_request_type] = useState('pending')
  let [showHistory, setShowHistory] = useState(false)

  // search and sorting useState :
  let [search_join_request, set_search_join_request] = useState('')
  let [sort_join_request, set_sort_join_request] = useState('')
  let [search_join_req_history, set_search_join_req_history] = useState('')
  let [sort_join_req_history, set_sort_join_req_history] = useState('')


  // get workspace join request [hook] - passing activity -> when clear activity then it fetch new data [admin hook]
  let refetch_join_req = get_all_join_request(!showHistory, join_request_type, search_join_request, sort_join_request)


  let { theme } = useSelector(state => state.theme)
  let { workspace_join_request_count, workspace_join_request, workspace_join_request_loading, workspaceMembersCount } = useSelector(state => state.workspace)


  let workspace_join_request_type = [
    { type: 'Pending', value: 'pending', count: `${workspace_join_request_count.pending ?? 0}`, icon: <Calendar size={14} /> },
    { type: 'Declined', value: 'declined', count: `${workspace_join_request_count.declined ?? 0}`, icon: <UserX size={14} /> },
    { type: 'Expired', value: 'expired', count: `${workspace_join_request_count.expired ?? 0}`, icon: <Clock size={14} /> }
  ]


  // Accept join request :
  let accept_join_req = async (joinReq_id) => {
    try {
      let res = await axios.post(`${import.meta.env.VITE_workspace_endpoint}/accept_join_request/${joinReq_id}`, {}, { withCredentials: true })

      if (res.data.success) {
        toast.success(res.data.message)
        dispatch(accept_join_request(res.data.acceptedRequest))
        dispatch(setWorkspaceMembersCount(workspaceMembersCount + 1))

        await refetch_join_req(false)
      }
    } catch (error) {
      console.log(error)
      toast.error(error?.response?.data?.message || 'Something error in accept api')
    }
  }

  // Reject join request :
  let decline_join_req = async (joinReq_id) => {
    try {
      let res = await axios.post(`${import.meta.env.VITE_workspace_endpoint}/decline_join_request/${joinReq_id}`, {}, { withCredentials: true })

      if (res.data.success) {
        toast.success(res.data.message)
        dispatch(decline_join_request(res.data.declineRequest))
        await refetch_join_req(false)
      }
    } catch (error) {
      console.log(error)
      toast.error(error?.response?.data?.message || 'Something error in accept api')
    }
  }

  // flash search and sort on url :
  useEffect(() => {
    set_search_join_request('')
    set_sort_join_request('')
    set_search_join_req_history('')
    set_sort_join_req_history('')
  }, [dispatch, workspace_id])


  return (
    <>
      <div className={`sticky top-[107.5px] sm:top-[115px] z-[40] pt-1.5 pb-1.5 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 ${theme === "dark" ? "bg-[#1a1a1b]" : "bg-gray-50"}`}>

        <div className="mt-2 flex flex-col gap-4 lg:flex-row lg:items-center">
          <div className={`py-1.5 pb-3 lg:pb-0 lg:py-0 flex w-full flex-wrap items-center gap-1 rounded-md lg:w-auto ${theme === 'dark' ? 'border border-white/10 bg-[#262729]' : 'border border-gray-200 bg-gray-100'}`}>
            {workspace_join_request_type?.map((i) => (
              <button
                key={i?.value}
                onClick={() => {
                  set_join_request_type(i?.value)
                  setShowHistory(false)
                }}
                type="button"
                className={`inline-flex mt-1 lg:mt-0 min-h-9 ml-2 lg:ml-0 cursor-pointer items-center justify-center rounded-md px-3 py-1.5 text-sm font-medium capitalize transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2
                  ${theme === 'dark' ? join_request_type === i?.value ? 'border border-white/10 bg-black/60 text-white sm:border-transparent'
                    : 'border border-white/10 text-white/60 hover:border-white/10 hover:bg-black/50 hover:text-white/90 sm:border-transparent'
                    : join_request_type === i?.value ? 'border border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700 sm:border-transparent'
                      : 'border border-gray-300 bg-transparent text-gray-600 hover:bg-white hover:text-emerald-700 sm:border-transparent'}`}
              >
                <span className="flex items-center justify-center gap-2">
                  {i?.icon}
                  <span>{i?.type}</span>
                  <span className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-xs font-semibold tabular-nums ${join_request_type === i?.value
                    ? theme === 'dark' ? 'bg-emerald-900/78 text-emerald-200' : 'bg-emerald-200 text-black/80' : theme === 'dark' ? 'bg-white/10 text-white/70' : 'bg-gray-100 text-gray-600'}`}>
                    {i?.count ?? 0}
                  </span>
                </span>
              </button>
            ))}
          </div>

          <button
            type="button"
            aria-label="Invitation history"
            onClick={() => {
              set_join_request_type('')
              setShowHistory(true)
            }}
            className={`inline-flex h-9.5 w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md border px-3 text-sm font-medium transition-all duration-200 lg:ml-auto lg:w-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2
              ${showHistory
                ? theme === 'dark'
                  ? 'border-red-500 bg-zinc-950 text-zinc-100'
                  : 'border-emerald-700 bg-emerald-600 text-white hover:bg-emerald-700'
                : theme === 'dark'
                  ? 'border-transparent bg-[#262729] text-zinc-100 hover:border-white/10 hover:bg-black/60'
                  : 'border-gray-300 bg-transparent text-gray-600 hover:border-emerald-500/40 hover:bg-white hover:text-emerald-700'}`}
          >
            <History className="h-4 w-4" />
            <span>History</span>
          </button>
        </div>

        <hr className={`mt-3.5 pb-2 border-t ${theme === "dark" ? "border-white/10" : "border-slate-200"}`} />

        {/* searching and sorting */}
        {showHistory === false && <div className="mt-2.5 lg:mt-2 flex w-full flex-col gap-2 sm:flex-row sm:items-center lg:w-auto lg:flex-1">
          <div className="relative h-10 w-full sm:max-w-85 sm:flex-1">
            <Search
              size={17}
              className={`pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 ${theme === "dark" ? "text-slate-400" : "text-slate-500"}`}
            />
            <input
              type="text"
              value={search_join_request}
              onChange={(e) => {
                set_search_join_request(e.target.value)
                set_sort_join_request('')
              }}
              placeholder="Search name or email"
              className={`h-9.5 w-full rounded-lg border pr-3 pl-10 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 
                    ${theme === "dark" ? "border-white/10 bg-[#2A2A2D] text-white placeholder:text-slate-400" : "border-slate-300 bg-white text-slate-900 placeholder:text-slate-500"}`}
            />
          </div>

          <div className="h-9.5 mb-0.5 w-full sm:w-auto">
            <select
              value={sort_join_request}
              onChange={(e) => {
                set_search_join_request('')
                set_sort_join_request(e.target.value)
              }}
              className={`h-full w-full rounded-lg border px-2 outline-none sm:w-48 ${theme === "dark" ? "border-white/10 bg-[#2A2A2D] text-white focus:ring focus:ring-blue-500" : "border-slate-300 bg-white text-slate-900 focus:ring focus:ring-blue-500"}`}
            >
              <option value="">Sort</option>
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
            </select>
          </div>
        </div>}

        {/* searching and sorting for history */}
        {showHistory === true && <div className="mt-2.5 lg:mt-2 flex w-full flex-col gap-2 sm:flex-row sm:items-center lg:w-auto lg:flex-1">
          <div className="relative h-10 w-full sm:max-w-85 sm:flex-1">
            <Search
              size={17}
              className={`pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 ${theme === "dark" ? "text-slate-400" : "text-slate-500"}`}
            />
            <input
              type="text"
              value={search_join_req_history}
              onChange={(e) => {
                set_search_join_req_history(e.target.value)
                set_sort_join_req_history('')
              }}
              placeholder="Search name or email"
              className={`h-9.5 w-full rounded-lg border pr-3 pl-10 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 
                    ${theme === "dark" ? "border-white/10 bg-[#2A2A2D] text-white placeholder:text-slate-400" : "border-slate-300 bg-white text-slate-900 placeholder:text-slate-500"}`}
            />
          </div>

          <div className="h-9.5 mb-0.5 w-full sm:w-auto">
            <select
              value={sort_join_req_history}
              onChange={(e) => {
                set_search_join_req_history('')
                set_sort_join_req_history(e.target.value)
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
      </div>


      {/* user's join request  */}
      <div className={`mt-5.5 hidden grid-cols-[minmax(0,1fr)_9rem_21rem] items-center gap-4 rounded-lg px-4 py-2.5 text-sm font-semibold lg:grid ${theme === "dark"
        ? "border border-white/10 bg-zinc-950" : "bg-emerald-700 text-white"}`}>
        <span className={theme === "dark" ? "text-emerald-400" : "text-white"}>User</span>
        <span className="border-l border-r border-white/20 px-4">Date</span>
        <span className="px-2">Actions</span>
      </div>

      {workspace_join_request_loading ? (
        <div className='w-full flex items-center justify-center'>
          <div className={`mt-12 h-8 w-8 animate-spin rounded-full border-4 border-t-transparent ${theme === "dark" ? "border-slate-500" : "border-blue-600"}`} />
        </div>
      ) : workspace_join_request?.length > 0 ?

        (workspace_join_request?.map(i => {
          let reqUser = i?.userDetails || (typeof i?.user === 'object' ? i?.user : null)

          return (
            <main key={i?._id || i?.id}>
              <div
                className={`mt-2 grid grid-cols-1 items-center gap-4 rounded-lg border px-4 py-3.5 lg:grid-cols-[minmax(0,1fr)_9rem_21rem]
                  ${theme === "dark" ? "border-white/10 bg-transparent text-white" : "border-slate-200 bg-white text-slate-900"}`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  {reqUser?.avatar ? (
                    <img
                      src={reqUser?.avatar}
                      alt={reqUser?.name || "User"}
                      className={`h-10 w-10 shrink-0 rounded-full object-cover ring-2 ${theme === "dark" ? "ring-slate-700" : "ring-slate-100"}`}
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-sm font-semibold uppercase text-white ring-2 ${theme === "dark" ? "ring-slate-700" : "ring-slate-100"}`}
                    >
                      {(reqUser?.name || reqUser?.email || "U").trim().charAt(0).toUpperCase()}
                    </div>
                  )}

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {reqUser?.name || "Null"}
                    </p>

                    <p
                      title={reqUser?.email}
                      className={`truncate text-sm ${theme === "dark" ? "text-slate-400" : "text-slate-500"}`}
                    >
                      {reqUser?.email || "Null"}
                    </p>
                  </div>
                </div>

                <div className={`lg:border-l lg:border-r lg:px-4 ${theme === "dark" ? "lg:border-white/10" : "lg:border-slate-200"}`}>
                  <span className={`text-sm whitespace-nowrap ${theme === "dark" ? "text-slate-400" : "text-slate-500"}`}>
                    {i?.createdAt && !Number.isNaN(new Date(i?.createdAt).getTime())
                      ? new Date(i?.createdAt).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })
                      : "Date unavailable"}
                  </span>
                </div>

                <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 lg:px-2">

                  <button
                    type="button"
                    onClick={() => {
                      setShowHistory(true)
                      set_join_request_type('')
                    }}
                    className={`w-full sm:w-auto cursor-pointer inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${theme === "dark"
                      ? "border-slate-600 text-slate-200 hover:bg-[#2A2A2D]" : "border-slate-300 text-slate-700 hover:bg-slate-50"}`}
                  >
                    <History size={15} />
                    <span>History</span>
                  </button>

                  {i?.status === 'pending' && (
                    <>
                      <button
                        onClick={() => accept_join_req(i?._id?.toString())}
                        type="button"
                        className={`w-full sm:w-auto cursor-pointer inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium transition-all duration-200 active:scale-[0.98] ${theme === "dark"
                          ? "border-slate-600 text-slate-200 hover:bg-[#2A2A2D]" : "border-slate-300 text-slate-700 hover:bg-slate-50"}`}
                      >
                        <Check color="green" size={18} />
                        <span>Accept</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => decline_join_req(i?._id)}
                        className={`w-full sm:w-auto cursor-pointer inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium transition-all duration-200 active:scale-[0.98] ${theme === "dark"
                          ? "border-slate-600 text-slate-200 hover:bg-[#2A2A2D]" : "border-slate-300 text-slate-700 hover:bg-slate-50"}`}
                      >
                        <X color="red" size={18} />
                        <span>Cancel</span>
                      </button>
                    </>
                  )}

                </div>
              </div>
            </main>
          )
        })
        ) : (
          <div className='mt-15 text-sm text-gray-500 w-full flex items-center justify-center'>
            No request founded yet
          </div>
        )}

    </>
  )
}

export default Join_Requests
