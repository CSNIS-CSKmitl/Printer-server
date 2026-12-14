<script lang="ts">
	import { page } from "$app/state";
	import { AlertTriangle, ArrowLeft, Home, LogOut, RotateCw } from "@lucide/svelte";
	import { Button } from "$lib/components/ui";

	function retry() {
		window.location.reload();
	}

	function goBack() {
		if (window.history.length > 1) {
			window.history.back();
		} else {
			window.location.assign("/");
		}
	}
</script>

<div
	class="mx-auto flex min-h-[calc(100dvh-3.5rem)] max-w-md flex-col justify-center bg-background px-4 py-12 text-foreground"
>
	<div
		class="rounded-xl border border-border bg-card p-6 text-center text-card-foreground shadow-sm"
	>
		<div
			class="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive"
		>
			<AlertTriangle class="h-6 w-6" />
		</div>

		<h1 class="mb-2 text-xl font-semibold text-foreground">
			{page.status} — เกิดข้อผิดพลาด
		</h1>

		<p class="mb-4 text-sm text-muted-foreground">
			{page.error?.message || "ไม่สามารถดำเนินการตามคำขอของคุณได้"}
		</p>

		{#if page.error?.code || page.error?.requestId}
			<div
				class="mb-6 space-y-1 rounded-lg border border-border bg-muted px-3 py-2 text-left font-mono text-xs text-muted-foreground"
			>
				{#if page.error?.code}
					<div class="flex items-center justify-between gap-2">
						<span>Code</span>
						<span class="break-all text-foreground">{page.error.code}</span>
					</div>
				{/if}
				{#if page.error?.requestId}
					<div class="flex items-center justify-between gap-2">
						<span>Request ID</span>
						<span class="break-all text-foreground">{page.error.requestId}</span>
					</div>
				{/if}
			</div>
		{:else}
			<div class="mb-2"></div>
		{/if}

		<div class="space-y-3">
			<div class="grid grid-cols-2 gap-3">
				<Button onclick={retry} variant="primary" fullWidth>
					<RotateCw class="h-4 w-4" />
					ลองใหม่
				</Button>
				<Button onclick={goBack} variant="secondary" fullWidth>
					<ArrowLeft class="h-4 w-4" />
					ย้อนกลับ
				</Button>
			</div>

			<Button href="/" variant="secondary" fullWidth>
				<Home class="h-4 w-4" />
				กลับไปหน้าหลัก
			</Button>

			{#if page.data.user}
				<form action="/logout" method="POST" class="w-full">
					<Button variant="ghost" type="submit" fullWidth>
						<LogOut class="h-4 w-4" />
						ออกจากระบบ (Sign out)
					</Button>
				</form>
			{/if}
		</div>
	</div>
</div>
