<script module lang="ts">
	import type { UsersRecord } from "#lib/server/pocketbase";

	export interface UserWithQuota extends UsersRecord {
		quota: {
			userId: string;
			remaining: number;
			total: number;
			used: number;
			tierTotal: number;
		};
	}

	const UNLIMITED_USER_TYPE_IDS = [
		"000000000000002",
		"000000000000004",
		"000000000000005",
		"000000000000009",
	];
</script>

<script lang="ts">
	import { enhance } from "$app/forms";
	import { Plus, RefreshCw } from "@lucide/svelte";
	import { Button, QuotaBar } from "#lib/components/ui";

	let {
		user: u,
		selected,
		onToggle,
	}: {
		user: UserWithQuota;
		selected: boolean;
		onToggle: (id: string, checked: boolean) => void;
	} = $props();

	const quota = $derived(u.quota);
	const userTypeId = $derived(
		(Array.isArray(u.user_type)
			? u.user_type[0]
			: u.expand?.user_type?.id || u.user_type) ?? "",
	);
	const isUnlimited = $derived(UNLIMITED_USER_TYPE_IDS.includes(userTypeId));
	const roleLabel = $derived(
		Array.isArray(u.expand?.user_type)
			? u.expand.user_type.map((t) => t.type).join(", ")
			: (u.expand?.user_type?.type ?? "—"),
	);
</script>

<tr class="hover:bg-elevated transition-colors">
	<td class="px-4 py-3 sm:px-6 sm:py-4">
		<input
			type="checkbox"
			checked={selected}
			onchange={(e) => onToggle(u.id, e.currentTarget.checked)}
			aria-label={`เลือก ${u.name ?? u.email}`}
			class="h-4 w-4 rounded border-strong-app text-accent focus:ring-accent/40"
		/>
	</td>
	<td class="px-4 py-3 sm:px-6 sm:py-4">
		<div class="font-medium text-fg-app">
			{u.name ?? u.email}
		</div>
		<div
			class="mt-0.5 font-mono text-xs text-muted-app"
			title="PocketBase ID: {u.id}"
		>
			{u.email}
		</div>
	</td>
	<td class="whitespace-nowrap px-4 py-3 text-secondary-app sm:px-6 sm:py-4">
		{roleLabel}
	</td>
	<td class="whitespace-nowrap px-4 py-3 tabular-nums text-secondary-app sm:px-6 sm:py-4">
		{#if isUnlimited}
			ไม่จำกัด
		{:else}
			{quota.tierTotal} หน้า / เทอม
		{/if}
	</td>
	<td class="px-4 py-3 sm:px-6 sm:py-4">
		{#if isUnlimited}
			<div class="text-sm font-medium tabular-nums text-fg-app">
				<span class="text-accent">ไม่จำกัด</span>
				<span class="text-muted-app"> (ใช้ไป {quota.used} หน้า)</span>
			</div>
		{:else}
			<div class="text-sm font-medium tabular-nums text-fg-app">
				<span class={quota.remaining <= 0 ? "text-danger" : ""}>
					{quota.used}
				</span>
				<span class="text-muted-app"> / {quota.total} หน้า</span>
			</div>
			<div class="mt-1.5 w-40">
				<QuotaBar used={quota.used} total={quota.total} />
			</div>
		{/if}
	</td>
	<td class="whitespace-nowrap px-4 py-3 sm:px-6 sm:py-4">
		<div class="flex items-center gap-2">
			<form
				method="POST"
				action="?/adjustQuota"
				use:enhance
				class="flex items-center gap-1"
			>
				<input type="hidden" name="userId" value={u.id} />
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
						title="จำนวนหน้าที่ต้องการเพิ่ม"
						class="w-24 rounded-md border border-strong-app bg-surface py-2 pl-7 pr-2 text-xs font-mono text-fg-app placeholder:text-muted-app focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
					/>
				</div>
				<Button variant="primary" size="sm" type="submit">
					เพิ่ม
				</Button>
			</form>
			<form method="POST" action="?/resetQuota" use:enhance>
				<input type="hidden" name="userId" value={u.id} />
				<Button variant="secondary" size="sm" type="submit">
					<RefreshCw class="h-3 w-3" />
					รีเซ็ต
				</Button>
			</form>
		</div>
	</td>
</tr>
