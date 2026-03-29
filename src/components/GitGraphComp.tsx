"use client"

import React, { useEffect, useMemo, useState } from "react"
import { Gitgraph, templateExtend, TemplateName } from "@gitgraph/react"

const THEME = {
    main: "#3b82f6",
    merged: "#10b981",
    open: "#f59e0b",
    pending: "#a855f7",
    closed: "#ef4444",
    draft: "#64748b",
    text: "#9ca3af",
}

export type PullRequestItem = {
    id: number
    branch_name: string
    description: string
    status: "merged" | "open" | "pending" | "closed" | "draft" | string
    date: string
    activity?: number
    author?: string
    title?: string
    hash?: string
    type?: string
}

interface GitGraphProps {
    prs?: PullRequestItem[]
    onSelectPR?: (id: number) => void
}

type StatusKey = "merged" | "open" | "pending" | "closed" | "draft" | "unknown"

function getStatusKey(status: string): StatusKey {
    switch (status) {
        case "merged":
        case "open":
        case "pending":
        case "closed":
        case "draft":
            return status
        default:
            return "unknown"
    }
}

function getStatusConfig(status: string) {
    switch (getStatusKey(status)) {
        case "merged":
            return {
                color: THEME.merged,
                label: "Merged",
            }
        case "open":
            return {
                color: THEME.open,
                label: "Open",
            }
        case "pending":
            return {
                color: THEME.pending,
                label: "Pending",
            }
        case "closed":
            return {
                color: THEME.closed,
                label: "Closed",
            }
        case "draft":
            return {
                color: THEME.draft,
                label: "Draft",
            }
        default:
            return {
                color: THEME.draft,
                label: "Unknown",
            }
    }
}

function getShortBranch(branchName: string) {
    const max = 10
    return branchName.length > max ? `${branchName.slice(0, max)}…` : branchName
}

function getShortTitle(title?: string, description?: string) {
    const value = title ?? description ?? "Untitled PR"
    const max = 14
    return value.length > max ? `${value.slice(0, max)}…` : value
}

function getPrLabel(pr: PullRequestItem) {
    return `#${pr.id}`
}

function getLifecycleSteps(status: string) {
    switch (getStatusKey(status)) {
        case "draft":
            return ["Draft"]
        case "pending":
            return ["Review"]
        case "open":
            return ["Open"]
        case "closed":
            return ["Closed"]
        case "merged":
            return ["Approved"]
        default:
            return []
    }
}

function getStepColor(step: string) {
    switch (step) {
        case "Draft":
            return THEME.draft
        case "Review":
            return THEME.pending
        case "Open":
            return THEME.open
        case "Closed":
            return THEME.closed
        case "Approved":
            return THEME.merged
        default:
            return THEME.text
    }
}

function StatPill({ label, value, color }: { label: string; value: number; color: string }) {
    return (
        <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200">
            <span
                className="mr-2 inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: color }}
            />
            {label} <span className="ml-1 text-white">{value}</span>
        </div>
    )
}

