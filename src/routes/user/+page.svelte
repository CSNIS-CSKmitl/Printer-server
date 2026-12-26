<script lang="ts">
	import { onMount } from "svelte";
	import { pbBrowser } from "#lib/pb/client";
	import { invalidateAll } from "$app/navigation";
	import { navigating } from "$app/state";
	import { toast } from "#lib/toast";
	import { AlertBanner, QuotaBar } from "#lib/components/ui";
	import { StagedPrintForm, UserJobsTable } from "#lib/components/Print-Com/user";
	import type { PageData, ActionData } from "./$types";

	let { data, form }: { data: PageData; form: ActionData } = $props();
	let isNavigating = $derived(Boolean(navigating.to));
	let lastToastedForm: ActionData | null = null;

	$effect(() => {
		if (form && form !== lastToastedForm && form.message) {
			lastToastedForm = form;
			if (form.ok) {
				toast.success(form.message);
			} else {
				toast.error(form.message);
			}
		}
	});

	onMount(() => {
		let unsubscribeJobs: (() => void) | null = null;
		let unsubscribeQuota: (() => void) | null = null;

		async function init() {
			try {
				const pb = pbBrowser();

				// Subscribe to print_jobs changes for the current user
				unsubscribeJobs = await pb
					.collection("print_jobs")
					.subscribe("*", (e) => {
						if (e.record.user === data.user?.id) {
							invalidateAll();
						}
					});

				// Subscribe to Quota changes for the current user
				if (data.user?.quota?.id) {
					unsubscribeQuota = await pb
						.collection("Quota")
						.subscribe(data.user.quota.id, () => {
							invalidateAll();
						});
				}
			} catch (err) {
				console.error("Failed to subscribe to realtime updates:", err);
			}
		}

		init();

		return () => {
			if (unsubscribeJobs) unsubscribeJobs();
			if (unsubscribeQuota) unsubscribeQuota();
		};
	});

	// Auto-refresh while there are active jobs in the queue
	$effect(() => {
		const hasActive = data.jobs?.some(
			(j) => j.status === "pending" || j.status === "processing"
		);
		if (hasActive) {
			const interval = setInterval(() => {
				invalidateAll();
			}, 2000);
			return () => clearInterval(interval);
		}
	});
</script>

<svelte:head>
	<title>พิมพ์เอกสารและตรวจสอบโควต้า · CS KMITL</title>
</svelte:head>

<div class="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
	<!-- Page Header -->
	<header class="border-b border-strong-app pb-5">
		<h1 class="text-2xl font-medium tracking-[-0.02em] text-fg-app sm:text-[28px]">
			อัปโหลดและจัดการคิวงานพิมพ์
		</h1>
		<p class="mt-1.5 text-sm text-secondary-app">
			ส่งเอกสารไปยังเครื่องพิมพ์ประจำภาควิชา และติดตามสถานะคิวงานพิมพ์แบบเรียลไทม์
		</p>
	</header>

	{#if form?.message}
		<AlertBanner
			variant={form.ok ? "success" : "error"}
			message={form.message}
		/>
	{/if}

	<!-- ── Quota summary ── -->
	<section class="border-b border-strong-app pb-6">
		<div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
			<div>
				<p class="text-xs text-muted-app">โควต้าคงเหลือ</p>
				<p class="mt-1 text-[28px] font-medium leading-none tracking-[-0.02em] text-fg-app tabular-nums sm:text-[32px]">
					{#if (data.user?.isUnlimited || ['000000000000002', '000000000000004', '000000000000005', '000000000000009'].includes(data.user?.user_type_id ?? ''))}
						<span class="text-xl font-medium text-accent">ไม่จำกัด</span>
					{:else}
						<span
							class={data.quota.remaining <= 0
								? "text-danger"
								: "text-fg-app"}
						>
							{data.quota.remaining}
						</span>
						<span class="ml-1 text-sm font-normal text-muted-app">/ {data.quota.total} หน้า</span>
					{/if}
				</p>
			</div>
			{#if (data.user?.isUnlimited || ['000000000000002', '000000000000004', '000000000000005', '000000000000009'].includes(data.user?.user_type_id ?? ''))}
				<div class="sm:text-right">
					<p class="text-xs text-muted-app tabular-nums">
						ใช้ไปแล้ว {data.quota.used} หน้า
					</p>
				</div>
			{:else if data.quota.total > 0}
				<div class="w-full sm:max-w-xs">
					<QuotaBar used={data.quota.used} total={data.quota.total} />
					<p class="mt-1.5 text-right text-xs text-muted-app tabular-nums">
						ใช้ไป {data.quota.used} หน้า ({Math.round(
							(data.quota.used / data.quota.total) * 100,
						)}%)
					</p>
				</div>
			{/if}
		</div>
	</section>

	<StagedPrintForm maxUploadBytes={data.maxUploadBytes} />

	<UserJobsTable jobs={data.jobs} loading={isNavigating} />
</div>
