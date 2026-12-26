<script lang="ts">
	import { Download, RefreshCw } from "@lucide/svelte";
	import { PRINT_TIME_RANGES, type PrintTimeRange } from "#lib/print-stats";

	let {
		range = $bindable<PrintTimeRange>("all"),
		realtime = $bindable(true),
		loading = false,
		lastUpdated = "",
		onExportCsv,
		onRefresh,
	}: {
		range?: PrintTimeRange;
		realtime?: boolean;
		loading?: boolean;
		lastUpdated?: string;
		onExportCsv: () => void;
		onRefresh?: () => void | Promise<void>;
	} = $props();

	function formatTime(value: string) {
		if (!value) return "เมื่อสักครู่";
		const ts = Date.parse(value);
		if (!Number.isFinite(ts)) return "เมื่อสักครู่";
		return new Intl.DateTimeFormat("th-TH", {
			dateStyle: "short",
			timeStyle: "medium",
			timeZone: "Asia/Bangkok",
		}).format(new Date(ts));
	}
</script>

<div
	class="mb-6 flex flex-col justify-between gap-4 border-b border-strong-app pb-5 lg:flex-row lg:items-end"
>
	<div class="space-y-1">
		<h1 id="admin-stats-title" class="text-2xl font-medium tracking-[-0.02em] text-fg-app sm:text-[28px]">
			ภาพรวมระบบพิมพ์
		</h1>
		<div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-app">
			<button
				type="button"
				onclick={() => (realtime = !realtime)}
				class="inline-flex items-center gap-1.5 font-medium transition-colors {realtime
					? 'text-success'
					: 'text-muted-app hover:text-fg-app'}"
				title="คลิกเพื่อสลับโหมด Realtime / Snapshot"
			>
				<span
					class="h-1.5 w-1.5 rounded-full {realtime ? 'bg-success' : 'bg-muted-app'}"
					aria-hidden="true"
				></span>
				{realtime ? "Realtime" : "Snapshot"}
			</button>
			<span aria-hidden="true" class="text-strong-app">·</span>
			<span class="tabular-nums">อัปเดตล่าสุด {formatTime(lastUpdated)}</span>
		</div>
	</div>

	<div class="flex flex-wrap items-center gap-2">
		<div
			class="inline-flex flex-wrap rounded-lg border border-strong-app bg-elevated p-0.5"
			role="group"
			aria-label="เลือกช่วงเวลาสถิติ"
		>
			{#each PRINT_TIME_RANGES as item (item.id)}
				<button
					type="button"
					onclick={() => (range = item.id)}
					aria-pressed={range === item.id}
					class="min-h-8 rounded-md px-2.5 py-1 text-xs font-medium transition-colors {range === item.id
						? 'bg-surface text-fg-app'
						: 'text-muted-app hover:text-fg-app'}"
				>
					{item.label}
				</button>
			{/each}
		</div>

		<button
			type="button"
			onclick={onExportCsv}
			class="inline-flex h-9 items-center gap-1.5 rounded-lg border border-strong-app bg-surface px-3 text-xs font-medium text-secondary-app transition-colors hover:bg-elevated hover:text-fg-app cursor-pointer"
			title="ส่งออกรายงานสถิติเป็น CSV สำหรับ Excel"
		>
			<Download class="h-3.5 w-3.5 text-muted-app" strokeWidth={1.5} />
			<span>ส่งออก CSV</span>
		</button>

		{#if onRefresh}
			<button
				type="button"
				onclick={onRefresh}
				disabled={loading}
				aria-label="รีเฟรชสถิติ"
				class="inline-flex h-9 items-center gap-1.5 rounded-lg border border-strong-app bg-surface px-3 text-xs font-medium text-secondary-app transition-colors hover:bg-elevated hover:text-fg-app disabled:opacity-50 cursor-pointer"
			>
				<RefreshCw class="h-3.5 w-3.5 {loading ? 'animate-spin' : ''}" strokeWidth={1.5} />
				รีเฟรช
			</button>
		{/if}
	</div>
</div>
