"use client"

import {useEffect, useMemo, useState} from "react"
import { motion, AnimatePresence } from "framer-motion"
import { AreaChart, AreaChartEventProps } from "@/components/AreaChart"
import GitGraphComp from "@/components/GitGraphComp"
import PRHeatmap from "@/components/PRHeatmap"
import type { AvailableChartColorsKeys } from "@/lib/chartUtils"
import {PRItem, PRStatus, RawPullRequest} from "@/lib/infos-pr";
import {getDataset} from "../../api/data";


function inferAuthor(pr: RawPullRequest): string {
    if (
        [pr.meta.title, pr.meta.body, ...pr.comments.map((c) => c.body)]
            .join(" ")
            .toLowerCase()
            .includes("dependabot")
    ) {
        return "Dependabot"
    }

    return pr.meta.author.login
}

function inferStatus(pr: RawPullRequest): PRStatus {
    if (pr.meta.state === "MERGED") return "merged"
    if (pr.meta.state === "CLOSED") return "closed"

    const title = pr.meta.title.toLowerCase()
    const body = pr.meta.body.toLowerCase()
    const commentsText = pr.comments.map((comment) => comment.body.toLowerCase()).join(" ")

    if (title.includes("draft") || body.includes("draft") || commentsText.includes("draft")) {
        return "draft"
    }

    if (
        commentsText.includes("review") ||
        commentsText.includes("lgtm") ||
        commentsText.includes("changes requested")
    ) {
        return "pending"
    }

    return "open"
}

function extractType(title: string): PRItem["type"] {
    const lower = title.toLowerCase()

    if (lower.includes("fix") || lower.includes("correction")) return "fix"
    if (lower.includes("refactor")) return "refactor"
    if (lower.includes("doc")) return "docs"
    if (lower.includes("test")) return "test"
    if (
        lower.includes("build") ||
        lower.includes("dependency") ||
        lower.includes("swagger") ||
        lower.includes("workflow")
    ) {
        return "chore"
    }

    return "feat"
}

function buildBranchName(pr: RawPullRequest): string {
    const repoPart = pr.repo.replace(/^ReViSE-/, "").toLowerCase()
    const slug = pr.meta.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 22)

    return `${repoPart}/${slug || `pr-${pr.id}`}`
}

function buildCoverageHint(pr: RawPullRequest): string {
    const allComments = pr.comments.map((comment) => comment.body).join(" ")
    const match = allComments.match(/(\d+(?:\.\d+)?)%\s+Coverage on New Code/i)
    return match ? `${match[1]}% coverage` : "No coverage info"
}

function computeActivity(pr: RawPullRequest): number {
    const commentsWeight = pr.comments.length * 2
    const complexityDelta = Math.abs(pr.head.complexity - pr.base.complexity)
    const nclocDelta = Math.abs(pr.head.ncloc - pr.base.ncloc)
    const smellsDelta = Math.abs(pr.head.codeSmells - pr.base.codeSmells)

    return commentsWeight + complexityDelta + smellsDelta + Math.round(nclocDelta / 20)
}

function toDisplayDate(pr: RawPullRequest): string {
    return (pr.meta.closedAt ?? pr.meta.createdAt).slice(0, 10)
}

function getAuthorBadge(author: string, isBot: boolean) {
    return `${isBot ? "🤖" : "👦"} ${author}`
}


function truncateText(text: string, maxLength = 120) {
    if (!text) return ""
    if (text.length <= maxLength) return text
    return text.slice(0, maxLength) + "..."
}

const FILTERS: Array<"all" | PRStatus> = ["all", "merged", "open", "pending", "closed", "draft"]

const ACTIVITY_COLOR: AvailableChartColorsKeys = "lime"
const STATUS_COLORS: AvailableChartColorsKeys[] = ["emerald", "amber", "gray", "pink", "lime"]

function getStatusTone(status: string) {
    switch (status) {
        case "merged":
            return "text-emerald-300 bg-emerald-500/15 border-emerald-500/30"
        case "open":
            return "text-amber-300 bg-amber-500/15 border-amber-500/30"
        case "pending":
            return "text-slate-200 bg-gray-500/15 border-gray-500/30"
        case "closed":
            return "text-pink-300 bg-pink-500/15 border-pink-500/30"
        case "draft":
            return "text-violet-300 bg-violet-500/15 border-violet-500/30"
        default:
            return "text-slate-300 bg-slate-500/15 border-slate-500/30"
    }
}

