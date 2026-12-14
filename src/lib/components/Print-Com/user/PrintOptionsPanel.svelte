<script lang="ts">
	import {
		BookOpen,
		Check,
		FileText,
		Minus,
		NotebookPen,
		Plus,
		Printer,
		X,
	} from "@lucide/svelte";
	import PrintUploadActions from "./PrintUploadActions.svelte";

	type SidesOption =
		| "one-sided"
		| "two-sided-long-edge"
		| "two-sided-short-edge";

	let {
		selectedFile,
		pagesPerSheet = $bindable<1 | 2 | 4>(1),
		sides = $bindable<SidesOption>("one-sided"),
		color = $bindable<"color" | "mono">("color"),
		copies = $bindable(1),
		submitting,
		uploadProgress,
		isProcessing,
		formatFileSize,
		onClear,
		onConfirm,
	}: {
		selectedFile: File;
		pagesPerSheet?: 1 | 2 | 4;
		sides?: SidesOption;
		color?: "color" | "mono";
		copies?: number;
		submitting: boolean;
		uploadProgress: number;
		isProcessing: boolean;
		formatFileSize: (bytes: number) => string;
		onClear: () => void;
		onConfirm: () => void;
	} = $props();

	const oneUpActive = $derived(pagesPerSheet === 1);
	const twoUpActive = $derived(pagesPerSheet === 2);
	const fourUpActive = $derived(pagesPerSheet === 4);
	const oneSidedActive = $derived(sides === "one-sided");
	const longEdgeActive = $derived(sides === "two-sided-long-edge");
	const shortEdgeActive = $derived(sides === "two-sided-short-edge");
	const colorActive = $derived(color === "color");
	const monoActive = $derived(color === "mono");

	function bumpCopies(delta: number): void {
		copies = Math.min(99, Math.max(1, copies + delta));
	}
</script>

