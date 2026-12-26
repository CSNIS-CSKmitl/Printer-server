<script lang="ts">
	import { enhance } from '$app/forms';
	import { Printer } from '@lucide/svelte';
	import { Button, StatusBadge } from '#lib/components/ui';
	import type { PrintJobsRecord } from '#lib/server/pocketbase';
	import type { PrintDrilldownFilter } from '#lib/print-stats';

	let {
		jobs,
		drilldown = $bindable<PrintDrilldownFilter>('all'),
		loading = false,
		onClearFilter
	}: {
		jobs: Array<PrintJobsRecord & { queuePosition: number | null }>;
		drilldown?: PrintDrilldownFilter;
		loading?: boolean;
		onClearFilter?: () => void;
	} = $props();

	const filterLabels: Record<string, string> = {
		all: 'ทั้งหมด',
		pending: 'รอคิว / กำลังพิมพ์',
		printing: 'รอคิว / กำลังพิมพ์',
		active: 'รอคิว / กำลังพิมพ์',
		completed: 'พิมพ์สำเร็จ',
		failed: 'งานพิมพ์ผิดพลาด'
	};

	function jobRef(id: string): string {
		return `JOB-${id.slice(-4).toUpperCase()}`;
	}

	function jobStatusLabel(job: {
		status: string;
		queuePosition: number | null;
		error_message?: string | null;
	}): string {
		switch (job.status) {
			case 'processing':
				return 'เครื่องกำลังทำงานอยู่';
			case 'pending':
				return `ต่อคิว (ลำดับ ${job.queuePosition ?? '?'})`;
			case 'completed':
				return 'พิมพ์เสร็จเรียบร้อย';
			case 'failed':
				return job.error_message ?? 'เกิดข้อผิดพลาด';
			default:
				return job.status;
		}
	}

	function requesterLabel(job: {
		expand?: { user?: { name?: string; email?: string } };
		user: string;
	}): string {
		const u = job.expand?.user;
		if (u?.name) return u.name;
		if (u?.email) return u.email;
		return job.user;
	}
</script>

<section
	class="mb-8 rounded-xl border border-strong-app bg-surface transition-colors"
