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
	class="mb-4 flex flex-col justify-between gap-3 rounded-xl border border-app bg-surface p-4 shadow-sm sm:flex-row sm:items-center"
>
	<div class="flex flex-wrap items-center gap-2.5">
		<h1 id="admin-stats-title" class="text-lg font-semibold tracking-tight text-fg-app">
			ภาพรวมระบบพิมพ์
		</h1>
		<button
			type="button"
			onclick={() => (realtime = !realtime)}
			class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors {realtime
				? 'border-success/40 bg-success/10 text-success'
				: 'border-border bg-muted text-muted-foreground'}"
			title="คลิกเพื่อสลับโหมด Realtime / Snapshot"
		>
			<span
				class="h-2 w-2 rounded-full {realtime ? 'bg-success' : 'bg-muted-foreground'}"
			></span>
			{realtime ? "Realtime" : "Snapshot"}
		</button>
		<span class="text-xs text-muted-app">
			อัปเดตล่าสุด {formatTime(lastUpdated)}
		</span>
	</div>

	<div class="flex flex-wrap items-center gap-2">
		<div
			class="inline-flex flex-wrap rounded-lg border border-app bg-elevated p-1"
			role="group"
			aria-label="เลือกช่วงเวลาสถิติ"
		>
			{#each PRINT_TIME_RANGES as item (item.id)}
				<button
					type="button"
					onclick={() => (range = item.id)}
					aria-pressed={range === item.id}
					class="rounded-md px-2.5 py-1 text-xs font-medium transition-colors {range === item.id
						? 'bg-accent text-white shadow-xs'
						: 'text-muted-app hover:text-fg-app'}"
				>
					{item.label}
				</button>
			{/each}
		</div>

		<button
			type="button"
			onclick={onExportCsv}
			class="inline-flex items-center gap-1.5 rounded-lg border border-app bg-surface px-3 py-1.5 text-xs font-medium text-fg-app hover:bg-elevated cursor-pointer transition-colors"
			title="ส่งออกรายงานสถิติเป็น CSV สำหรับ Excel"
		>
			<Download class="h-3.5 w-3.5 text-muted-app" />
			<span>ส่งออก CSV</span>
		</button>

		{#if onRefresh}
			<button
				type="button"
				onclick={onRefresh}
				disabled={loading}
				aria-label="รีเฟรชสถิติ"
				class="inline-flex items-center gap-1.5 rounded-lg border border-app bg-surface px-3 py-1.5 text-xs font-medium text-fg-app hover:bg-elevated disabled:opacity-50 cursor-pointer"
			>
				<RefreshCw class="h-3.5 w-3.5 {loading ? 'animate-spin' : ''}" />
				รีเฟรช
			</button>
		{/if}
	</div>
</div>