export default function Home() {
    const [selectedPR, setSelectedPR] = useState<number | null>(null)
    const [selectedPoint, setSelectedPoint] = useState<AreaChartEventProps>(null)
    const [activeFilter, setActiveFilter] = useState<"all" | PRStatus>("all")
    const [activeChunkIndex, setActiveChunkIndex] = useState(0)
    const [expanded, setExpanded] = useState(false)

    const [rawDataset, setRawDataset] = useState<RawPullRequest[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        async function loadPRs() {
            try {
                setLoading(true)
                setError(null)

                const organisation = "pallets"
                const repo = "flask"

                const data: RawPullRequest[] = await getDataset(organisation, repo)

                setRawDataset(data)

            } catch (err) {
                setError(err instanceof Error ? err.message : "Erreur inconnue")
            } finally {
                setLoading(false)
            }
        }

        loadPRs().catch(console.error)
    }, [])

    const prDataset: PRItem[] = useMemo(() => {
        return rawDataset
            .map((pr) => ({
                id: pr.meta.number,
                sourceId: pr.id,
                organisation: pr.org,
                repo: pr.repo,
                branch: buildBranchName(pr),
                branch_name: buildBranchName(pr),
                hash: pr.meta.id,
                subject: pr.meta.title,
                title: pr.meta.title,
                author: inferAuthor(pr),
                isBot: pr.meta.author.isBot,
                type: extractType(pr.meta.title),
                status: inferStatus(pr),
                date: toDisplayDate(pr),
                activity: computeActivity(pr),
                description: pr.meta.body || pr.meta.title,
                createdAt: pr.meta.createdAt,
                closedAt: pr.meta.closedAt,
                commentsCount: pr.comments.length,
                coverageHint: buildCoverageHint(pr),
                complexityDelta: pr.head.complexity - pr.base.complexity,
                nclocDelta: pr.head.ncloc - pr.base.ncloc,
            }))
            .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    }, [rawDataset])

    const filteredDataset = useMemo(() => {
        if (activeFilter === "all") return prDataset
        return prDataset.filter((pr) => pr.status === activeFilter)
    }, [activeFilter, prDataset])

    const selectedPRData = useMemo(
        () =>
            filteredDataset.find((pr) => pr.id === selectedPR) ??
            prDataset.find((pr) => pr.id === selectedPR) ??
            null,
        [filteredDataset, selectedPR, prDataset],
    )
    const activityByDate = useMemo(() => {
        const grouped = filteredDataset.reduce<
            Record<
                string,
                {
                    date: string
                    totalActivity: number
                    prs: PRItem[]
                    topPR: PRItem | null
                }
            >
        >((acc, pr) => {
            if (!acc[pr.date]) {
                acc[pr.date] = {
                    date: pr.date,
                    totalActivity: 0,
                    prs: [],
                    topPR: null,
                }
            }

            acc[pr.date].totalActivity += pr.activity
            acc[pr.date].prs.push(pr)

            if (!acc[pr.date].topPR || pr.activity > acc[pr.date].topPR!.activity) {
                acc[pr.date].topPR = pr
            }

            return acc
        }, {})

        return Object.values(grouped).sort(
            (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
        )
    }, [filteredDataset])

    const summary = useMemo(() => {
        const merged = filteredDataset.filter((pr) => pr.status === "merged").length
        const open = filteredDataset.filter((pr) => pr.status === "open").length
        const pending = filteredDataset.filter((pr) => pr.status === "pending").length
        const closed = filteredDataset.filter((pr) => pr.status === "closed").length
        const draft = filteredDataset.filter((pr) => pr.status === "draft").length

        const totalActivity = activityByDate.reduce((acc, item) => acc + item.totalActivity, 0)

        const peakDay =
            [...activityByDate].sort((a, b) => b.totalActivity - a.totalActivity)[0] ?? null

        const peakPR =
            [...filteredDataset].sort((a, b) => b.activity - a.activity)[0] ?? null

        return {
            total: filteredDataset.length,
            merged,
            open,
            pending,
            closed,
            draft,
            totalActivity,
            peakDay,
            peakPR,
        }
    }, [filteredDataset, activityByDate])

    const statusChartData = useMemo(() => {
        const sorted = [...filteredDataset].sort(
            (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
        )

        let mergedCount = 0
        let openCount = 0
        let pendingCount = 0
        let closedCount = 0
        let draftCount = 0

        return sorted.reduce(
            (acc, pr) => {
                if (pr.status === "merged") mergedCount++
                if (pr.status === "open") openCount++
                if (pr.status === "pending") pendingCount++
                if (pr.status === "closed") closedCount++
                if (pr.status === "draft") draftCount++

                acc.push({
                    date: pr.date,
                    merged: mergedCount,
                    open: openCount,
                    pending: pendingCount,
                    closed: closedCount,
                    draft: draftCount,
                })

                return acc
            },
            [] as Array<{
                date: string
                merged: number
                open: number
                pending: number
                closed: number
                draft: number
            }>,
        )
    }, [filteredDataset])

    const prChunks = useMemo(() => {
        const chunks: PRItem[][] = []
        for (let i = 0; i < filteredDataset.length; i += 10) {
            chunks.push(filteredDataset.slice(i, i + 10))
        }
        return chunks
    }, [filteredDataset])

    const activeChunk = prChunks[activeChunkIndex] ?? prChunks[0] ?? []

    if (loading) {
        return <div className="p-8 text-taupe-800">Chargement...</div>
    }

    if (error) {
        return <div className="p-8 text-red-400">Erreur : {error}</div>
    }

    if (!summary.peakDay && !summary.peakPR) {
        return <div className="p-8 text-white">Aucune pull request trouvée.</div>
    }

    return (
        <main className="relative min-h-screen overflow-x-hidden bg-[#06111f] text-white">
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <div className="absolute left-0 top-0 h-72 w-72 -translate-x-1/3 -translate-y-1/3 rounded-full bg-cyan-500/10 blur-3xl" />
                <div className="absolute right-0 top-[15%] h-80 w-80 translate-x-1/4 rounded-full bg-blue-500/10 blur-3xl" />
                <div className="absolute bottom-0 left-[20%] h-96 w-96 translate-y-1/3 rounded-full bg-violet-500/10 blur-3xl" />
            </div>

            <div className="relative mx-auto w-full max-w-7xl overflow-x-hidden px-4 py-8 sm:px-6 md:px-8 lg:px-10">
                <motion.section
                    initial={{ opacity: 0, y: 22 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45 }}
                    className="mb-8 overflow-hidden rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl md:p-8"
                >
                    <div className="grid gap-8 xl:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.8fr)]">
                        <div className="min-w-0 space-y-4">
                            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-xs font-medium text-cyan-200">
                                Dataset Explorer
                            </div>

                            <div className="space-y-3">
                                <h1 className="text-3xl font-semibold tracking-tight md:text-5xl">
                                    Pull Request Lifecycle Dashboard
                                </h1>
                                <p className="max-w-2xl text-sm leading-6 text-slate-300 md:text-base">
                                    Une lecture plus visuelle du dataset : cycle de vie des PRs,
                                    activité quotidienne, heatmap globale et timeline Git par blocs.
                                </p>
                            </div>

                            <div className="flex flex-wrap gap-2">
                                {FILTERS.map((filter) => {
                                    const isActive = activeFilter === filter
                                    return (
                                        <button
                                            key={filter}
                                            type="button"
                                            onClick={() => {
                                                setActiveFilter(filter)
                                                setSelectedPR(null)
                                                setSelectedPoint(null)
                                                setActiveChunkIndex(0)
                                            }}
                                            className={`rounded-full border px-3 py-1.5 text-sm transition ${
                                                isActive
                                                    ? "border-cyan-400/30 bg-cyan-400/15 text-cyan-200"
                                                    : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                                            }`}
                                        >
                                            {filter}
                                        </button>
                                    )
                                })}
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
                                <StatCard label="Total PRs" value={summary.total} helper="Volume total" />
                                <StatCard label="Merged" value={summary.merged} helper="PRs intégrées" tone="emerald" />
                                <StatCard label="Open" value={summary.open} helper="Encore actives" tone="amber" />
                                <StatCard label="Pending" value={summary.pending} helper="En review" tone="cyan" />
                                <StatCard label="Close" value={summary.closed} helper="PRs cloturées" tone="slate" />
                                <StatCard label="Draft" value={summary.draft} helper="Encore actives" tone="violet" />
                                <StatCard label="Activity" value={summary.totalActivity} helper="Somme des activités" tone="lime" />
                            </div>
                        </div>

                        <div className="min-w-0 rounded-2xl border border-white/10 bg-slate-950/60 p-5 shadow-2xl">
                            <p className="mb-2 text-xs uppercase tracking-[0.24em] text-slate-400">
                                Peak Activity
                            </p>

                            <div className="space-y-4">
                                {summary.peakDay && (
                                    <div className="rounded-xl border border-lime-500/20 bg-lime-500/5 p-4">
                                        <div className="flex items-start justify-between gap-4">
                                            <div className="min-w-0">
                                                <h3 className="truncate text-lg font-semibold text-white">
                                                    {summary.peakDay.date}
                                                </h3>
                                                <p className="mt-1 text-sm text-slate-300">
                                                    Journée la plus active du dataset filtré.
                                                </p>
                                            </div>
                                            <span className="shrink-0 rounded-full border px-3 py-1 text-xs font-medium text-lime-300 bg-lime-500/15 border-lime-500/30">
                        {summary.peakDay.totalActivity}
                    </span>
                                        </div>

                                        <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                                            <InfoMini label="Date" value={summary.peakDay.date} />
                                            <InfoMini label="Total activity" value={String(summary.peakDay.totalActivity)} />
                                            <InfoMini label="PR count" value={String(summary.peakDay.prs.length)} />
                                            <InfoMini
                                                label="Top PR of day"
                                                value={
                                                    summary.peakDay.topPR
                                                        ? `#${summary.peakDay.topPR.id}`
                                                        : "N/A"
                                                }
                                            />
                                        </div>
                                    </div>
                                )}

                                {summary.peakPR && (
                                    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                                        <div className="flex items-start justify-between gap-4">
                                            <div className="min-w-0">
                                                <h4 className="truncate text-base font-semibold text-white">
                                                    #{summary.peakPR.id} · {summary.peakPR.subject}
                                                </h4>
                                                <p className="mt-1 line-clamp-2 text-sm text-slate-300">
                                                    {summary.peakPR.description}
                                                </p>
                                            </div>
                                            <span
                                                className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${getStatusTone(summary.peakPR.status)}`}
                                            >
                                                {summary.peakPR.status}
                                            </span>
                                        </div>

                                        <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                                            <InfoMini
                                                label="Auteur"
                                                value={getAuthorBadge(summary.peakPR.author, summary.peakPR.isBot)}
                                            />
                                            <InfoMini label="Date" value={summary.peakPR.date} />
                                            <InfoMini label="Branche" value={summary.peakPR.branch_name} />
                                            <InfoMini label="PR activity" value={String(summary.peakPR.activity)} />
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </motion.section>

                <section className="mb-8">
                    <PRHeatmap
                        prs={filteredDataset.map((pr) => ({
                            id: pr.id,
                            date: pr.date,
                            status: pr.status,
                            activity: pr.activity,
                        }))}
                    />
                </section>

                <section className="mb-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(420px,460px)]">
                    <motion.div
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.12, duration: 0.45 }}
                        className="min-w-0 max-w-full overflow-hidden rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur-xl"
                    >
                        <div className="mb-4 flex flex-col gap-4">
                            <div className="min-w-0">
                                <h2 className="text-2xl font-semibold text-white">Git Timeline par tranche</h2>
                                <p className="text-sm text-slate-400">
                                    Le graphe Git est limité à 10 PR par bloc pour rester lisible.
                                </p>
                            </div>

                            <div className="flex flex-wrap gap-2">
                                {prChunks.map((chunk, index) => {
                                    const first = chunk[0]
                                    const last = chunk[chunk.length - 1]

                                    return (
                                        <button
                                            key={index}
                                            type="button"
                                            onClick={() => setActiveChunkIndex(index)}
                                            className={`rounded-lg border px-3 py-1.5 text-xs transition ${
                                                activeChunkIndex === index
                                                    ? "border-cyan-500/30 bg-cyan-500/15 text-cyan-300"
                                                    : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                                            }`}
                                        >
                                            {first?.id} → {last?.id}
                                        </button>
                                    )
                                })}
                            </div>
                        </div>

                        <div className="min-w-0 max-w-full overflow-hidden">
                            <GitGraphComp prs={activeChunk} onSelectPR={setSelectedPR} />
                        </div>
                    </motion.div>

                    <motion.aside
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.18, duration: 0.45 }}
                        className="min-w-0 self-start rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur-xl xl:sticky xl:top-6"
                    >
                        <h3 className="mb-4 text-lg font-semibold text-white">Selected PR</h3>

                        <AnimatePresence mode="wait">
                            {selectedPRData ? (
                                <motion.div
                                    key={selectedPRData.id}
                                    initial={{ opacity: 0, y: 12, scale: 0.98 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -8, scale: 0.98 }}
                                    transition={{ duration: 0.22 }}
                                    className="space-y-4 rounded-2xl border border-cyan-400/20 bg-slate-950/60 p-5"
                                >
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="min-w-0">
                                            <p className="text-sm text-cyan-300">PR #{selectedPRData.id}</p>
                                            <h4 className="text-xl font-semibold text-white">
                                                {selectedPRData.subject}
                                            </h4>

                                                <div className="mt-1 text-sm text-slate-300">
                                                    {expanded
                                                        ? selectedPRData.description
                                                        : truncateText(selectedPRData.description, 140)}

                                                    {selectedPRData.description.length > 140 && (
                                                        <button
                                                            onClick={() => setExpanded(!expanded)}
                                                            className="ml-2 text-cyan-400 hover:underline"
                                                        >
                                                            {expanded ? "moins" : "plus"}
                                                        </button>
                                                    )}
                                                </div>

                                        </div>
                                        <span
                                            className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${getStatusTone(selectedPRData.status)}`}
                                        >
                                            {selectedPRData.status}
                                        </span>
                                    </div>

                                    <div className="grid gap-3 sm:grid-cols-2">
                                        <InfoBlock label="Organisation" value={selectedPRData.organisation} />
                                        <InfoBlock label="Repo" value={selectedPRData.repo} />
                                        <InfoBlock
                                            label="Auteur"
                                            value={getAuthorBadge(selectedPRData.author, selectedPRData.isBot)}
                                        />
                                        <InfoBlock label="Date" value={selectedPRData.date} />
                                        <InfoBlock label="Branche" value={selectedPRData.branch_name} />
                                        <InfoBlock label="Hash" value={selectedPRData.hash} mono />
                                        <InfoBlock label="Type" value={selectedPRData.type} />
                                        <InfoBlock label="Activity" value={String(selectedPRData.activity)} />
                                        <InfoBlock label="Comments" value={String(selectedPRData.commentsCount)} />
                                        <InfoBlock label="Coverage" value={selectedPRData.coverageHint} />
                                        <InfoBlock label="Complexity Δ" value={String(selectedPRData.complexityDelta)} />
                                        <InfoBlock label="NCLOC Δ" value={String(selectedPRData.nclocDelta)} />
                                    </div>
                                </motion.div>
                            ) : (
                                <motion.div
                                    key="empty-pr"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="rounded-2xl border border-dashed border-white/10 bg-slate-950/40 p-6 text-sm text-slate-400"
                                >
                                    Clique sur une PR dans la timeline Git pour afficher ses détails.
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </motion.aside>
                </section>

                <section className="grid gap-6 xl:grid-cols-2">
                    <motion.div
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.22, duration: 0.45 }}
                        className="min-w-0 rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur-xl"
                    >
                        <div className="mb-5">
                            <h2 className="text-xl font-semibold text-white">PR Activity Over Time</h2>
                            <p className="text-sm text-slate-400">
                                Clique sur un point pour isoler un moment clé du dataset.
                            </p>
                        </div>

                        <AreaChart
                            className="h-72"
                            data={filteredDataset}
                            index="date"
                            categories={["activity"]}
                            colors={[ACTIVITY_COLOR]}
                            showLegend={false}
                            showGridLines
                            yAxisLabel="Activity"
                            xAxisLabel="Date"
                            fill="gradient"
                            onValueChange={setSelectedPoint}
                            valueFormatter={(value) => `${value}`}
                        />
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.28, duration: 0.45 }}
                        className="min-w-0 rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur-xl"
                    >
                        <div className="mb-5">
                            <h2 className="text-xl font-semibold text-white">Status Progression</h2>
                            <p className="text-sm text-slate-400">
                                Lecture cumulative pour voir l’évolution du flux complet.
                            </p>
                        </div>

                        <AreaChart
                            className="h-72"
                            data={statusChartData}
                            index="date"
                            categories={["merged", "open", "pending", "closed", "draft"]}
                            colors={STATUS_COLORS}
                            showLegend
                            enableLegendSlider
                            yAxisLabel="Count"
                            xAxisLabel="Date"
                            fill="gradient"
                            type="default"
                            valueFormatter={(value) => `${value} PR`}
                        />
                    </motion.div>
                </section>

                <section className="mt-6">
                    <motion.div
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.34, duration: 0.45 }}
                        className="min-w-0 rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur-xl"
                    >
                        <h3 className="mb-4 text-lg font-semibold text-white">Selected Data Point</h3>

                        <AnimatePresence mode="wait">
                            {selectedPoint ? (
                                <motion.div
                                    key={`${selectedPoint.categoryClicked}-${JSON.stringify(selectedPoint)}`}
                                    initial={{ opacity: 0, y: 12 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -8 }}
                                    className="rounded-2xl border border-violet-400/20 bg-slate-950/60 p-5"
                                >
                                    <div className="mb-3 flex items-center gap-2">
                                        <div className="h-2.5 w-2.5 rounded-full bg-violet-400" />
                                        <span className="text-sm font-medium text-violet-300">
                                            Interaction chart
                                        </span>
                                    </div>

                                    <pre className="overflow-auto rounded-xl bg-black/30 p-4 text-xs text-slate-200">
                                        {JSON.stringify(selectedPoint, null, 2)}
                                    </pre>
                                </motion.div>
                            ) : (
                                <motion.div
                                    key="empty-point"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="rounded-2xl border border-dashed border-white/10 bg-slate-950/40 p-6 text-sm text-slate-400"
                                >
                                    Clique sur un point du graphique d’activité pour voir le payload sélectionné.
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </motion.div>
                </section>
            </div>
        </main>
    )
}