export default function GitGraphComp({ prs = [], onSelectPR }: GitGraphProps) {
    const [activePrId, setActivePrId] = useState<number | null>(null)
    const [isReady, setIsReady] = useState(false)

    const sortedPrs = useMemo(() => {
        return [...prs].sort(
            (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
        )
    }, [prs])

    const stats = useMemo(() => {
        return {
            total: sortedPrs.length,
            merged: sortedPrs.filter((pr) => pr.status === "merged").length,
            open: sortedPrs.filter((pr) => pr.status === "open").length,
            pending: sortedPrs.filter((pr) => pr.status === "pending").length,
            closed: sortedPrs.filter((pr) => pr.status === "closed").length,
            draft: sortedPrs.filter((pr) => pr.status === "draft").length,
        }
    }, [sortedPrs])

    useEffect(() => {
        const id = requestAnimationFrame(() => {
            setIsReady(true)
        })
        return () => cancelAnimationFrame(id)
    }, [])

    useEffect(() => {
        return () => {
            document.body.style.cursor = "default"
        }
    }, [])

    const customTemplate = useMemo(
        () =>
            templateExtend(TemplateName.Metro, {
                colors: [
                    THEME.main,
                    THEME.merged,
                    THEME.open,
                    THEME.pending,
                    THEME.closed,
                    THEME.draft,
                ],
                branch: {
                    lineWidth: 3,
                    spacing: 30,
                    label: {
                        font: "600 8.5pt ui-sans-serif",
                        borderRadius: 6,
                    },
                },
                commit: {
                    spacing: 26,
                    dot: { size: 7 },
                    message: {
                        font: "600 10pt ui-sans-serif",
                        color: "#e2e8f0",
                        displayHash: false,
                        displayAuthor: false,
                    },
                },
            }),
        [],
    )

    const graphSignature = useMemo(() => {
        return sortedPrs.map((pr) => `${pr.id}-${pr.status}-${pr.date}`).join("|")
    }, [sortedPrs])

    function handleSelect(id: number) {
        setActivePrId(id)
        onSelectPR?.(id)
    }

    return (
        <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#0b1220]/90 shadow-[0_20px_80px_rgba(0,0,0,0.35)] backdrop-blur-xl">
            <div className="border-b border-white/10 bg-white/5 px-4 py-4 md:px-5">
                <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <h3 className="text-lg font-semibold text-white">Git PR Lifecycle Flow</h3>
                            <p className="text-sm text-slate-400">
                                Vue Git limitée au bloc courant pour garder une lecture claire.
                            </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            <StatPill label="Total" value={stats.total} color={THEME.main} />
                            <StatPill label="Merged" value={stats.merged} color={THEME.merged} />
                            <StatPill label="Open" value={stats.open} color={THEME.open} />
                            <StatPill label="Pending" value={stats.pending} color={THEME.pending} />
                            <StatPill label="Closed" value={stats.closed} color={THEME.closed} />
                            <StatPill label="Draft" value={stats.draft} color={THEME.draft} />
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-[10px] font-mono uppercase tracking-widest text-slate-300">
                        <span className="text-slate-500">Lifecycle</span>
                        <span className="flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-blue-500" />
                            Main
                        </span>
                        <span className="flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-slate-500" />
                            Draft
                        </span>
                        <span className="flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-purple-500" />
                            Review
                        </span>
                        <span className="flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-amber-500" />
                            Open
                        </span>
                        <span className="flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-rose-500" />
                            Closed
                        </span>
                        <span className="flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-emerald-500" />
                            Merged
                        </span>
                    </div>
                </div>
            </div>

            <div className="p-3 md:p-4">
                <div className="min-w-0 rounded-2xl border border-white/5 bg-[#0d1117] p-4 min-h-90">
                    <div className="mb-3 text-xs text-slate-400">
                        Clique sur une PR du bloc affiché pour mettre à jour le panneau de détail.
                    </div>

                    <div className="w-full overflow-hidden rounded-xl border border-white/5 bg-black/10 px-2 py-3">
                        <div className="w-full overflow-hidden">
                            {isReady ? (
                                <Gitgraph key={graphSignature} options={{ template: customTemplate }}>
                                    {(gitgraph) => {
                                        const main = gitgraph.branch({
                                            name: "main",
                                            style: {
                                                color: THEME.main,
                                                label: { bgColor: THEME.main, color: "white" },
                                            },
                                        })

                                        main.commit({
                                            subject: "Baseline",
                                            body: "",
                                            style: { dot: { color: THEME.main } },
                                        })

                                        sortedPrs.forEach((pr) => {
                                            const status = getStatusConfig(pr.status)
                                            const shortBranch = getShortBranch(pr.branch_name)
                                            const shortTitle = getShortTitle(pr.title, pr.description)
                                            const steps = getLifecycleSteps(pr.status)

                                            const branch = gitgraph.branch({
                                                name: shortBranch,
                                                from: main,
                                                style: {
                                                    color: status.color,
                                                    label: {
                                                        bgColor: status.color,
                                                        color: "white",
                                                    },
                                                },
                                            })

                                            branch.commit({
                                                subject: `${getPrLabel(pr)} ${shortTitle}`,
                                                body: "",
                                                style: {
                                                    dot: { color: status.color },
                                                    message: { color: THEME.text },
                                                },
                                                onClick: () => handleSelect(pr.id),
                                                onMouseOver: () => {
                                                    setActivePrId(pr.id)
                                                    document.body.style.cursor = "pointer"
                                                },
                                                onMouseOut: () => {
                                                    document.body.style.cursor = "default"
                                                },
                                            })

                                            steps.forEach((step) => {
                                                branch.commit({
                                                    subject: step,
                                                    body: "",
                                                    style: {
                                                        dot: { color: getStepColor(step) },
                                                        message: { color: THEME.text },
                                                    },
                                                    onClick: () => handleSelect(pr.id),
                                                    onMouseOver: () => {
                                                        setActivePrId(pr.id)
                                                        document.body.style.cursor = "pointer"
                                                    },
                                                    onMouseOut: () => {
                                                        document.body.style.cursor = "default"
                                                    },
                                                })
                                            })

                                            if (pr.status === "merged") {
                                                main.merge({
                                                    branch,
                                                    fastForward: false,
                                                    commitOptions: {
                                                        subject: `${getPrLabel(pr)} Merge`,
                                                        body: "",
                                                        style: {
                                                            dot: { color: THEME.merged },
                                                            message: { color: THEME.text },
                                                        },
                                                    },
                                                })
                                            }
                                        })
                                    }}
                                </Gitgraph>
                            ) : (
                                <div className="flex h-80 items-center justify-center text-sm text-slate-500">
                                    Loading graph…
                                </div>
                            )}
                        </div>
                    </div>

                    {activePrId ? (
                        <div className="mt-3 text-xs text-slate-400">
                            PR sélectionnée dans le graphe :{" "}
                            <span className="font-medium text-cyan-300">#{activePrId}</span>
                        </div>
                    ) : null}
                </div>
            </div>
        </div>
    )
}