import dataset from "@/utils/dataset.json";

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
    }
    stats: {
        baseSize: string
        headSize: string
        totalTime: string
    }
    reviews: Rawreview[]
    org: string
    repo: string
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

