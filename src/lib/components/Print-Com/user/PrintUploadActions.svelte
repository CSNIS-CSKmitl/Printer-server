<script lang="ts">
	import { Upload } from "@lucide/svelte";
	import { Button } from "#lib/components/ui";

	let {
		submitting,
		uploadProgress,
		isProcessing,
		copies,
		onClear,
		onConfirm,
	}: {
		submitting: boolean;
		uploadProgress: number;
		isProcessing: boolean;
		copies: number;
		onClear: () => void;
		onConfirm: () => void;
	} = $props();
</script>

{#if submitting}
	<div class="mt-6 border-t border-strong-app pt-5">
		<div class="flex items-center justify-between text-xs mb-2">
			<span class="font-medium text-fg-app flex items-center gap-2">
				{#if isProcessing}
					<span class="relative flex h-2 w-2">
						<span
							class="absolute inline-flex h-full w-full rounded-full bg-accent opacity-75"
						></span>
						<span
							class="relative inline-flex rounded-full h-2 w-2 bg-accent"
						></span>
					</span>
					กำลังประมวลผลไฟล์และจัดทำคิวพิมพ์...
				{:else}
					<Upload class="h-3.5 w-3.5 text-accent" />
					กำลังอัปโหลดไฟล์...
				{/if}
			</span>
			<span class="font-mono tabular-nums text-muted-app">{uploadProgress}%</span>
		</div>
		<div class="h-1.5 w-full overflow-hidden rounded-full bg-elevated">
			<div
				class="h-full rounded-full bg-accent transition-[width] duration-200 ease-out"
				style="width: {uploadProgress}%"
			></div>
		</div>
		<p class="mt-2 text-center text-xs text-muted-app">
			{#if isProcessing}
				กรุณารอสักครู่
				ระบบกำลังคำนวณจำนวนหน้าและส่งเข้าเครื่องพิมพ์
			{:else}
				อย่าเพิ่งปิดหน้าต่างนี้จนกว่าการอัปโหลดจะเสร็จสิ้น
			{/if}
		</p>
	</div>
{:else}
	<div class="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
		<Button
			variant="ghost"
			size="md"
			type="button"
			class="w-full sm:w-auto"
			onclick={onClear}
			disabled={submitting}
		>
			ยกเลิก
		</Button>
		<Button
			variant="primary"
			size="md"
			type="button"
			class="w-full sm:w-auto"
			onclick={onConfirm}
			disabled={submitting || copies < 1}
		>
			ยืนยันพิมพ์
		</Button>
	</div>
{/if}
