<script lang="ts">
	import {
		AlertTriangle,
		Award,
		CheckCircle2,
		Clock3,
		FileSpreadsheet,
		FileText,
		Printer,
		XCircle,
	} from "@lucide/svelte";
	import type { calculatePrintStats, PrintDrilldownFilter } from "#lib/print-stats";

	type ComputedStats = ReturnType<typeof calculatePrintStats>;

	let {
		computed,
		drilldown = $bindable<PrintDrilldownFilter>("all"),
		loading = false,
	}: {
		computed: ComputedStats;
		drilldown?: PrintDrilldownFilter;
		loading?: boolean;
	} = $props();

	const statusCards = $derived([
		{
			key: "all" as PrintDrilldownFilter,
			label: "งานพิมพ์ทั้งหมด",
			value: computed.jobs,
			detail: `วันนี้ ${computed.jobsToday} งาน · ผู้ใช้ ${computed.users} คน`,
			Icon: FileText,
			color: "text-accent",
		},
		{
			key: "pending" as PrintDrilldownFilter,
			label: "รอคิว / กำลังพิมพ์",
			value: computed.activeJobs,
			detail: `รอคิว ${computed.pendingJobs} · กำลังพิมพ์ ${computed.processingJobs}`,
			Icon: Printer,
			color: "text-warning",
		},
		{
			key: "completed" as PrintDrilldownFilter,
			label: "พิมพ์สำเร็จ",
			value: computed.completedJobs,
			detail: `${computed.pagesInPeriod.toLocaleString()} หน้าในช่วงที่เลือก`,
			Icon: CheckCircle2,
			color: "text-success",
		},
		{
			key: "failed" as PrintDrilldownFilter,
			label: "งานพิมพ์ผิดพลาด",
			value: computed.failedJobs,
			detail: `อัตราล้มเหลว ${computed.failureRate}%`,
			Icon: XCircle,
			color: "text-danger",
		},
	]);

	function selectDrilldown(key: PrintDrilldownFilter) {
		drilldown = drilldown === key && key !== "all" ? "all" : key;
	}
</script>

<!-- Clickable Status Drill-down Strip (hairline-divided) -->
<div class="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-strong-app bg-strong-app sm:grid-cols-2 xl:grid-cols-4">
	{#each statusCards as card (card.key)}
		{@const Icon = card.Icon}
		{@const selected = drilldown === card.key}
		<button
			type="button"
			onclick={() => selectDrilldown(card.key)}
			aria-pressed={selected}
			class="relative p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-accent sm:p-5 {selected
				? 'bg-elevated'
				: 'bg-surface hover:bg-elevated/60'}"
		>
			{#if selected}
				<span class="absolute inset-x-0 top-0 h-0.5 bg-accent" aria-hidden="true"></span>
			{/if}
			<div class="flex items-start justify-between gap-3">
				<div>
					<p class="text-xs text-muted-app">{card.label}</p>
					<p class="mt-1.5 text-[28px] font-medium leading-none tracking-[-0.02em] tabular-nums text-fg-app">
						{#if loading}
							<span
								class="inline-block h-7 w-16 rounded bg-muted align-middle"
								aria-label="กำลังโหลด"
							></span>
						{:else}
							{card.value.toLocaleString()}
						{/if}
					</p>
				</div>
				<Icon class={`h-4 w-4 ${card.color}`} strokeWidth={1.5} aria-hidden="true" />
			</div>
			<p class="mt-2.5 text-xs tabular-nums text-secondary-app">{card.detail}</p>
		</button>
	{/each}
</div>

<!-- App-Specific Metrics Strip (hairline-divided) -->
<div class="mt-4 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-strong-app bg-strong-app sm:grid-cols-2 xl:grid-cols-4">
	<article class="bg-surface p-4 sm:p-5">
		<div class="flex items-start justify-between gap-3">
			<div>
				<p class="text-xs text-muted-app">อัตรางานล้มเหลว</p>
				<p class="mt-1.5 text-2xl font-medium leading-none tracking-[-0.02em] tabular-nums text-fg-app">
					{computed.failureRate}%
				</p>
			</div>
			<AlertTriangle
				class="h-4 w-4 {computed.failureRate > 10 ? 'text-danger' : 'text-muted-app'}"
				strokeWidth={1.5}
				aria-hidden="true"
			/>
		</div>
		<p class="mt-2.5 text-xs tabular-nums text-secondary-app">
			ล้มเหลว {computed.failedJobs} จาก {computed.jobs} งาน
		</p>
	</article>

	<article class="bg-surface p-4 sm:p-5">
		<div class="flex items-start justify-between gap-3">
			<div>
				<p class="text-xs text-muted-app">กระดาษเฉลี่ยต่องาน</p>
				<p class="mt-1.5 text-2xl font-medium leading-none tracking-[-0.02em] tabular-nums text-fg-app">
					{computed.avgPagesPerJob.toLocaleString()} หน้า
				</p>
			</div>
			<FileSpreadsheet class="h-4 w-4 text-muted-app" strokeWidth={1.5} aria-hidden="true" />
		</div>
		<p class="mt-2.5 text-xs tabular-nums text-secondary-app">
			รวม {computed.pagesInPeriod.toLocaleString()} หน้าในช่วงที่เลือก
		</p>
	</article>

	<article class="bg-surface p-4 sm:p-5">
		<div class="flex items-start justify-between gap-3">
			<div>
				<p class="text-xs text-muted-app">หน้าที่พิมพ์เดือนนี้ / ปีนี้</p>
				<p class="mt-1.5 text-2xl font-medium leading-none tracking-[-0.02em] tabular-nums text-fg-app">
					{computed.pagesThisMonth.toLocaleString()} / {computed.pagesThisYear.toLocaleString()}
				</p>
			</div>
			<Clock3 class="h-4 w-4 text-muted-app" strokeWidth={1.5} aria-hidden="true" />
		</div>
		<p class="mt-2.5 text-xs tabular-nums text-secondary-app">
			ผู้ใช้ทั้งหมด {computed.users.toLocaleString()} บัญชี
		</p>
	</article>

	<article class="bg-surface p-4 sm:p-5">
		<div class="flex items-start justify-between gap-3">
			<div class="min-w-0">
				<p class="text-xs text-muted-app">ผู้ใช้ที่พิมพ์มากที่สุด</p>
				<p class="mt-1.5 truncate text-lg font-medium leading-tight tracking-[-0.01em] text-fg-app">
					{computed.topUser ? computed.topUser.name : "ยังไม่มีข้อมูล"}
				</p>
			</div>
			<Award class="h-4 w-4 shrink-0 text-muted-app" strokeWidth={1.5} aria-hidden="true" />
		</div>
		<p class="mt-2.5 truncate text-xs tabular-nums text-secondary-app">
			{#if computed.topUser}
				{computed.topUser.pages.toLocaleString()} หน้า ({computed.topUser.jobs} งาน)
			{:else}
				รอข้อมูลงานพิมพ์ที่สำเร็จ
			{/if}
		</p>
	</article>
</div>
