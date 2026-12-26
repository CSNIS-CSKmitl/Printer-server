<script lang="ts">
	import { enhance } from "$app/forms";
	import { Plus, RefreshCw, X } from "@lucide/svelte";
	import { Button } from "#lib/components/ui";

	let {
		totalFiltered,
		selectedIds,
		onClearSelection,
		clearOnSuccess,
	}: {
		totalFiltered: number;
		selectedIds: Set<string>;
		onClearSelection: () => void;
		clearOnSuccess: () => ({
			result,
			update,
		}: {
			result: { type: string };
			update: () => Promise<void>;
		}) => Promise<void>;
	} = $props();
</script>

<div
	class="flex flex-wrap items-center gap-3 border-b border-app bg-elevated/50 px-4 py-3 sm:px-6"
>
	<span class="text-sm text-secondary-app">
		{#if selectedIds.size === 0}
			ยังไม่ได้เลือกผู้ใช้ — ติ๊ก checkbox เพื่อทำ bulk action
		{:else if selectedIds.size === totalFiltered}
			เลือกทั้งหมด {selectedIds.size} คน
		{:else}
			เลือก {selectedIds.size} จาก {totalFiltered} คน
		{/if}
	</span>

	<div class="flex flex-wrap items-center gap-2 sm:ml-auto">
		<form
			method="POST"
			action="?/bulkAdjustQuota"
			use:enhance={clearOnSuccess}
			class="flex items-center gap-1"
		>
			{#each [...selectedIds] as id (id)}
				<input type="hidden" name="userIds" value={id} />
			{/each}
			<div class="relative">
				<Plus
					class="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-app"
				/>
				<input
					type="number"
					name="delta"
					min="1"
					step="1"
					required
					placeholder="จำนวน"
					title="จำนวนหน้าที่จะเพิ่ม"
					class="w-24 rounded-md border border-strong-app bg-surface py-2 pl-7 pr-2 text-xs font-mono text-fg-app placeholder:text-muted-app focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
				/>
			</div>
			<Button
				variant="primary"
				size="sm"
				type="submit"
				disabled={selectedIds.size === 0}
			>
				เพิ่ม (ที่เลือก)
			</Button>
		</form>

		<form
			method="POST"
			action="?/bulkResetQuota"
			use:enhance={clearOnSuccess}
		>
			{#each [...selectedIds] as id (id)}
				<input type="hidden" name="userIds" value={id} />
			{/each}
			<Button
				variant="secondary"
				size="sm"
				type="submit"
				disabled={selectedIds.size === 0}
			>
				<RefreshCw class="h-3 w-3" />
				รีเซ็ต (ที่เลือก)
			</Button>
		</form>

		<Button
			variant="ghost"
			size="sm"
			onclick={onClearSelection}
			disabled={selectedIds.size === 0}
		>
			<X class="h-3 w-3" />
			ล้างการเลือก
		</Button>
	</div>
</div>
