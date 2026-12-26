<script lang="ts">
	import { enhance } from "$app/forms";
	import { Upload, X } from "@lucide/svelte";
	import { Button, StatusBadge } from "#lib/components/ui";
	import type { PrintJobsRecord } from "#lib/server/pocketbase";

	let {
		jobs,
		loading = false,
	}: {
		jobs: Array<
			PrintJobsRecord & {
				queueAhead: number | null;
				etaMinutes: number | null;
			}
		>;
		loading?: boolean;
	} = $props();

	function jobStatusSub(job: {
		status: string;
		queueAhead: number | null;
		etaMinutes: number | null;
		error_message?: string | null;
	}): string {
		switch (job.status) {
			case "processing":
				return "เครื่องกำลังทำงานอยู่";
			case "pending": {
				const ahead = job.queueAhead ?? 0;
				const eta = job.etaMinutes ?? ahead * 2;
				return ahead === 0
					? "กำลังจะเริ่มพิมพ์ในอีกสักครู่"
					: `รออีก ${ahead} คิว (ประมาณ ${eta} นาที)`;
			}
			case "completed":
				return "พิมพ์เสร็จเรียบร้อย";
			case "failed":
				return job.error_message ?? "เกิดข้อผิดพลาด";
			default:
				return "";
		}
	}
</script>

<section class="rounded-xl border border-strong-app bg-surface transition-colors">
	<div class="max-h-[420px] overflow-auto">
		<div class="flex items-center justify-between gap-2 border-b border-strong-app px-4 py-3.5 sm:px-6 sm:py-4">
			<div class="flex items-center gap-2">
				<Upload class="h-4 w-4 text-muted-app" strokeWidth={1.5} />
				<h2 class="text-sm font-medium tracking-[-0.01em] text-fg-app">
					งานพิมพ์ของคุณ
				</h2>
			</div>
			<span class="text-xs text-muted-app tabular-nums">{jobs.length} รายการ</span>
		</div>
		<div class="overflow-x-auto">
			{#if loading && jobs.length === 0}
				<div class="divide-y divide-app px-6 py-2" aria-busy="true" aria-label="กำลังโหลดรายการงานพิมพ์">
					{#each [1, 2, 3] as _ (_)}
						<div class="flex items-center justify-between gap-4 py-4">
							<div class="space-y-2 flex-1">
								<div class="h-4 w-48 rounded bg-elevated"></div>
								<div class="h-3 w-32 rounded bg-elevated"></div>
							</div>
							<div class="h-4 w-16 rounded bg-elevated"></div>
							<div class="h-5 w-20 rounded bg-elevated"></div>
							<div class="h-8 w-24 rounded-md bg-elevated"></div>
						</div>
					{/each}
				</div>
			{:else if jobs.length === 0}
				<div class="px-6 py-12 text-center">
					<Upload class="mx-auto mb-3 h-6 w-6 text-muted-app" strokeWidth={1.5} />
					<p class="text-sm text-muted-app">ยังไม่มีงานพิมพ์</p>
				</div>
			{:else}
				<table class="w-full min-w-[600px] text-sm">
					<thead
						class="border-b border-strong-app text-xs text-muted-app"
					>
						<tr>
							<th class="px-4 py-3 text-left font-medium sm:px-6"
								>ชื่อเอกสาร</th
							>
							<th class="whitespace-nowrap px-4 py-3 text-left font-medium sm:px-6"
								>เครื่องพิมพ์</th
							>
							<th class="whitespace-nowrap px-4 py-3 text-left font-medium sm:px-6"
								>ความยาว</th
							>
							<th class="whitespace-nowrap px-4 py-3 text-left font-medium sm:px-6"
								>สถานะ / ลำดับคิว</th
							>
							<th class="whitespace-nowrap px-4 py-3 text-left font-medium sm:px-6"
								>การจัดการ</th
							>
						</tr>
					</thead>
					<tbody class="divide-y divide-app">
						{#each jobs as job (job.id)}
							{@const sub = jobStatusSub(job)}
							<tr class="hover:bg-elevated transition-colors">
								<td class="px-4 py-3 font-medium text-fg-app sm:px-6 sm:py-4">
									{job.filename}
								</td>
								<td class="whitespace-nowrap px-4 py-3 text-secondary-app sm:px-6 sm:py-4">
									{job.printer_name}
								</td>
								<td class="whitespace-nowrap px-4 py-3 tabular-nums text-secondary-app sm:px-6 sm:py-4">
									{job.pages} หน้า
								</td>
								<td class="px-4 py-3 sm:px-6 sm:py-4">
									<StatusBadge status={job.status} />
									{#if sub}
										<p class="mt-1 text-xs text-muted-app">
											{sub}
										</p>
									{/if}
								</td>
								<td class="whitespace-nowrap px-4 py-3 sm:px-6 sm:py-4">
									{#if job.status === "pending" || job.status === "processing"}
										<form
											method="POST"
											action="?/cancel"
											use:enhance
										>
											<input
												type="hidden"
												name="jobId"
												value={job.id}
											/>
											<Button
												variant="danger"
												size="sm"
												type="submit"
											>
												<X class="h-3 w-3" />
												ยกเลิกงานพิมพ์
											</Button>
										</form>
									{:else}
										<span class="text-xs text-muted-app"
											>-</span
										>
									{/if}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			{/if}
		</div>
	</div>
</section>
