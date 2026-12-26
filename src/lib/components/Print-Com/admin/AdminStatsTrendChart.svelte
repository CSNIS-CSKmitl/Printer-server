<script lang="ts">
	import type { calculatePrintStats } from "#lib/print-stats";

	type ComputedStats = ReturnType<typeof calculatePrintStats>;

	let { computed }: { computed: ComputedStats } = $props();

	const maxTrendPages = $derived(
		Math.max(1, ...(computed.trend || []).map((t) => Math.max(t.pages, t.jobs))),
	);
</script>

<div class="rounded-xl border border-strong-app bg-surface p-4 sm:p-5 lg:col-span-6">
	<div class="mb-3 flex flex-wrap items-center justify-between gap-2">
		<div>
			<h2 class="text-sm font-medium tracking-[-0.01em] text-fg-app">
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

	<div class="overflow-x-auto">
		<div
			class="flex h-36 min-w-[280px] items-end gap-2 border-b border-app pb-2 pt-4"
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
	</div>

	<!-- Monthly Trend Breakdown -->
	<div class="mt-4 border-t border-strong-app pt-3">
		<p class="mb-2.5 text-xs font-medium text-secondary-app">
			แนวโน้มรายเดือน (6 เดือนย้อนหลัง)
		</p>
		<div class="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-strong-app bg-strong-app sm:grid-cols-3 md:grid-cols-6">
			{#each computed.monthlyTrend || [] as m (m.key)}
				<div class="bg-app px-2 py-2.5 text-center">
					<p class="text-[11px] text-muted-app">{m.label}</p>
					<p class="mt-0.5 text-sm font-medium tabular-nums text-fg-app">
						{m.pages.toLocaleString()}
					</p>
					<p class="text-[10px] tabular-nums text-muted-app">
						{m.jobs} งาน
					</p>
				</div>
			{/each}
		</div>
	</div>
</div>
