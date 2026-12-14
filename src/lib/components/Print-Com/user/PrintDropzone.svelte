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
	class={`flex cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed px-6 py-12 text-center transition-colors ${
		dragOver
			? "border-accent bg-accent-soft"
			: "border-strong-app bg-elevated hover:border-accent hover:bg-accent-soft/40"
	}`}
	ondragover={(e) => {
		e.preventDefault();
		dragOver = true;
	}}
	ondragleave={() => (dragOver = false)}
	ondrop={handleDrop}
>
	<Upload class={`mb-3 h-7 w-7 ${dragOver ? "text-accent" : "text-muted-app"}`} />
	<p class="text-base font-medium text-fg-app">
		คลิกหรือลากไฟล์มาวางที่นี่เพื่อพิมพ์
	</p>
	<p class="mt-1 text-xs text-muted-app">
		รองรับ PDF / PS / JPG / PNG / TXT
		{#if maxUploadBytes !== null}
			(ขนาดคำขอรวมสูงสุด {sizeLabel} รวมข้อมูลการพิมพ์)
		{/if}
	</p>
</label>
