import {THEME} from "@/lib/theme";

export type PRStatus = "merged" | "open" | "pending" | "closed" | "draft"

export type RawAuthor = {
    login: string
    isBot: boolean
}

export type RawMetrics = {
    codeSmells: number
    cognitiveComplexity: number
    complexity: number
    developmentCost: number
    duplicatedLines: number
    ncloc: number
    softwareQualityMaintainabilityRating: number
}

export type RawCommentMetrics = {
    body: string
    author: RawAuthor
    createdAt: string
}

export type Rawreview = {
    author: RawAuthor
    state: "MERGED" | "APPROVED" | "COMMENTED" | "CHANGES_REQUESTED" | "DISMISSED" | "CLOSED" | string
    body: string
    submittedAt: string
}

export type RawPullRequest = {
    id: string
    analysed_at: string
    base: RawMetrics
    head: RawMetrics
    comments: RawCommentMetrics[]
    meta: {
        id: string
        number: number
        author: RawAuthor
        title: string
        body: string
        state:
            | "MERGED"
            | "OPEN"
            | "APPROVED"
            | "COMMENTED"
            | "CHANGES_REQUESTED"
            | "DISMISSED"
            | "CLOSED"
            | string
        createdAt: string
        closedAt: string | null
        mergedAt: string | null
    }
    stats: {
        baseSize: string | null
        headSize: string
        totalTime: string
    }
    reviews: Rawreview[]
    org: string
    repo: string
    merged_in_default_branch: boolean
}

export type PRItem = {
    id: number
    sourceId: string
    organisation: string
    repo: string
    branch: string
    branch_name: string
    hash: string
    subject: string
    author: string
    isBot: boolean
    type: "feat" | "fix" | "docs" | "refactor" | "chore" | "test" | string
    status: PRStatus
    date: string
    activity: number
    description: string
    title?: string
    createdAt: string
    closedAt: string | null
    commentsCount: number
    coverageHint: string
    complexityDelta: number
    nclocDelta: number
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

export type StatusKey = "merged" | "open" | "pending" | "closed" | "draft" | "unknown"

export function getStatusKey(status: string): StatusKey {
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

export function getStatusConfig(status: string) {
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

export function getShortBranch(branchName: string) {
    const max = 10
    return branchName.length > max ? `${branchName.slice(0, max)}…` : branchName
}

export function getShortTitle(title?: string, description?: string) {
    const value = title ?? description ?? "Untitled PR"
    const max = 14
    return value.length > max ? `${value.slice(0, max)}…` : value
}

export function getPrLabel(pr: PullRequestItem) {
    return `#${pr.id}`
}

export function getLifecycleSteps(status: string) {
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

export function getStepColor(step: string) {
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
