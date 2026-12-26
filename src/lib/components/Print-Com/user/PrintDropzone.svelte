<script lang="ts">
	import { Upload } from "@lucide/svelte";

	let {
		dragOver = $bindable(false),
		maxUploadBytes,
		sizeLabel,
		onDropFile,
	}: {
		dragOver?: boolean;
		maxUploadBytes: number | null;
		sizeLabel: string;
		onDropFile: (file: File) => void;
	} = $props();

	function handleDrop(e: DragEvent): void {
		e.preventDefault();
		dragOver = false;
		const file = e.dataTransfer?.files?.[0];
		if (file) onDropFile(file);
	}
</script>

<label
	for="upload-file-input"
	class={`flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-10 text-center transition-colors sm:px-6 sm:py-14 ${
		dragOver
			? "border-accent bg-accent-soft"
			: "border-strong-app bg-surface hover:border-accent/60 hover:bg-elevated/60"
	}`}
	ondragover={(e) => {
		e.preventDefault();
		dragOver = true;
	}}
	ondragleave={() => (dragOver = false)}
	ondrop={handleDrop}
>
	<Upload
		class={`mb-3 h-6 w-6 ${dragOver ? "text-accent" : "text-muted-app"}`}
		strokeWidth={1.5}
	/>
	<p class="text-[15px] font-medium text-fg-app">
		คลิกหรือลากไฟล์มาวางที่นี่เพื่อพิมพ์
	</p>
	<p class="mt-1.5 text-xs text-muted-app tabular-nums">
		รองรับ PDF, PS, JPG, PNG, TXT
		{#if maxUploadBytes !== null}
			· ขนาดรวมสูงสุด {sizeLabel}
		{/if}
	</p>
</label>
