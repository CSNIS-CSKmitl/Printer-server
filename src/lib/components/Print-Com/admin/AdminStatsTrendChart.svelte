<script lang="ts">
	import type { calculatePrintStats } from "#lib/print-stats";

	type ComputedStats = ReturnType<typeof calculatePrintStats>;

	let { computed }: { computed: ComputedStats } = $props();

	const maxTrendPages = $derived(
		Math.max(1, ...(computed.trend || []).map((t) => Math.max(t.pages, t.jobs))),
	);
</script>

<div class="rounded-xl border border-app bg-surface p-4 shadow-sm lg:col-span-6">
	<div class="mb-3 flex flex-wrap items-center justify-between gap-2">
		<div>
			<h2 class="text-sm font-semibold text-fg-app">
				กราฟแนวโน้มงานพิมพ์และจำนวนหน้า
			</h2>
			<p class="text-xs text-muted-app">
				แสดงจำนวนงานพิมพ์และกระดาษที่ใช้ตามช่วงเวลา และแนวโน้มรายเดือน
			</p>
		</div>
		<div class="flex items-center gap-3 text-xs text-secondary-app">
			<span class="inline-flex items-center gap-1">
				<span class="h-2.5 w-2.5 rounded-xs bg-accent"></span>หน้ากระดาษ
			</span>
			<span class="inline-flex items-center gap-1">
				<span class="h-2.5 w-2.5 rounded-xs bg-success"></span>จำนวนงาน
			</span>
		</div>
	</div>

	<div
		class="flex h-36 items-end gap-2 border-b border-app pb-2 pt-4"
		role="img"
		aria-label="กราฟแนวโน้มงานพิมพ์และหน้ากระดาษ"
	>
		{#each computed.trend || [] as point (point.key)}
			{@const pageH = Math.max(4, Math.round((point.pages / maxTrendPages) * 96))}
			{@const jobH = Math.max(4, Math.round((point.jobs / maxTrendPages) * 96))}
			<div class="flex flex-1 flex-col items-center gap-1.5">
				<div class="flex h-24 w-full items-end justify-center gap-1">
					<div
						class="w-3 rounded-t bg-accent transition-colors"
						style="height: {point.pages > 0 ? pageH : 3}px; opacity: {point.pages > 0
							? 1
							: 0.25}"
						title="{point.label}: {point.pages} หน้า"
					></div>
					<div
						class="w-3 rounded-t bg-success transition-colors"
						style="height: {point.jobs > 0 ? jobH : 3}px; opacity: {point.jobs > 0
							? 1
							: 0.25}"
						title="{point.label}: {point.jobs} งาน (สำเร็จ {point.completedJobs}, ล้มเหลว {point.failedJobs})"
					></div>
				</div>
				<span class="truncate text-[10px] tabular-nums text-muted-app">
					{point.label}
				</span>
			</div>
		{/each}
	</div>

	<!-- Monthly Trend Breakdown -->
	<div class="mt-3">
		<p class="mb-2 text-xs font-medium text-secondary-app">
			แนวโน้มรายเดือน (6 เดือนย้อนหลัง)
		</p>
		<div class="grid grid-cols-3 gap-2 sm:grid-cols-6">
			{#each computed.monthlyTrend || [] as m (m.key)}
				<div class="rounded-lg border border-app/60 bg-elevated/40 p-2 text-center">
					<p class="text-[11px] font-medium text-muted-app">{m.label}</p>
					<p class="mt-0.5 text-sm font-semibold tabular-nums text-fg-app">
						{m.pages.toLocaleString()} หน้า
					</p>
					<p class="text-[10px] tabular-nums text-secondary-app">
						{m.jobs} งาน
					</p>
				</div>
			{/each}
		</div>
	</div>
</div>