<div class="rounded-md border border-strong-app bg-surface p-6 transition-colors">
	<!-- File header -->
	<div class="flex items-start justify-between gap-4 border-b border-app pb-4">
		<div class="flex items-start gap-3 min-w-0">
			<div
				class="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent-soft text-accent"
			>
				<FileText class="h-5 w-5" />
			</div>
			<div class="min-w-0">
				<p class="truncate text-sm font-medium text-fg-app">
					{selectedFile.name}
				</p>
				<p class="mt-0.5 text-xs text-muted-app">
					{formatFileSize(selectedFile.size)} · {selectedFile.type || "ไม่ทราบชนิด"}
				</p>
			</div>
		</div>
		<button
			type="button"
			onclick={onClear}
			disabled={submitting}
			class="rounded-md p-1 text-muted-app hover:bg-elevated hover:text-fg-app disabled:opacity-50"
			title="ยกเลิก"
			aria-label="ยกเลิกการเลือกไฟล์"
		>
			<X class="h-4 w-4" />
		</button>
	</div>

	<!-- Page layout toggle -->
	<div class="mt-5">
		<p class="text-sm text-fg-app">จัดหน้า</p>
		<div class="mt-2 grid grid-cols-3 gap-3">
			<button
				type="button"
				onclick={() => (pagesPerSheet = 1)}
				disabled={submitting}
				class={`flex flex-col items-center gap-2 rounded-md border p-4 text-center transition-colors disabled:opacity-50 ${
					oneUpActive
						? "border-accent bg-accent-soft ring-2 ring-accent/30"
						: "border-strong-app bg-app hover:border-accent/60"
				}`}
			>
				<div
					class="flex h-16 w-12 items-center justify-center border border-strong-app bg-surface"
				>
					<span class="text-[10px] text-muted-app">1</span>
				</div>
				<div class="flex items-center gap-1.5">
					{#if oneUpActive}
						<Check class="h-3.5 w-3.5 text-accent" />
					{/if}
					<span class="text-xs">1 หน้าต่อแผ่น</span>
				</div>
			</button>
			<button
				type="button"
				onclick={() => (pagesPerSheet = 2)}
				disabled={submitting}
				class={`flex flex-col items-center gap-2 rounded-md border p-4 text-center transition-colors disabled:opacity-50 ${
					twoUpActive
						? "border-accent bg-accent-soft ring-2 ring-accent/30"
						: "border-strong-app bg-app hover:border-accent/60"
				}`}
			>
				<div
					class="grid h-16 w-12 grid-cols-2 gap-0.5 border border-strong-app bg-surface p-0.5"
				>
					<div class="bg-elevated"></div>
					<div class="bg-elevated"></div>
				</div>
				<div class="flex items-center gap-1.5">
					{#if twoUpActive}
						<Check class="h-3.5 w-3.5 text-accent" />
					{/if}
					<span class="text-xs">2 หน้าต่อแผ่น</span>
				</div>
			</button>
			<button
				type="button"
				onclick={() => (pagesPerSheet = 4)}
				disabled={submitting}
				class={`flex flex-col items-center gap-2 rounded-md border p-4 text-center transition-colors disabled:opacity-50 ${
					fourUpActive
						? "border-accent bg-accent-soft ring-2 ring-accent/30"
						: "border-strong-app bg-app hover:border-accent/60"
				}`}
			>
				<div
					class="grid h-16 w-12 grid-cols-2 grid-rows-2 gap-0.5 border border-strong-app bg-surface p-0.5"
				>
					<div class="bg-elevated"></div>
					<div class="bg-elevated"></div>
					<div class="bg-elevated"></div>
					<div class="bg-elevated"></div>
				</div>
				<div class="flex items-center gap-1.5">
					{#if fourUpActive}
						<Check class="h-3.5 w-3.5 text-accent" />
					{/if}
					<span class="text-xs">4 หน้าต่อแผ่น</span>
				</div>
			</button>
		</div>
	</div>

	<!-- Sides (1-sided / 2-sided long edge / 2-sided short edge) -->
	<div class="mt-5">
		<p class="text-sm text-fg-app">การพิมพ์ 2 ด้าน</p>
		<div class="mt-2 grid grid-cols-3 gap-2">
			<button
				type="button"
				onclick={() => (sides = "one-sided")}
				disabled={submitting}
				class={`flex flex-col items-center gap-1.5 rounded-md border p-3 text-center transition-colors disabled:opacity-50 ${
					oneSidedActive
						? "border-accent bg-accent-soft ring-2 ring-accent/30"
						: "border-strong-app bg-app hover:border-accent/60"
				}`}
			>
				<Printer class="h-5 w-5 text-muted-app" />
				<span class="text-xs">1 ด้าน</span>
			</button>
			<button
				type="button"
				onclick={() => (sides = "two-sided-long-edge")}
				disabled={submitting}
				class={`flex flex-col items-center gap-1.5 rounded-md border p-3 text-center transition-colors disabled:opacity-50 ${
					longEdgeActive
						? "border-accent bg-accent-soft ring-2 ring-accent/30"
						: "border-strong-app bg-app hover:border-accent/60"
				}`}
			>
				<BookOpen class="h-5 w-5 text-muted-app" />
				<span class="text-xs">2 ด้าน (ยาว)</span>
			</button>
			<button
				type="button"
				onclick={() => (sides = "two-sided-short-edge")}
				disabled={submitting}
				class={`flex flex-col items-center gap-1.5 rounded-md border p-3 text-center transition-colors disabled:opacity-50 ${
					shortEdgeActive
						? "border-accent bg-accent-soft ring-2 ring-accent/30"
						: "border-strong-app bg-app hover:border-accent/60"
				}`}
			>
				<NotebookPen class="h-5 w-5 text-muted-app" />
				<span class="text-xs">2 ด้าน (สั้น)</span>
			</button>
		</div>
	</div>

	<!-- Colour mode (colour / mono) -->
	<div class="mt-5">
		<p class="text-sm text-fg-app">สี</p>
		<div class="mt-2 grid grid-cols-2 gap-2">
			<button
				type="button"
				onclick={() => (color = "color")}
				disabled={submitting}
				class={`flex flex-col items-center gap-1.5 rounded-md border p-3 text-center transition-colors disabled:opacity-50 ${
					colorActive
						? "border-accent bg-accent-soft ring-2 ring-accent/30"
						: "border-strong-app bg-app hover:border-accent/60"
				}`}
			>
				<div class="flex gap-0.5">
					<div class="h-3 w-2 rounded-sm bg-danger"></div>
					<div class="h-3 w-2 rounded-sm bg-warning"></div>
					<div class="h-3 w-2 rounded-sm bg-accent"></div>
					<div class="h-3 w-2 rounded-sm bg-success"></div>
				</div>
				<span class="text-xs">สี </span>
				<span class="text-xs text-destructive"> </span>
			</button>
			<button
				type="button"
				onclick={() => (color = "mono")}
				disabled={submitting}
				class={`flex flex-col items-center gap-1.5 rounded-md border p-3 text-center transition-colors disabled:opacity-50 ${
					monoActive
						? "border-accent bg-accent-soft ring-2 ring-accent/30"
						: "border-strong-app bg-app hover:border-accent/60"
				}`}
			>
				<div class="h-3 w-8 rounded-sm bg-fg-app"></div>
				<span class="text-xs">ขาวดำ</span>
			</button>
		</div>
	</div>

	<!-- Copies stepper -->
	<div class="mt-5">
		<p class="text-sm text-fg-app">จำนวนชุด</p>
		<div class="mt-2 flex items-center gap-2">
			<button
				type="button"
				onclick={() => bumpCopies(-1)}
				disabled={submitting || copies <= 1}
				class="flex h-9 w-9 items-center justify-center rounded-md border border-strong-app bg-app text-fg-app hover:bg-elevated disabled:opacity-50"
				aria-label="ลดจำนวน"
			>
				<Minus class="h-4 w-4" />
			</button>
			<input
				type="number"
				min="1"
				max="99"
				bind:value={copies}
				disabled={submitting}
				class="w-20 rounded-md border border-strong-app bg-app py-1.5 text-center text-base text-fg-app focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 disabled:opacity-50"
			/>
			<button
				type="button"
				onclick={() => bumpCopies(+1)}
				disabled={submitting || copies >= 99}
				class="flex h-9 w-9 items-center justify-center rounded-md border border-strong-app bg-app text-fg-app hover:bg-elevated disabled:opacity-50"
				aria-label="เพิ่มจำนวน"
			>
				<Plus class="h-4 w-4" />
			</button>
			<span class="text-xs text-muted-app">ชุด </span>
		</div>
	</div>

	<PrintUploadActions
		{submitting}
		{uploadProgress}
		{isProcessing}
		{copies}
		{onClear}
		{onConfirm}
	/>
</div>
