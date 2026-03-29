"use client"

import { useMemo, useState } from "react"

type PRStatus = "merged" | "open" | "pending" | "closed" | "draft"

export type HeatmapPRItem = {
    id: number
    date: string
    status: PRStatus
    activity: number
}

type HeatmapCell = {
    date: string
    total: number
    merged: number
    open: number
    pending: number
    closed: number
    draft: number
    activity: number
}

interface PRHeatmapProps {
    prs: HeatmapPRItem[]
}

function getIntensityClass(value: number, max: number) {
    if (max <= 0) return "bg-white/5 border-white/10"
    const ratio = value / max

    if (ratio === 0) return "bg-white/5 border-white/10"
    if (ratio <= 0.25) return "bg-cyan-500/15 border-cyan-500/20"
    if (ratio <= 0.5) return "bg-cyan-500/30 border-cyan-500/30"
    if (ratio <= 0.75) return "bg-cyan-400/45 border-cyan-400/40"
    return "bg-cyan-300/70 border-cyan-300/50"
}

export default function PRHeatmap({ prs }: PRHeatmapProps) {
    const [metric, setMetric] = useState<"total" | "activity">("total")

    const heatmapData = useMemo(() => {
        const map = new Map<string, HeatmapCell>()

        prs.forEach((pr) => {
            const current = map.get(pr.date) ?? {
                date: pr.date,
                total: 0,
                merged: 0,
                open: 0,
                pending: 0,
                closed: 0,
                draft: 0,
                activity: 0,
            }

            current.total += 1
            current.activity += pr.activity

            if (pr.status === "merged") current.merged += 1
            if (pr.status === "open") current.open += 1
            if (pr.status === "pending") current.pending += 1
            if (pr.status === "closed") current.closed += 1
            if (pr.status === "draft") current.draft += 1

            map.set(pr.date, current)
        })

        return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date))
    }, [prs])

    const maxValue = useMemo(() => {
        return heatmapData.reduce((acc, item) => {
            const value = metric === "total" ? item.total : item.activity
            return Math.max(acc, value)
        }, 0)
    }, [heatmapData, metric])

    return (
        <div className="rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur-xl">
            <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h2 className="text-xl font-semibold text-white">PR Heatmap</h2>
                    <p className="text-sm text-slate-400">
                        Vue globale de toutes les PR par date.
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => setMetric("total")}
                        className={`rounded-lg border px-3 py-1.5 text-xs transition ${
                            metric === "total"
                                ? "border-cyan-500/30 bg-cyan-500/15 text-cyan-300"
                                : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                        }`}
                    >
                        Nombre de PR
                    </button>
                    <button
                        type="button"
                        onClick={() => setMetric("activity")}
                        className={`rounded-lg border px-3 py-1.5 text-xs transition ${
                            metric === "activity"
                                ? "border-cyan-500/30 bg-cyan-500/15 text-cyan-300"
                                : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                        }`}
                    >
                        Activité
                    </button>
                </div>
            </div>

            <div className="mb-4 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                <span>Légende</span>
                <span className="inline-flex items-center gap-2">
                    <span className="h-3 w-3 rounded border border-white/10 bg-white/5" />
                    faible
                </span>
                <span className="inline-flex items-center gap-2">
                    <span className="h-3 w-3 rounded border border-cyan-500/20 bg-cyan-500/15" />
                    légère
                </span>
                <span className="inline-flex items-center gap-2">
                    <span className="h-3 w-3 rounded border border-cyan-500/30 bg-cyan-500/30" />
                    moyenne
                </span>
                <span className="inline-flex items-center gap-2">
                    <span className="h-3 w-3 rounded border border-cyan-400/40 bg-cyan-400/45" />
                    forte
                </span>
                <span className="inline-flex items-center gap-2">
                    <span className="h-3 w-3 rounded border border-cyan-300/50 bg-cyan-300/70" />
                    très forte
                </span>
            </div>

            <div className="overflow-x-auto">
                <div className="grid min-w-180 grid-cols-7 gap-2 sm:grid-cols-8 md:grid-cols-10 xl:grid-cols-14">
                    {heatmapData.map((item) => {
                        const value = metric === "total" ? item.total : item.activity
                        return (
                            <div
                                key={item.date}
                                title={`${item.date}
                                PRs: ${item.total}
                                Activity: ${item.activity}
                                Merged: ${item.merged}
                                Open: ${item.open}
                                Pending: ${item.pending}
                                Closed: ${item.closed}
                                Draft: ${item.draft}`}
                                className={`rounded-xl border p-3 transition hover:scale-[1.02] ${getIntensityClass(
                                    value,
                                    maxValue,
                                )}`}
                            >
                                <p className="text-[11px] uppercase tracking-[0.14em] text-slate-300">
                                    {item.date}
                                </p>
                                <p className="mt-2 text-2xl font-semibold text-white">
                                    {metric === "total" ? item.total : item.activity}
                                </p>
                                <div className="mt-2 grid grid-cols-2 gap-1 text-[11px] text-slate-200">
                                    <span>M {item.merged}</span>
                                    <span>O {item.open}</span>
                                    <span>P {item.pending}</span>
                                    <span>C {item.closed}</span>
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>
        </div>
    )
}