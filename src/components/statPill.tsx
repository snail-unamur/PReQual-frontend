export function StatPill({ label, value, color }: { label: string; value: number; color: string }) {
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