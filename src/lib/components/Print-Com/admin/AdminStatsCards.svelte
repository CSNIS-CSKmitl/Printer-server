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
	import type { calculatePrintStats, PrintDrilldownFilter } from "$lib/print-stats";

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

<!-- Clickable Status Drill-down Cards -->
<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
	{#each statusCards as card (card.key)}
		{@const Icon = card.Icon}
		{@const selected = drilldown === card.key}
		<button
			type="button"
			onclick={() => selectDrilldown(card.key)}
			aria-pressed={selected}
			class="text-left rounded-xl border p-4 shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-accent {selected
				? 'border-accent bg-elevated ring-2 ring-accent/30'
				: 'border-app bg-surface hover:border-accent/50'}"
		>
			<div class="flex items-start justify-between gap-3">
				<div>
					<p class="text-xs text-muted-app">{card.label}</p>
					<p class="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-fg-app">
						{#if loading}
							<span
								class="inline-block h-7 w-16 animate-pulse rounded bg-muted align-middle"
								aria-label="กำลังโหลด"
							></span>
						{:else}
							{card.value.toLocaleString()}
						{/if}
					</p>
				</div>
				<Icon class={`h-5 w-5 ${card.color}`} aria-hidden="true" />
			</div>
			<p class="mt-2 text-xs text-secondary-app">{card.detail}</p>
		</button>
	{/each}
</div>

<!-- App-Specific Metrics Row -->
<div class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
	<article class="rounded-xl border border-app bg-surface p-4 shadow-sm">
		<div class="flex items-start justify-between gap-3">
			<div>
				<p class="text-xs text-muted-app">อัตรางานล้มเหลว (Failure Rate)</p>
				<p class="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-fg-app">
					{computed.failureRate}%
				</p>
			</div>
			<AlertTriangle
				class="h-5 w-5 {computed.failureRate > 10 ? 'text-danger' : 'text-muted-app'}"
				aria-hidden="true"
			/>
		</div>
		<p class="mt-2 text-xs text-secondary-app">
			ล้มเหลว {computed.failedJobs} จาก {computed.jobs} งาน
		</p>
	</article>

	<article class="rounded-xl border border-app bg-surface p-4 shadow-sm">
		<div class="flex items-start justify-between gap-3">
			<div>
				<p class="text-xs text-muted-app">กระดาษที่ใช้เฉลี่ยต่องาน</p>
				<p class="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-fg-app">
					{computed.avgPagesPerJob.toLocaleString()} หน้า
				</p>
			</div>
			<FileSpreadsheet class="h-5 w-5 text-accent" aria-hidden="true" />
		</div>
		<p class="mt-2 text-xs text-secondary-app">
			รวม {computed.pagesInPeriod.toLocaleString()} หน้าในช่วงที่เลือก
		</p>
	</article>

	<article class="rounded-xl border border-app bg-surface p-4 shadow-sm">
		<div class="flex items-start justify-between gap-3">
			<div>
				<p class="text-xs text-muted-app">หน้าที่พิมพ์เดือนนี้ / ปีนี้</p>
				<p class="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-fg-app">
					{computed.pagesThisMonth.toLocaleString()} / {computed.pagesThisYear.toLocaleString()}
				</p>
			</div>
			<Clock3 class="h-5 w-5 text-secondary-app" aria-hidden="true" />
		</div>
		<p class="mt-2 text-xs text-secondary-app">
			ผู้ใช้ทั้งหมดในระบบ {computed.users.toLocaleString()} บัญชี
		</p>
	</article>

	<article class="rounded-xl border border-app bg-surface p-4 shadow-sm">
		<div class="flex items-start justify-between gap-3">
			<div class="min-w-0">
				<p class="text-xs text-muted-app">ผู้ใช้ที่พิมพ์มากที่สุด (Top User)</p>
				<p class="mt-1 truncate text-lg font-semibold tracking-tight text-fg-app">
					{computed.topUser ? computed.topUser.name : "ยังไม่มีข้อมูล"}
				</p>
			</div>
			<Award class="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
		</div>
		<p class="mt-2 truncate text-xs text-secondary-app">
			{#if computed.topUser}
				{computed.topUser.pages.toLocaleString()} หน้า ({computed.topUser.jobs} งาน)
			{:else}
				รอข้อมูลงานพิมพ์ที่สำเร็จ
			{/if}
		</p>
	</article>
</div>
