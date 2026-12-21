import React from 'react'
import { useSelector } from 'react-redux'

const Organization_Home_Loading = () => {
    let { theme } = useSelector(state => state.theme)
    let dark = theme === "dark"

    return (
        <>
            {/* organization details: */}
            <main className={`relative z-10 flex w-full min-w-0 items-center gap-3 border-b pb-4 ${dark ? "border-b-white/10" : "border-b-gray-200"}`}>
                <div className="flex min-w-0 flex-1 flex-col gap-2 animate-pulse">
                    <div className="flex min-w-0 items-center gap-5">
                        <div className="flex min-w-0 items-center gap-4 sm:gap-5">
                            <div className={`h-13 w-13 shrink-0 rounded-lg ${dark ? "bg-white/10" : "bg-gray-200"}`} />
                            <div className={`h-6 w-40 max-w-[40vw] rounded-md ${dark ? "bg-white/10" : "bg-gray-200"}`} />
                        </div>
                        <div className={`h-10 w-10 shrink-0 rounded-lg ${dark ? "bg-white/10" : "bg-gray-200"}`} />
                    </div>
                    <div className={`h-5 w-full max-w-80 rounded-md ${dark ? "bg-white/10" : "bg-gray-200"}`} />
                </div>
            </main>

            {/* dashboard skeleton: summary cards, organization details, recent activity */}
            <div className="mt-6 lg:mt-8 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(260px,1.1fr)]">
                <div className="flex min-w-0 flex-col">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 lg:gap-5 animate-pulse">
                        {[1, 2, 3, 4].map((card) => (
                            <div key={card} className={`flex min-w-0 items-center rounded-xl border p-5 shadow-sm sm:p-5 lg:p-5 ${dark ? "border-[#3A3A3D] bg-[#1F1F21]" : "border-[#E5E7EB] bg-white"}`}>
                                <div className="w-full">
                                    <div className={`h-4 w-2/3 rounded ${dark ? "bg-white/10" : "bg-gray-200"}`} />
                                    <div className={`mt-2 h-8 w-12 rounded ${dark ? "bg-white/10" : "bg-gray-200"}`} />
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className={`mt-6 h-auto rounded-xl border px-5 py-4 shadow-sm ${dark ? "border-[#3A3A3D] bg-[#1F1F21]" : "border-[#E5E7EB] bg-white"}`}>
                        <div className={`h-6 w-44 max-w-full rounded animate-pulse ${dark ? "bg-white/10" : "bg-gray-200"}`} />
                        <div className="mt-4 flex flex-col">
                            {[1, 2, 3, 4].map((row) => (
                                <React.Fragment key={row}>
                                    <div className="flex items-center justify-between gap-4 py-3 animate-pulse">
                                        <div className={`h-4 w-32 max-w-[40%] rounded ${dark ? "bg-white/10" : "bg-gray-200"}`} />
                                        <div className={`h-4 w-40 max-w-[50%] rounded ${dark ? "bg-white/10" : "bg-gray-200"}`} />
                                    </div>
                                    {row < 4 && <hr className={dark ? "border-white/10" : "border-gray-200"} />}
                                </React.Fragment>
                            ))}
                        </div>
                    </div>
                </div>

                <div className={`px-4 py-2 w-full rounded-md border ${dark ? "border-white/10 bg-[#1F1F21]" : "border-gray-200 bg-white"}`}>
                    <div className="flex items-center justify-between gap-3 animate-pulse">
                        <div className={`h-5 w-32 rounded ${dark ? "bg-white/10" : "bg-gray-200"}`} />
                        <div className={`h-7 w-20 rounded-md ${dark ? "bg-white/10" : "bg-gray-200"}`} />
                    </div>
                    <hr className={`mt-2 ${dark ? "border-white/10" : "border-gray-200"}`} />
                    <div className="mt-1 space-y-3 py-4 animate-pulse">
                        {[1, 2, 3, 4].map((activity) => (
                            <div key={activity} className={`flex items-start gap-3 rounded-md border px-2 py-1 ${dark ? "border-white/10" : "border-gray-200"}`}>
                                <div className={`h-8 w-8 shrink-0 rounded-full ${dark ? "bg-white/10" : "bg-gray-200"}`} />
                                <div className="min-w-0 flex-1 space-y-2 pt-1">
                                    <div className={`h-4 w-4/5 rounded ${dark ? "bg-white/10" : "bg-gray-200"}`} />
                                    <div className={`h-3 w-1/2 rounded ${dark ? "bg-white/10" : "bg-gray-200"}`} />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* buttons and danger zone skeleton */}
            <div className="mt-6 lg:mt-8 flex flex-col lg:flex-row gap-6 animate-pulse">
                <div className={`w-full flex justify-between gap-3 items-center lg:w-[75%] border rounded-lg px-12 lg:px-4 py-2 lg:py-2 ${dark ? "border-white/10" : "border-gray-200"}`}>
                    {[1, 2, 3].map((btn) => (
                        <div key={btn} className={`flex items-center justify-between border rounded-md w-full px-4 py-2 lg:py-7 ${dark ? "border-white/10" : "border-gray-200"}`}>
                            <div className="flex gap-2 items-center min-w-0">
                                <div className={`h-4 w-4 shrink-0 rounded ${dark ? "bg-white/10" : "bg-gray-200"}`} />
                                <div className={`h-4 w-16 max-w-full rounded ${dark ? "bg-white/10" : "bg-gray-200"}`} />
                            </div>
                            <div className={`h-4 w-4 shrink-0 rounded ${dark ? "bg-white/10" : "bg-gray-200"}`} />
                        </div>
                    ))}
                </div>

                <section className={`w-full rounded-lg border p-4 sm:p-5 ${dark ? "border-red-500/40" : "border-red-200"}`}>
                    <div className={`h-5 w-28 rounded ${dark ? "bg-white/10" : "bg-gray-200"}`} />

                    <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0 flex-1">
                            <div className={`h-4 w-40 max-w-full rounded ${dark ? "bg-white/10" : "bg-gray-200"}`} />
                            <div className={`mt-2 h-4 w-72 max-w-full rounded ${dark ? "bg-white/10" : "bg-gray-200"}`} />
                        </div>

                        <div className={`h-9 w-36 shrink-0 rounded-md ${dark ? "bg-white/10" : "bg-gray-200"}`} />
                    </div>
                </section>
            </div>
        </>
    )
}

export default Organization_Home_Loading
