<script lang="ts">
	import { AlertTriangle, RefreshCw } from "@lucide/svelte";
	import {
		calculatePrintStats,
		PRINT_TIME_RANGES,
		type PrintDrilldownFilter,
		type PrintTimeRange,
		type StatPrintJob,
		type StatUserRecord,
	} from "$lib/print-stats";
	import { toast } from "$lib/toast";
	import AdminStatsHeader from "./AdminStatsHeader.svelte";
	import AdminStatsCards from "./AdminStatsCards.svelte";
	import AdminStatsTrendChart from "./AdminStatsTrendChart.svelte";
	import AdminStatsTopPrinters from "./AdminStatsTopPrinters.svelte";

	type ComputedStats = ReturnType<typeof calculatePrintStats>;

	let {
		stats,
		statJobs = [],
		users = [],
		range = $bindable<PrintTimeRange>("all"),
		drilldown = $bindable<PrintDrilldownFilter>("all"),
		realtime = $bindable(true),
		loading = false,
		error = "",
		lastUpdated = "",
		onRefresh,
	}: {
		stats: ComputedStats;
		statJobs?: StatPrintJob[];
		users?: StatUserRecord[];
		range?: PrintTimeRange;
		drilldown?: PrintDrilldownFilter;
		realtime?: boolean;
		loading?: boolean;
		error?: string;
		lastUpdated?: string;
		onRefresh?: () => void | Promise<void>;
	} = $props();

	const computed = $derived(
		statJobs && statJobs.length > 0
			? calculatePrintStats(statJobs, users, { range })
			: stats,
	);

	function exportStatsCSV() {
		const rangeObj = PRINT_TIME_RANGES.find((r) => r.id === range);
		const rangeLabel = rangeObj ? rangeObj.label : range;
		const nowStr = new Date().toLocaleString("th-TH");

		let csv = "\uFEFF"; // UTF-8 BOM for Thai language in Excel
		csv += `รายงานสถิติระบบพิมพ์ Print Server\n`;
		csv += `ช่วงเวลาที่เลือก: ${rangeLabel}\n`;
		csv += `ส่งออกข้อมูลเมื่อ: ${nowStr}\n\n`;

		csv += `ภาพรวมสถิติ\n`;
		csv += `รายการ,ค่า\n`;
		csv += `งานพิมพ์ทั้งหมด,${computed.jobs}\n`;
		csv += `พิมพ์สำเร็จ,${computed.completedJobs}\n`;
		csv += `รอคิว / กำลังพิมพ์,${computed.activeJobs}\n`;
		csv += `งานพิมพ์ผิดพลาด,${computed.failedJobs}\n`;
		csv += `อัตราความล้มเหลว (%),${computed.failureRate}%\n`;
		csv += `จำนวนหน้าทั้งหมดในช่วงที่เลือก,${computed.pagesInPeriod}\n`;
		csv += `กระดาษที่ใช้เฉลี่ยต่อหน้า,${computed.avgPagesPerJob}\n`;
		csv += `ผู้ใช้งานทั้งหมดในช่วงที่เลือก,${computed.users}\n\n`;

		if (computed.topPrinters && computed.topPrinters.length > 0) {
			csv += `ผู้ใช้ที่พิมพ์มากที่สุด (Top Users)\n`;
			csv += `อันดับ,ชื่อผู้ใช้,อีเมล,จำนวนงานพิมพ์,จำนวนหน้า\n`;
			computed.topPrinters.forEach((u, i) => {
				const uName = (u.name || "-").replace(/"/g, '""');
				const uEmail = (u.email || "-").replace(/"/g, '""');
				csv += `${i + 1},"${uName}","${uEmail}",${u.jobs},${u.pages}\n`;
			});
			csv += `\n`;
		}

		if (computed.trend && computed.trend.length > 0) {
			csv += `แนวโน้มงานพิมพ์ตามช่วงเวลา\n`;
			csv += `ช่วงเวลา / วันที่,จำนวนงาน,จำนวนหน้า\n`;
			computed.trend.forEach((t: any) => {
				csv += `"${t.label}",${t.jobs},${t.pages}\n`;
			});
		}

		const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
		const url = URL.createObjectURL(blob);
		const link = document.createElement("a");
		link.setAttribute("href", url);
		link.setAttribute(
			"download",
			`print-stats-${range}-${new Date().toISOString().slice(0, 10)}.csv`,
		);
		document.body.appendChild(link);
		link.click();
		document.body.removeChild(link);
		URL.revokeObjectURL(url);
		toast.success("ส่งออกรายงานสถิติ CSV เรียบร้อย");
	}
</script>

<section class="mb-8" aria-labelledby="admin-stats-title">
	<AdminStatsHeader
		bind:range
		bind:realtime
		{loading}
		{lastUpdated}
		onExportCsv={exportStatsCSV}
		{onRefresh}
	/>

	<!-- Error / Loading States instead of showing misleading 0s -->
	{#if error}
		<div
			class="rounded-xl border border-destructive/40 bg-destructive/10 p-5 text-sm text-foreground shadow-sm"
			role="alert"
		>
			<div class="flex flex-wrap items-center justify-between gap-3">
				<div class="flex items-center gap-3">
					<AlertTriangle class="h-5 w-5 shrink-0 text-destructive" />
					<div>
						<p class="font-semibold text-destructive">โหลดข้อมูลไม่ได้</p>
						<p class="mt-0.5 text-xs text-muted-foreground">{error}</p>
					</div>
				</div>
				{#if onRefresh}
					<button
						type="button"
						onclick={onRefresh}
						disabled={loading}
						class="inline-flex items-center gap-1.5 rounded-lg border border-app bg-surface px-3 py-1.5 text-xs font-medium text-fg-app hover:bg-elevated"
					>
						<RefreshCw class="h-3.5 w-3.5" />ลองใหม่
					</button>
				{/if}
			</div>
		</div>
	{:else if loading && statJobs.length === 0 && (!stats || stats.jobs === 0)}
		<div class="space-y-3" aria-busy="true" aria-label="กำลังโหลดสถิติ">
			<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
				{#each [1, 2, 3, 4] as _ (_)}
					<div class="rounded-xl border border-app bg-surface p-4 shadow-sm animate-pulse">
						<div class="flex items-start justify-between gap-3">
							<div class="space-y-2 flex-1">
								<div class="h-3 w-24 rounded bg-elevated"></div>
								<div class="h-7 w-16 rounded bg-elevated"></div>
							</div>
							<div class="h-5 w-5 rounded bg-elevated"></div>
						</div>
						<div class="mt-3 h-3 w-36 rounded bg-elevated"></div>
					</div>
				{/each}
			</div>
			<div class="grid grid-cols-1 gap-4 lg:grid-cols-12">
				<div class="rounded-xl border border-app bg-surface p-4 shadow-sm lg:col-span-6 animate-pulse">
					<div class="h-4 w-44 rounded bg-elevated"></div>
					<div class="mt-4 h-32 w-full rounded bg-elevated"></div>
				</div>
				<div class="rounded-xl border border-app bg-surface p-4 shadow-sm lg:col-span-6 animate-pulse">
					<div class="h-4 w-36 rounded bg-elevated"></div>
					<div class="mt-4 space-y-2.5">
						<div class="h-8 w-full rounded bg-elevated"></div>
						<div class="h-8 w-full rounded bg-elevated"></div>
						<div class="h-8 w-full rounded bg-elevated"></div>
					</div>
				</div>
			</div>
		</div>
	{:else}
		<AdminStatsCards {computed} bind:drilldown {loading} />

		<div class="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
			<AdminStatsTrendChart {computed} />
			<AdminStatsTopPrinters {computed} />
		</div>
	{/if}
</section>
