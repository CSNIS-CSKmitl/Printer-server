<script lang="ts">
	import { Search, Users } from "@lucide/svelte";
	import UserQuotasBulkBar from "./UserQuotasBulkBar.svelte";
	import UserQuotaRow, { type UserWithQuota } from "./UserQuotaRow.svelte";

	let { users, loading = false }: { users: UserWithQuota[]; loading?: boolean } =
		$props();

	// Local search state for the user-quotas table — client-side filter
	let query = $state("");

	// Sorting state
	type SortKey = "user" | "role";
	type SortOrder = "asc" | "desc";
	let sortKey = $state<SortKey>("user");
	let sortOrder = $state<SortOrder>("asc");

	function setSort(key: SortKey) {
		if (sortKey === key) {
			sortOrder = sortOrder === "asc" ? "desc" : "asc";
		} else {
			sortKey = key;
			sortOrder = "asc";
		}
	}

	// Bulk-selection state for the user-quotas table.
	let selectedIds = $state(new Set<string>());

	// Ref to the header "select all" checkbox
	let selectAllEl: HTMLInputElement | null = null;

	function toggleOne(id: string, checked: boolean): void {
		const next = new Set(selectedIds);
		if (checked) next.add(id);
		else next.delete(id);
		selectedIds = next;
	}

	function toggleAll(checked: boolean): void {
		selectedIds = checked
			? new Set(filteredUsers.map((u) => u.id))
			: new Set();
	}

	function clearSelection(): void {
		selectedIds = new Set();
	}

	/**
	 * use:enhance callback shared by both bulk-action forms.
	 */
	function clearOnSuccess() {
		return async ({
			result,
			update,
		}: {
			result: { type: string };
			update: () => Promise<void>;
		}) => {
			await update();
			if (result.type === "success") selectedIds = new Set();
		};
	}

	function getUserTypeText(u: UserWithQuota): string {
		return Array.isArray(u.expand?.user_type)
			? u.expand.user_type.map((t) => t.type).join(", ")
			: (u.expand?.user_type?.type ?? "");
	}

	$effect(() => {
		if (!selectAllEl) return;
		const total = filteredUsers.length;
		const sel = selectedIds.size;
		selectAllEl.indeterminate = sel > 0 && sel < total;
	});

	let filteredUsers = $derived.by(() => {
		const q = query.trim().toLowerCase();
		let result = q
			? users.filter((u) => {
					return (
						(u.name ?? "").toLowerCase().includes(q) ||
						u.email.toLowerCase().includes(q) ||
						(u.role ?? "").toLowerCase().includes(q) ||
						u.id.toLowerCase().includes(q) ||
						(u.username ?? "").toLowerCase().includes(q) ||
						getUserTypeText(u).toLowerCase().includes(q)
					);
			  })
			: [...users];

		// Sort client-side
		result.sort((a, b) => {
			let valA = "";
			let valB = "";

			if (sortKey === "user") {
				valA = a.email.toLowerCase();
				valB = b.email.toLowerCase();
			} else if (sortKey === "role") {
				valA = getUserTypeText(a).toLowerCase();
				valB = getUserTypeText(b).toLowerCase();
			}

			if (valA < valB) return sortOrder === "asc" ? -1 : 1;
			if (valA > valB) return sortOrder === "asc" ? 1 : -1;
			return 0;
		});

		return result;
	});
</script>

<section
	class="rounded-xl border border-strong-app bg-surface transition-colors"
