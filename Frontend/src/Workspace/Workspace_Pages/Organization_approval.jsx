import axios from "axios"
import { ShieldCheck } from "lucide-react"
import { useEffect, useState } from "react"
import toast from "react-hot-toast"
import { useSelector } from "react-redux"
import { useParams } from "react-router-dom"

const Organization_approval = () => {
  let { id: workspace_id } = useParams()
  let { theme } = useSelector((state) => state.theme)
  let { workspace } = useSelector((state) => state.workspace)
  let { organization, selected_org } = useSelector((state) => state.organization)

  let currentWorkspace = workspace?.find((ws) => ws?.workspace?._id === workspace_id)
  let isOwner = currentWorkspace?.role === "workspace_owner"

  let [orgApprovals, setOrgApprovals] = useState([])
  let [orgApprovalsLoading, setOrgApprovalsLoading] = useState(false)
  let [approvingOrgInvId, setApprovingOrgInvId] = useState(null)

  useEffect(() => {

    if (!isOwner || !workspace_id) return
    let cancelled = false

    let fetchOrgApprovals = async () => {
      setOrgApprovalsLoading(true)
      try {
        let orgForWs = organization?.find((o) => o?.workspace === workspace_id || o?.workspace?._id === workspace_id)
        let orgId = orgForWs?._id || selected_org
        if (!orgId) {
          let orgRes = await axios.get(`${import.meta.env.VITE_organization_endpoint}/get_all_organization/${workspace_id}`, { withCredentials: true })
          orgId = orgRes.data?.organizations?.[0]?._id
        }
        if (!orgId) {
          if (!cancelled) setOrgApprovals([])
          return
        }
        let res = await axios.get(`${import.meta.env.VITE_organization_endpoint}/owner_pending_invitations/${orgId}`, { withCredentials: true })
        if (!cancelled && res.data?.success) {
          setOrgApprovals(res.data.invitations || [])
        }
      } catch (error) {
        if (!cancelled) console.log(error)
      } finally {
        if (!cancelled) setOrgApprovalsLoading(false)
      }
    }

    fetchOrgApprovals()

    return () => {
      cancelled = true
    }
  }, [isOwner, workspace_id, organization, selected_org])

  let handleApproveOrgInvitation = async (row) => {

    if (!workspace_id || !row?._id) return

    try {
      setApprovingOrgInvId(row?._id)

      let res = await axios.patch(`${import.meta.env.VITE_organization_endpoint}/workspace_approve_invitation/${workspace_id}/${row?._id}`, {}, { withCredentials: true })
      if (res.data?.success) {
        setOrgApprovals((prev) => prev.filter((item) => item?._id !== row?._id))
        toast.success(res.data.message || "Invitation approved")
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to approve invitation")
    } finally {
      setApprovingOrgInvId(null)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2.5">
        <ShieldCheck size={20} className="text-blue-500" />
        <h1 className={`text-lg font-semibold ${theme === "dark" ? "text-white" : "text-slate-900"}`}>
          Organization Approvals
        </h1>
        {orgApprovals?.length > 0 && (
          <span className="rounded-full bg-yellow-500/15 px-2 py-0.5 text-xs font-semibold text-yellow-500">
            {orgApprovals?.length}
          </span>
        )}
      </div>

      {!isOwner ? (
        <div className={`py-14 text-center text-sm ${theme === "dark" ? "text-slate-400" : "text-slate-500"}`}>
          Only workspace owners can view organization approvals.
        </div>
      ) : orgApprovalsLoading ? (
        <div className="flex justify-center py-10" role="status" aria-label="Loading approvals">
          <div className={`h-8 w-8 animate-spin rounded-full border-4 border-t-transparent ${theme === "dark" ? "border-slate-500" : "border-blue-600"}`} />
        </div>
      ) : Array.isArray(orgApprovals) && orgApprovals.length > 0 ? (
        <div className="space-y-2.5">
          {orgApprovals.map((row) => (
            <div
              key={row?._id || row?.invitedEmail}
              className={`flex flex-col gap-3 rounded-lg border px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${
                theme === "dark" ? "border-white/10 bg-[#2A2A2D]/40 text-white" : "border-slate-200 bg-white text-slate-900" }`}
            >
              <div className="min-w-0">
                {row?.acceptedBy?.name && <p className="truncate text-sm font-medium">{row.acceptedBy.name}</p>}
                <p className={`truncate text-sm ${theme === "dark" ? "text-slate-400" : "text-slate-500"}`}>{row?.invitedEmail}</p>
                <p className={`mt-1 text-xs ${theme === "dark" ? "text-emerald-400" : "text-emerald-700"}`}>
                  Requested by {row?.organizations?.map((o) => o?.name).filter(Boolean).join(", ")}
                </p>
              </div>
              <button
                type="button"
                disabled={approvingOrgInvId === row?._id}
                onClick={() => handleApproveOrgInvitation(row)}
                className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-md bg-emerald-600 px-4 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {approvingOrgInvId === row?._id ? "Approving..." : "Approve"}
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className={`py-14 text-center text-sm ${theme === "dark" ? "text-slate-400" : "text-slate-500"}`}>
          No pending organization approvals
        </div>
      )}
    </div>
  )
}

export default Organization_approval
