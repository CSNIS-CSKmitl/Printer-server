<script lang="ts">
	import { page } from "$app/state";
	import {
		Printer,
		Upload,
		ShieldCheck,
		LogOut,
		LogIn,
		Menu,
		X,
		Megaphone,
	} from "@lucide/svelte";

	import { Discord } from "#lib/components/icons";
	import DiscordModal from "./DiscordModal.svelte";

	let { onAnnouncement }: { onAnnouncement: () => void } = $props();
	let user = $derived(page.data.user);
	let discordLink = $derived(
		page.data.discordLink || "https://discord.gg/y8RdYEStQk"
	);
	let discordModalOpen = $state(false);

	const isSuperAdmin = $derived(Boolean(user?.isAdmin || user?.role === "superadmin" || user?.role === "super_admin" || user?.role === "head"));
	const isTeacher = $derived(Boolean(user?.isUnlimited || user?.role === "teachers"));
	const canPrintTeacher = $derived(isTeacher || isSuperAdmin);

	const links = $derived([
		...(canPrintTeacher
			? [
					{ href: "/user", label: "พิมพ์ (ทั่วไป)", icon: Upload, exact: true },
					{ href: "/user/teacher", label: "พิมพ์ (อาจารย์)", icon: Printer },
			  ]
			: user
			? [{ href: "/user", label: "พิมพ์ (ทั่วไป)", icon: Upload }]
			: []),
		...(isSuperAdmin
			? [{ href: "/admin", label: "แผงควบคุม", icon: ShieldCheck }]
			: []),
	]);

	// Mobile menu state — separate from the desktop nav so the hamburger
	// can collapse everything into a sheet on small screens. The menu
	// auto-closes on route change so we don't have a stale open sheet
	// when the user navigates.
	let mobileOpen = $state(false);

	$effect(() => {
		// Re-run when the pathname changes — reading `page.url.pathname`
		// inside the effect registers it as a reactive dependency.
		page.url.pathname;
		mobileOpen = false;
	});
</script>

<header
	class="sticky top-0 z-30 border-b border-strong-app bg-app transition-colors duration-150"
