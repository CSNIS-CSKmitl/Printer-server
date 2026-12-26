<script lang="ts">
	import { LogOut, ShieldAlert } from "@lucide/svelte";

	let {
		email = "",
		roles = [],
		logoutAction = "/logout",
	}: {
		email?: string;
		roles?: string[];
		logoutAction?: string;
	} = $props();

	let displayRoles = $derived(
		Array.from(
			new Set(
				(Array.isArray(roles) ? roles : [])
					.map((r) => String(r || "").trim())
					.filter((r) => r && !/^0{10,}\d+$/.test(r)),
			),
		),
	);
</script>

<main class="grid min-h-[calc(100dvh-5rem)] place-items-center px-4 py-10 sm:px-5 sm:py-16">
	<section
		class="w-full max-w-lg rounded-2xl border border-danger/30 bg-surface p-5 text-center text-fg-app shadow-sm sm:p-8"
		role="alert"
	>
		<div
			class="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-danger/30 bg-danger/10 text-danger"
		>
			<ShieldAlert class="h-7 w-7" />
		</div>

		<h1 class="mt-5 text-2xl font-bold tracking-tight text-fg-app">
			Role ไม่ถูกต้อง
		</h1>

		<p class="mt-3 text-sm leading-relaxed text-muted-app">
			บัญชีของคุณมีเฉพาะบทบาทเสริม (<span class="font-mono text-fg-app">admin</span>,
			<span class="font-mono text-fg-app">head</span>,
			<span class="font-mono text-fg-app">csnis_member</span>,
			<span class="font-mono text-fg-app">reporter</span>,
			<span class="font-mono text-fg-app">head_csnis</span>)
			โดยไม่มีบทบาทหลัก (เช่น <span class="font-mono text-fg-app">students</span>,
			<span class="font-mono text-fg-app">teachers</span>,
			<span class="font-mono text-fg-app">staff</span>,
			<span class="font-mono text-fg-app">guests</span>) จึงไม่สามารถเข้าใช้งานระบบได้
		</p>

		<div class="mt-6 rounded-xl border border-strong-app bg-elevated/60 px-4 py-3 text-left text-xs">
			{#if email}
				<p class="break-all text-muted-app">
					บัญชี: <span class="font-mono font-semibold text-fg-app">{email}</span>
				</p>
			{/if}
			<div class="mt-2 flex flex-wrap items-center gap-1.5">
				<span class="text-muted-app">Role ปัจจุบัน:</span>
				{#if displayRoles.length > 0}
					{#each displayRoles as role}
						<span
							class="inline-flex items-center rounded-md border border-danger/30 bg-danger/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-danger"
						>
							{role}
						</span>
					{/each}
				{:else}
					<span class="font-mono text-muted-app">-</span>
				{/if}
			</div>
		</div>

		<p class="mt-4 text-xs text-muted-app">
			กรุณาติดต่อผู้ดูแลระบบเพื่อเพิ่มบทบาทหลัก (Base Role) ให้กับบัญชีของคุณ
		</p>

		<form method="POST" action={logoutAction} class="mt-6 flex justify-center">
			<button
				type="submit"
				class="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-strong-app bg-surface px-5 text-sm font-semibold text-fg-app transition hover:bg-elevated"
			>
				<LogOut class="h-4 w-4" /> ออกจากระบบ
			</button>
		</form>
	</section>
</main>