>
	<div class="flex flex-wrap items-center justify-between gap-2 border-b border-strong-app px-4 py-3.5 sm:px-6 sm:py-4">
		<div class="flex flex-wrap items-center gap-2.5">
			<Printer class="h-4 w-4 text-muted-app" strokeWidth={1.5} />
			<h2 class="text-sm font-medium tracking-[-0.01em] text-fg-app">คิวเครื่องพิมพ์</h2>
			<span class="text-xs tabular-nums text-muted-app">
				{jobs.length} รายการ
			</span>
			{#if drilldown && drilldown !== 'all'}
				<span aria-hidden="true" class="text-strong-app">·</span>
				<span class="text-xs font-medium text-accent">
					กรอง: {filterLabels[drilldown] || drilldown}
				</span>
			{/if}
		</div>
		{#if drilldown && drilldown !== 'all'}
			<button
				type="button"
				onclick={() => {
					drilldown = 'all';
					onClearFilter?.();
				}}
				class="text-xs font-medium text-accent hover:underline"
			>
				ล้างตัวกรองสถานะ
			</button>
		{/if}
	</div>
	<div class="max-h-[400px] overflow-auto">
		<table class="w-full min-w-[780px] text-sm">
			<thead
				class="sticky top-0 z-10 border-b border-strong-app bg-surface text-xs text-muted-app"
			>
				<tr>
					<th class="whitespace-nowrap px-4 py-3 text-left font-medium sm:px-6">รหัสงาน</th>
					<th class="px-4 py-3 text-left font-medium sm:px-6">ชื่อไฟล์เอกสาร</th>
					<th class="px-4 py-3 text-left font-medium sm:px-6">ผู้สั่งพิมพ์</th>
					<th class="whitespace-nowrap px-4 py-3 text-left font-medium sm:px-6">เครื่องพิมพ์</th>
					<th class="whitespace-nowrap px-4 py-3 text-left font-medium sm:px-6">Copy</th>
					<th class="whitespace-nowrap px-4 py-3 text-left font-medium sm:px-6">หน้า</th>
					<th class="whitespace-nowrap px-4 py-3 text-left font-medium sm:px-6">สถานะระบบ</th>
					<th class="whitespace-nowrap px-4 py-3 text-left font-medium sm:px-6">การจัดการคิว</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-app">
				{#if loading && jobs.length === 0}
					{#each [1, 2, 3] as _ (_)}
						<tr>
							<td class="px-4 py-3 sm:px-6 sm:py-4"><div class="h-4 w-16 rounded bg-elevated"></div></td>
							<td class="px-4 py-3 sm:px-6 sm:py-4"><div class="h-4 w-40 rounded bg-elevated"></div></td>
							<td class="px-4 py-3 sm:px-6 sm:py-4"><div class="h-4 w-28 rounded bg-elevated"></div></td>
							<td class="px-4 py-3 sm:px-6 sm:py-4"><div class="h-4 w-20 rounded bg-elevated"></div></td>
							<td class="px-4 py-3 sm:px-6 sm:py-4"><div class="h-4 w-8 rounded bg-elevated"></div></td>
							<td class="px-4 py-3 sm:px-6 sm:py-4"><div class="h-4 w-10 rounded bg-elevated"></div></td>
							<td class="px-4 py-3 sm:px-6 sm:py-4"><div class="h-5 w-20 rounded bg-elevated"></div></td>
							<td class="px-4 py-3 sm:px-6 sm:py-4"><div class="h-8 w-16 rounded-md bg-elevated"></div></td>
						</tr>
					{/each}
				{:else}
				{#each jobs as job (job.id)}
					<tr class="hover:bg-elevated transition-colors">
						<td class="whitespace-nowrap px-4 py-3 font-mono text-xs tabular-nums text-accent sm:px-6 sm:py-4">
							#{jobRef(job.id)}
						</td>
						<td class="px-4 py-3 font-medium text-fg-app sm:px-6 sm:py-4">
							{job.filename}
						</td>
						<td class="px-4 py-3 text-secondary-app sm:px-6 sm:py-4">
							{requesterLabel(job)}
							<p class="mt-1 text-xs text-muted-app">เพิ่มโดย: {job.expand?.created_by?.name || job.expand?.created_by?.email || job.created_by || '-'}<br />แก้ไขโดย: {job.expand?.updated_by?.name || job.expand?.updated_by?.email || job.updated_by || '-'}</p>
						</td>
						<td class="whitespace-nowrap px-4 py-3 text-secondary-app sm:px-6 sm:py-4">
							{job.printer_name}
						</td>
						<td class="whitespace-nowrap px-4 py-3 tabular-nums text-secondary-app sm:px-6 sm:py-4">
							{job.copies}
						</td>
						<td class="whitespace-nowrap px-4 py-3 tabular-nums text-secondary-app sm:px-6 sm:py-4">
							{job.pages}
						</td>
						<td class="px-4 py-3 sm:px-6 sm:py-4">
							<StatusBadge status={job.status} />
							{#if job.status === 'pending' || job.status === 'processing' || job.status === 'failed' || job.status === 'completed'}
								{@const label = jobStatusLabel(job)}
								{#if label}
									<p class="mt-1 text-xs text-muted-app">
										{label}
									</p>
								{/if}
							{/if}
						</td>
						<td class="whitespace-nowrap px-4 py-3 sm:px-6 sm:py-4">
							{#if job.status === 'processing'}
								<form method="POST" action="?/suspend" use:enhance>
									<input type="hidden" name="jobId" value={job.id} />
									<Button variant="danger" size="sm" type="submit">
										ระงับงาน
									</Button>
								</form>
							{:else if job.status === 'pending'}
								<form method="POST" action="?/remove" use:enhance>
									<input type="hidden" name="jobId" value={job.id} />
									<Button variant="danger" size="sm" type="submit">
										ลบคิว
									</Button>
								</form>
							{:else}
								<span class="text-xs text-muted-app">-</span>
							{/if}
						</td>
					</tr>
				{:else}
					<tr>
						<td
							colspan="8"
							class="px-6 py-8 text-center text-sm text-muted-app"
						>
							{drilldown && drilldown !== 'all'
								? 'ไม่พบงานพิมพ์ในสถานะที่เลือก'
								: 'ไม่มีงานพิมพ์ในคิว'}
						</td>
					</tr>
				{/each}
				{/if}
			</tbody>
		</table>
	</div>
</section>
