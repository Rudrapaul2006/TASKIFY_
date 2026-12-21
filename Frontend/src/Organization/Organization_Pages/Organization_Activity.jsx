import React, { useState } from 'react'
import get_all_org_activity from '../Organization_Hooks/get_all_org_activity'
import { useSelector } from 'react-redux'
import { Calendar, Check } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/Components/ui/popover'

export let formatRelativeTime = (date) => {
  if (!date) return 'Unknown time'

  let timestamp = new Date(date).getTime()
  if (Number.isNaN(timestamp)) return 'Unknown time'

  let seconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000))
  if (seconds < 60) return 'just now'

  let minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`

  let hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`

  let days = Math.floor(hours / 24)
  if (days < 30) return `${days}d ago`

  let months = Math.floor(days / 30)
  if (months < 12) return `${months}mo ago`

  return `${Math.floor(months / 12)}y ago`
}

let activity_days = (date) => {
  if (!date) return ''

  let seconds = Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 1000))
  let minutes = Math.floor(seconds / 60)
  let hours = Math.floor(minutes / 60)
  let days = Math.floor(hours / 24)

  if (days === 0) return "today"
  if (days === 1) return "yesterday"
  if (days >= 2 && days <= 7) return `${days} days ago`
  if (days >= 8 && days <= 30) return `${days} days ago`

  let months = Math.floor(days / 30)
  if (months === 1) return "1 month ago"
  if (months < 12) return `${months} months ago`

  return `${Math.floor(months / 12)} years ago`
}


const Organization_Activity = () => {

  let { theme } = useSelector(state => state.theme)

  let RANGES = ["All Time", "Today", "Yesterday", "Last 7 Days", "Last 30 Days", "Last Month"]
  let [range, setRange] = useState("All Time")
  let [isPopoverOpen, setIsPopoverOpen] = useState(false)


  // get all organization activity :
  get_all_org_activity(range)


  let { organization_activity, organization_activity_loading } = useSelector(state => state.organization)


  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className={`shrink-0 z-10 pb-2.5 mb-2.5 sm:mb-3 ${theme === "dark" ? "bg-[#1a1a1b]" : "bg-gray-50"}`}>
        <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>

          <PopoverTrigger className="w-full justify-start">
            <div className="flex justify-end">
              <div className="flex flex-col w-full justify-start sm:w-55">
                <label className={`block mb-1 text-left text-xs ${theme === "light" ? "text-gray-600" : "text-gray-300"}`}>
                  Date Range
                </label>
                <button
                  type="button"
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-sm transition-colors focus:outline-none focus:border-blue-500
                ${theme === "light" ? "bg-white border-gray-300 text-gray-900 hover:border-gray-400" : "bg-[#1c1c1e] border-white/10 text-white hover:border-white/20"}`}
                >
                  <span>{range}</span>
                  <Calendar size={16} className={theme === "light" ? "text-gray-500" : "text-gray-400"} />
                </button>
              </div>
            </div>
          </PopoverTrigger>

          <PopoverContent
            align="end"
            className={`mt-0.5 w-49 sm:w-55 lg:w-54 p-1.5 rounded-xl border shadow-lg ${theme === "light" ? "bg-white border-gray-200 text-gray-900" : "bg-[#1c1c1e] border-white/10 text-white"}`}
          >
            <div role="listbox">
              {RANGES?.map((item) => (
                <div
                  key={item}
                  aria-selected={range === item}
                  onClick={() => {
                    setRange(item)
                    setIsPopoverOpen(false)
                  }}
                  className={`flex items-center justify-between px-3 py-2 rounded-lg text-sm cursor-pointer transition-colors
                    ${range === item ? theme === "light" ? "bg-gray-100" : "bg-white/10" : theme === "light" ? "hover:bg-gray-100" : "hover:bg-white/5"}`}
                >
                  <span>{item}</span>
                  {range === item && <Check size={16} className="text-blue-500" />}
                </div>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        <hr className={`mt-2.5 border-t ${theme === "light" ? "border-gray-200" : "border-white/10"}`} />
      </div>


      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-2">
        {organization_activity_loading ? (
          <div className="space-y-2">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => (
              <div
                key={i}
                className={`flex items-center gap-3 px-3 py-1.5 h-20 sm:h-14 lg:h-13 rounded-lg border animate-pulse ${theme === 'dark' ? 'border-white/10' : 'border-gray-200'}`}
              >
                <div className={`w-9 h-9 shrink-0 rounded-full ${theme === 'dark' ? 'bg-white/10' : 'bg-gray-200'}`} />
                <div className={`h-4 w-200 rounded ${theme === 'dark' ? 'bg-white/10' : 'bg-gray-200'}`} />
                <div className={`h-3 w-14 shrink-0 rounded ml-auto ${theme === 'dark' ? 'bg-white/10' : 'bg-gray-200'}`} />
              </div>
            ))}
          </div>
        ) : Array.isArray(organization_activity) && organization_activity.length > 0 ? (
          <div className="space-y-2">
            {organization_activity.map((i, index) => {
              let currentDay = activity_days(i?.createdAt || i?.created_at)
              let previousDay = index > 0
                ? activity_days(organization_activity[index - 1]?.createdAt || organization_activity[index - 1]?.created_at)
                : null

              return (
                <React.Fragment key={i?._id || index}>
                  {currentDay && currentDay !== previousDay && (
                    <div className={`pt-1 pb-2.5 text-xs font-semibold uppercase ${theme === 'dark' ? 'text-white/50' : 'text-gray-500'}`}>
                      {currentDay}
                    </div>
                  )}

                  <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3 py-2 rounded-lg border ${theme === 'dark' ? 'border-white/10' : 'border-gray-200'}`}>
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative w-9 h-9 shrink-0 rounded-full overflow-hidden flex items-center justify-center text-sm font-semibold bg-emerald-600 text-white">
                        <span>{(i?.actor?.name || i?.actor?.email || '?').trim().charAt(0).toUpperCase()}</span>
                        {i?.actor?.avatar && (
                          <img
                            src={i.actor.avatar}
                            alt=""
                            className="absolute inset-0 w-full h-full object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none'
                            }}
                          />
                        )}
                      </div>

                      <p className="min-w-0 text-sm [overflow-wrap:anywhere]">
                        <span className="font-semibold"> {i?.actor?.name || 'null'} </span>
                        {i?.meta?.message && (
                          <span className={`ml-1 ${theme === 'dark' ? 'text-white/70' : 'text-gray-700'}`}> {i.meta.message} </span>
                        )}
                      </p>
                    </div>

                    <span className={`text-xs shrink-0 ${theme === 'dark' ? 'text-white/60' : 'text-gray-500'}`}>
                      {formatRelativeTime(i?.createdAt || i?.created_at)}
                    </span>
                  </div>
                </React.Fragment>
              )
            })}
          </div>
        ) : (
          <div className={`flex h-full items-center justify-center text-sm ${theme === 'dark' ? 'text-white/60' : 'text-gray-500'}`}>
            No activity
          </div>
        )}
      </div>
    </div>
  )
}

export default Organization_Activity