function StatCard({
                      label,
                      value,
                      helper,
                      tone = "slate",
                  }: {
    label: string
    value: number
    helper: string
    tone?: "slate" | "emerald" | "amber" | "lime" | "cyan" | "violet"
}) {
    const toneMap = {
        slate: "from-gray-500/10 to-gray-400/5 border-white/10",
        emerald: "from-emerald-500/15 to-emerald-400/5 border-emerald-500/20",
        amber: "from-amber-500/15 to-amber-400/5 border-amber-500/20",
        lime: "from-lime-500/15 to-lime-400/5 border-lime-500/20",
        cyan: "from-cyan-500/15 to-cyan-400/5 border-cyan-500/20",
        violet: "from-violet-500/15 to-violet-400/5 border-violet-500/20",
    }

    return (
        <motion.div
            whileHover={{ y: -3, scale: 1.01 }}
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
            className={`rounded-2xl border bg-linear-to-br p-4 ${toneMap[tone]}`}
        >
            <p className="text-xs uppercase tracking-[0.18em] text-slate-400">{label}</p>
            <p className="mt-2 text-3xl font-semibold text-white">{value}</p>
            <p className="mt-1 text-sm text-slate-400">{helper}</p>
        </motion.div>
    )
}

function InfoMini({ label, value }: { label: string; value: string }) {
    return (
        <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            <p className="text-xs uppercase tracking-[0.16em] text-slate-400">{label}</p>
            <p className="mt-1 truncate text-sm font-medium text-white">{value}</p>
        </div>
    )
}

function InfoBlock({
                       label,
                       value,
                       mono = false,
                   }: {
    label: string
    value: string
    mono?: boolean
}) {
    return (
        <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs uppercase tracking-[0.16em] text-slate-400">{label}</p>
            <p className={`mt-1 wrap-break-word text-sm text-white ${mono ? "font-mono" : ""}`}>
                {value}
            </p>
        </div>
    )
}