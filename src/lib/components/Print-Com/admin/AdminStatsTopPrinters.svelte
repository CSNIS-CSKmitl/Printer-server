<script lang="ts">
	import { Users } from "@lucide/svelte";
	import type { calculatePrintStats } from "#lib/print-stats";

	type ComputedStats = ReturnType<typeof calculatePrintStats>;

	let { computed }: { computed: ComputedStats } = $props();
</script>

<div class="rounded-xl border border-strong-app bg-surface p-4 sm:p-5 lg:col-span-6">
	<div class="mb-3 flex items-center justify-between gap-3">
		<div>
			<h2 class="text-sm font-medium tracking-[-0.01em] text-fg-app">ผู้ใช้ที่พิมพ์มากที่สุด</h2>
			<p class="text-xs text-muted-app">เรียงตามจำนวนหน้าที่พิมพ์สำเร็จสะสม</p>
		</div>
		<Users class="h-4 w-4 text-muted-app" strokeWidth={1.5} aria-hidden="true" />
	</div>
	{#if computed.topPrinters.length > 0}
		<div class="overflow-x-auto">
			<table class="w-full min-w-[440px] text-left text-sm">
				<thead class="border-b border-strong-app text-xs text-muted-app">
					<tr>
						<th class="px-2 py-2 font-medium">อันดับ</th>
						<th class="px-2 py-2 font-medium">ผู้ใช้</th>
						<th class="px-2 py-2 text-right font-medium">งาน</th>
						<th class="px-2 py-2 text-right font-medium">หน้า</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-app">
					{#each computed.topPrinters as printer, index (printer.userId)}
						<tr>
							<td class="px-2 py-2 font-mono text-xs tabular-nums text-muted-app">{index + 1}</td>
							<td class="px-2 py-2">
								<div class="font-medium text-fg-app">{printer.name}</div>
								<div class="text-xs text-muted-app">{printer.email}</div>
							</td>
							<td class="px-2 py-2 text-right tabular-nums text-secondary-app">
								{printer.jobs.toLocaleString()}
							</td>
							<td class="px-2 py-2 text-right font-medium tabular-nums text-fg-app">
								{printer.pages.toLocaleString()}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else}
		<p class="py-8 text-center text-sm text-muted-app">
			ยังไม่มีงานพิมพ์ที่สำเร็จในช่วงเวลานี้
		</p>
	{/if}
</div>