>
	<div class="flex items-center justify-between gap-2 border-b border-strong-app px-4 py-3.5 sm:px-6 sm:py-4">
		<div class="flex items-center gap-2">
			<Users class="h-4 w-4 text-muted-app" strokeWidth={1.5} />
			<h2 class="text-sm font-medium tracking-[-0.01em] text-fg-app">
				โควต้าพิมพ์
			</h2>
		</div>
		<span class="text-xs tabular-nums text-muted-app">{filteredUsers.length} บัญชี</span>
	</div>

	<div class="border-b border-app px-4 py-3 sm:px-6">
		<div class="relative">
			<Search
				class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-app"
			/>
			<input
				type="search"
				bind:value={query}
				placeholder="ค้นหาด้วยชื่อ, อีเมล ..."
				class="w-full rounded-md border border-app bg-elevated py-2 pl-10 pr-3 text-sm text-fg-app placeholder:text-muted-app transition-colors focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/40"
			/>
		</div>
	</div>

	{#if filteredUsers.length > 0}
		<UserQuotasBulkBar
			totalFiltered={filteredUsers.length}
			{selectedIds}
			onClearSelection={clearSelection}
			{clearOnSuccess}
		/>
	{/if}

	<div class="max-h-[600px] overflow-auto">
		<table class="w-full min-w-[760px] text-sm">
			<thead
				class="sticky top-0 z-10 border-b border-strong-app bg-surface text-xs text-muted-app"
			>
				<tr>
					<th class="w-10 px-4 py-3 text-left font-medium sm:px-6">
						<input
							type="checkbox"
							bind:this={selectAllEl}
							checked={filteredUsers.length > 0 &&
								selectedIds.size === filteredUsers.length}
							onchange={(e) => toggleAll(e.currentTarget.checked)}
							aria-label="เลือกผู้ใช้ทั้งหมด"
							class="h-4 w-4 rounded border-strong-app text-accent focus:ring-accent/40"
						/>
					</th>
					<th class="whitespace-nowrap px-4 py-3 text-left font-medium sm:px-6">
						<button
							type="button"
							onclick={() => setSort("user")}
							class="flex items-center gap-1 hover:text-fg-app font-medium"
						>
							พนักงาน (อีเมล)
							{#if sortKey === "user"}
								<span class="text-xs">{sortOrder === "asc" ? "▲" : "▼"}</span>
							{/if}
						</button>
					</th>
					<th class="whitespace-nowrap px-4 py-3 text-left font-medium sm:px-6">
						<button
							type="button"
							onclick={() => setSort("role")}
							class="flex items-center gap-1 hover:text-fg-app font-medium"
						>
							ยศ
							{#if sortKey === "role"}
								<span class="text-xs">{sortOrder === "asc" ? "▲" : "▼"}</span>
							{/if}
						</button>
					</th>
					<th class="whitespace-nowrap px-4 py-3 text-left font-medium sm:px-6">สิทธิ์หลัก</th>
					<th class="whitespace-nowrap px-4 py-3 text-left font-medium sm:px-6">โควต้าที่ใช้ไป</th>
					<th class="whitespace-nowrap px-4 py-3 text-left font-medium sm:px-6"
						>เครื่องมือจัดการโควต้า</th
					>
				</tr>
			</thead>
			<tbody class="divide-y divide-app">
				{#if loading && users.length === 0}
					{#each [1, 2, 3, 4] as _ (_)}
						<tr>
							<td class="px-4 py-3 sm:px-6 sm:py-4"><div class="h-4 w-4 rounded bg-elevated"></div></td>
							<td class="space-y-1.5 px-4 py-3 sm:px-6 sm:py-4">
								<div class="h-4 w-32 rounded bg-elevated"></div>
								<div class="h-3 w-44 rounded bg-elevated"></div>
							</td>
							<td class="px-4 py-3 sm:px-6 sm:py-4"><div class="h-4 w-16 rounded bg-elevated"></div></td>
							<td class="px-4 py-3 sm:px-6 sm:py-4"><div class="h-4 w-24 rounded bg-elevated"></div></td>
							<td class="px-4 py-3 sm:px-6 sm:py-4"><div class="h-4 w-36 rounded bg-elevated"></div></td>
							<td class="px-4 py-3 sm:px-6 sm:py-4"><div class="h-8 w-44 rounded bg-elevated"></div></td>
						</tr>
					{/each}
				{:else}
					{#each filteredUsers as u (u.id)}
						<UserQuotaRow
							user={u}
							selected={selectedIds.has(u.id)}
							onToggle={toggleOne}
						/>
					{:else}
						<tr>
							<td
								colspan="6"
								class="px-6 py-8 text-center text-sm text-muted-app"
							>
								ไม่พบพนักงานที่ตรงกับคำค้น
							</td>
						</tr>
					{/each}
				{/if}
			</tbody>
		</table>
	</div>
</section>
