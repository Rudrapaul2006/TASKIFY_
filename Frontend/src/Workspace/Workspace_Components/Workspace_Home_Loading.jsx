import React from 'react'
import { useSelector } from 'react-redux'

const Workspace_Home_Loading = ({ active_workspace_id, isOwner: isOwnerProp, isMember: isMemberProp }) => {
    let { workspace } = useSelector(state => state.workspace)
    let { theme } = useSelector(state => state.theme)
    let dark = theme === "dark"

    let current_workspace = workspace?.find(ws => (ws?.workspace?._id || ws?._id)?.toString() === active_workspace_id?.toString())
    let role = current_workspace?.role || current_workspace?.workspace?.role
    let isOwner = isOwnerProp !== undefined ? isOwnerProp : (role === "workspace_owner" || !role)
    let isMember = isMemberProp !== undefined ? isMemberProp : (role === "workspace_member")

    let bg = `animate-pulse ${dark ? "bg-[#2A2A2D]" : "bg-[#E5E7EB]"}`
    let Skeleton = ({ className = "" }) => <div className={`${bg} ${className}`} />

    return (
        <div className="flex flex-col w-full">
            {/* 1. Header Skeleton */}
            <div className={`flex flex-col gap-3 pb-4 border-b ${dark ? "border-[#3A3A3D]" : "border-[#E5E7EB]"}`}>
                <div className="flex items-center justify-between sm:justify-between md:justify-start lg:justify-start md:gap-10 lg:gap-10">
                    <div className="flex min-w-0 items-center gap-4 sm:gap-5">
                        <Skeleton className="h-14 w-14 shrink-0 rounded-lg" />
                        <div className="flex min-w-0 flex-col gap-2">
                            <Skeleton className="h-6 w-28 sm:w-30 md:w-38 lg:w-44 rounded-md" />
                            <div className="flex items-center gap-2">
                                <Skeleton className="h-4 w-4 rounded" />
                                <Skeleton className="h-3.5 w-16 rounded" />
                            </div>
                        </div>
                    </div>

                    {/* {isOwner && (
                        <Skeleton className="h-10 w-10 shrink-0 rounded-lg" />
                    )} */}
                </div>

                <div className="pt-0.5">
                    <Skeleton className="h-4 w-48 sm:w-64 md:w-80 lg:w-96 max-w-full rounded" />
                </div>
            </div>

            {/* 2. Middle Section: Cards + Settings + Recent Activity */}
            <div className="flex w-full flex-col gap-6 lg:gap-7 lg:flex-row">
                <div className="flex min-w-0 w-full flex-1 flex-col">
                    {/* 4 Cards Skeleton */}
                    <div className="mt-6 sm:mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 lg:gap-5">
                        {[1, 2, 3, 4].map((i) => (
                            <div
                                key={i}
                                className={`flex min-w-0 items-center rounded-xl border p-5 shadow-sm sm:p-5 lg:p-5 ${dark ? "border-[#3A3A3D] bg-[#1F1F21]" : "border-[#E5E7EB] bg-white"}`}
                            >
                                <div className="flex flex-col gap-2 w-full">
                                    <Skeleton className="h-4 w-28 rounded" />
                                    <Skeleton className="h-8 w-12 rounded" />
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Settings Card Skeleton */}
                    <div className={`w-full mt-8 sm:mt-8 rounded-lg border px-3 py-3 sm:px-4 ${dark ? "border-[#3A3A3D] bg-[#1d1d1f]" : "border-[#E5E7EB] bg-white"}`}>
                        <Skeleton className="h-6 w-48 rounded" />

                        <div className={`mt-3 divide-y ${dark ? "divide-[#343437]" : "divide-slate-200"}`}>
                            {isOwner && (
                                <div className="flex flex-col items-start gap-2 py-2.5 text-sm sm:flex-row sm:items-center sm:justify-between">
                                    <Skeleton className="h-4 w-36 rounded" />
                                    <div className="flex w-full items-center justify-between gap-3 sm:w-auto">
                                        {/* <Skeleton className="h-4 w-28 rounded" /> */}
                                        <Skeleton className="h-8 w-8 rounded-md" />
                                    </div>
                                </div>
                            )}

                            {isMember && (
                                <div className="flex flex-col items-start gap-2 py-2.5 text-sm sm:flex-row sm:items-center sm:justify-between">
                                    <Skeleton className="h-4 w-32 rounded" />
                                    <Skeleton className="h-4 w-24 rounded" />
                                </div>
                            )}

                            {isMember && (
                                <div className="flex flex-col items-start gap-2 py-2.5 text-sm sm:flex-row sm:items-center sm:justify-between">
                                    <Skeleton className="h-4 w-20 rounded" />
                                    <Skeleton className="h-4 w-28 rounded" />
                                </div>
                            )}

                            <div className="flex flex-col items-start gap-2 py-2.5 text-sm sm:flex-row sm:items-center sm:justify-between">
                                <Skeleton className="h-4 w-20 rounded" />
                                <div className="flex w-full items-center justify-between gap-3 sm:w-auto">
                                    <Skeleton className="h-4 w-16 rounded" />
                                    {isOwner && <Skeleton className="h-7 w-12 rounded-full" />}
                                </div>
                            </div>

                            <div className="flex flex-col items-start gap-2 py-2.5 text-sm sm:flex-row sm:items-center sm:justify-between">
                                <Skeleton className="h-4 w-24 rounded" />
                                <Skeleton className="h-4 w-28 rounded" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Recent Activity Skeleton Aside */}
                <aside className={`mt-2.5 w-full min-h-64 rounded-lg border p-4 lg:mt-8 lg:w-80 lg:shrink-0 xl:w-[32.5rem] ${dark ? "border-[#3A3A3D] bg-[#1d1d1f]" : "border-[#E5E7EB] bg-white"}`}>
                    <div className={`flex items-center justify-between border-b pb-2 ${dark ? "border-white/10" : "border-slate-200"}`}>
                        <Skeleton className="h-5 w-28 rounded" />
                        <Skeleton className="h-7 w-20 rounded-md" />
                    </div>

                    <div className="mt-2 space-y-2">
                        {[1, 2, 3, 4].map((i) => (
                            <div
                                key={i}
                                className={`flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 rounded-xl border px-3 py-2.5 ${dark ? "border-white/10 bg-[#1F1F21]" : "border-gray-200 bg-white"}`}
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
                                    <div className="flex min-w-0 flex-col gap-1.5">
                                        <Skeleton className="h-3.5 w-24 lg:w-65 rounded" />
                                        {/* <Skeleton className="h-3 w-36 sm:w-48 lg:w-40 rounded" /> */}
                                    </div>
                                </div>
                                <Skeleton className="h-3 w-12 shrink-0 rounded" />
                            </div>
                        ))}
                    </div>
                </aside>
            </div>

            {/* 3. Action & Danger Zone Skeleton */}
            {isOwner && (
                <div className="mt-8 sm:mt-10 h-auto flex flex-col gap-4 lg:flex-row lg:items-stretch">
                    <div className={`flex w-full shrink-0 flex-col items-stretch justify-center gap-2 rounded-lg border px-2 py-1.5 sm:flex-row sm:gap-2.5 sm:p-3 lg:w-[44%] ${dark ? "border-[#343437] bg-[#1d1d1f]" : "border-slate-200 bg-white"}`}>
                        {[1, 2, 3].map((i) => (
                            <div key={i} className={`flex h-[84px] w-full min-w-0 items-center gap-2.5 rounded-lg border px-2 sm:flex-1 sm:px-2.5 ${dark ? "border-[#343437]" : "border-slate-200"}`}>
                                <Skeleton className="h-4 w-4 shrink-0 rounded" />
                                <Skeleton className="h-3.5 min-w-0 flex-1 rounded" />
                                <Skeleton className="h-4 w-4 shrink-0 rounded" />
                            </div>
                        ))}
                    </div>

                    <div className={`mt-4.5 lg:mt-0 min-w-0 flex-1 lg:ml-auto lg:max-w-[60%] rounded-lg border p-3 ${dark ? "border-red-500/20 bg-[#1d1d1f]" : "border-red-100 bg-white"}`}>
                        <Skeleton className="h-5 w-28 rounded" />
                        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                                <Skeleton className="h-4 w-40 max-w-full rounded" />
                                <Skeleton className="h-3.5 w-64 max-w-full rounded" />
                            </div>
                            <Skeleton className="h-9 w-36 shrink-0 rounded-md" />
                        </div>
                    </div>
                </div>
            )}

            {isMember && (
                <div className="mt-8 sm:mt-10 flex flex-col gap-4 lg:flex-row lg:items-stretch">
                    <div className={`flex w-full shrink-0 flex-col items-stretch justify-center gap-2 rounded-lg border p-3 sm:flex-row lg:w-auto lg:px-4 lg:py-3 ${dark ? "border-[#343437] bg-[#1d1d1f]" : "border-slate-200 bg-white"}`}>
                        <Skeleton className="h-9 w-full sm:w-36 rounded-md" />
                    </div>

                    <div className={`mt-4.5 lg:mt-0 min-w-0 flex-1 rounded-lg border p-4 ${dark ? "border-red-500/20 bg-[#1d1d1f]" : "border-red-100 bg-white"}`}>
                        <Skeleton className="h-5 w-36 rounded" />
                        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <Skeleton className="h-4 w-64 max-w-full rounded" />
                            <Skeleton className="h-9 w-36 shrink-0 rounded-md" />
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export default Workspace_Home_Loading