>
	<div
		class="mx-auto flex h-14 max-w-[1400px] items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6"
	>
		<a
			href="/"
			class="flex min-w-0 items-center gap-2.5 text-sm tracking-[-0.01em] text-fg-app"
		>
			<img src="/logocs.png" alt="CS KMITL Logo" class="h-7 w-7 shrink-0 object-contain" />
			<div class="flex min-w-0 flex-col">
				<span class="truncate font-medium leading-none">Print Server</span>
				<span
					class="mt-0.5 hidden truncate text-[11px] font-normal leading-none text-muted-app sm:block"
				>
					พบปัญหาติดต่อที่ Discord Support Server
				</span>
			</div>
			<!-- Brand suffix only shows from sm up — keeps the row from
			     getting crowded on phones where every pixel counts. -->
		</a>

			<button
				type="button"
				class="ml-auto inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-strong-app bg-surface px-2.5 text-xs font-medium text-secondary-app transition-colors hover:bg-elevated hover:text-fg-app focus-visible:outline-2 focus-visible:outline-accent sm:px-3"
				aria-label="เปิดประกาศ"
				aria-haspopup="dialog"
				onclick={onAnnouncement}
			>
				<Megaphone aria-hidden="true" class="size-3.5 shrink-0" strokeWidth={1.5} />
				<span class="hidden sm:inline">ประกาศ</span>
			</button>
		<!-- Desktop nav — hidden below lg where the hamburger takes over. -->
		<nav class="hidden items-center gap-1 lg:flex">
			{#if user}
				<button
					type="button"
					onclick={() => (discordModalOpen = true)}
					class="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-secondary-app transition-colors hover:bg-elevated hover:text-fg-app"
					title="Discord Support Server"
				>
					<Discord class="h-3.5 w-3.5 text-[#5865F2]" />
					<span>Support</span>
				</button>
			{/if}

			{#each links as link (link.href)}
				{@const active = link.exact ? page.url.pathname === link.href : page.url.pathname.startsWith(link.href)}
				<a
					href={link.href}
					class="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-[13px] font-medium transition-colors {active
						? 'bg-elevated text-fg-app'
						: 'text-secondary-app hover:bg-elevated hover:text-fg-app'}"
				>
					<link.icon
						class="h-4 w-4 shrink-0 {active ? 'text-accent' : 'text-muted-app'}"
						strokeWidth={1.5}
					/>
					{link.label}
				</a>
			{/each}

			<div class="ml-2 flex items-center gap-2 border-l border-strong-app pl-3">
				{#if user}
					<form action="/logout" method="POST">
						<button
							type="submit"
							class="inline-flex h-9 items-center gap-1.5 rounded-lg border border-strong-app bg-surface px-3 text-xs font-medium text-secondary-app transition-colors hover:bg-elevated hover:text-fg-app"
							title={user.email}
						>
							<LogOut class="h-3.5 w-3.5" strokeWidth={1.5} />
							<span class="hidden xl:inline">Sign out</span>
						</button>
					</form>
				{:else}
					<a
						href="/login"
						class="inline-flex h-9 items-center gap-1.5 rounded-lg border border-strong-app bg-surface px-3 text-xs font-medium text-secondary-app transition-colors hover:bg-elevated hover:text-fg-app"
					>
						<LogIn class="h-3.5 w-3.5" strokeWidth={1.5} />
						<span class="hidden xl:inline">Sign in</span>
					</a>
				{/if}
			</div>
		</nav>

		<!-- Mobile controls — hamburger + always-visible auth button so
		     the user is never trapped without a sign-out. -->
		<div class="flex items-center gap-2 lg:hidden">
			{#if user}
				<form action="/logout" method="POST">
					<button
						type="submit"
						aria-label="Sign out"
						title={user.email}
						class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-app bg-surface text-secondary-app transition-colors duration-200 hover:border-strong-app hover:text-fg-app"
					>
						<LogOut class="h-3.5 w-3.5" />
					</button>
				</form>
			{:else}
				<a
					href="/login"
					aria-label="Sign in"
					class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-app bg-surface text-secondary-app transition-colors duration-200 hover:border-strong-app hover:text-fg-app"
				>
					<LogIn class="h-3.5 w-3.5" />
				</a>
			{/if}
			<button
				type="button"
				aria-label={mobileOpen ? "Close menu" : "Open menu"}
				aria-expanded={mobileOpen}
				onclick={() => (mobileOpen = !mobileOpen)}
				class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-app bg-surface text-secondary-app transition-colors duration-200 hover:border-strong-app hover:text-fg-app"
			>
				{#if mobileOpen}
					<X class="h-4 w-4" />
				{:else}
					<Menu class="h-4 w-4" />
				{/if}
			</button>
		</div>
	</div>

	<!-- Mobile sheet. Dropdown rather than full-screen overlay — keeps
	     it cheap and in keeping with the rest of the UI's tone. The
	     svelte:window click-outside handler closes it when the user
	     taps anywhere else. -->
	{#if mobileOpen}
		<div class="border-t border-app bg-surface lg:hidden">
			<nav
				class="mx-auto flex max-w-[1400px] flex-col gap-1 px-4 py-3 sm:px-6"
			>
				{#if user}
					<button
						type="button"
						onclick={() => {
							mobileOpen = false;
							discordModalOpen = true;
						}}
						class="inline-flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-medium text-secondary-app transition-colors hover:bg-elevated hover:text-fg-app"
					>
						<Discord class="h-4 w-4 text-[#5865F2]" />
						<span>Support Server</span>
					</button>
				{/if}

				{#each links as link (link.href)}
					{@const active = link.exact ? page.url.pathname === link.href : page.url.pathname.startsWith(link.href)}
					<a
						href={link.href}
						class="inline-flex min-h-11 items-center gap-2.5 rounded-lg px-3 text-sm font-medium transition-colors {active
							? 'bg-elevated text-fg-app'
							: 'text-secondary-app hover:bg-elevated hover:text-fg-app'}"
					>
						<link.icon
							class="h-4 w-4 {active ? 'text-accent' : 'text-muted-app'}"
							strokeWidth={1.5}
						/>
						{link.label}
					</a>
				{:else}
					<p class="px-3 py-4 text-center text-xs text-muted-app">
						Sign in to access Request and Status.
					</p>
				{/each}
				{#if user}
					<p
						class="mt-2 truncate border-t border-app pt-2 font-mono text-[11px] text-muted-app"
					>
						{user.email}
					</p>
				{/if}
			</nav>
		</div>
	{/if}
</header>

<DiscordModal
	open={discordModalOpen}
	link={discordLink}
	onclose={() => (discordModalOpen = false)}
/>

<svelte:window
	onpointerdown={(e) => {
		if (!mobileOpen) return;
		const target = e.target as HTMLElement | null;
		if (target?.closest("header")) return;
		mobileOpen = false;
	}}
/>
