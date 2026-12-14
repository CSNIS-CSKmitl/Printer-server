<script lang="ts">
	import { deserialize, applyAction } from "$app/forms";
	import { invalidateAll } from "$app/navigation";
	import { AlertBanner } from "$lib/components/ui";
	import { extractErrorMessage } from "$lib/error";
	import { toast } from "$lib/toast";
	import PrintDropzone from "./PrintDropzone.svelte";
	import PrintOptionsPanel from "./PrintOptionsPanel.svelte";

	let { maxUploadBytes }: { maxUploadBytes: number | null } = $props();
	let uploadError = $state("");
	const sizeError = $derived(
		maxUploadBytes === null
			? "ขนาดไฟล์เกินขีดจำกัดของเซิร์ฟเวอร์ กรุณาเลือกไฟล์ที่เล็กลง"
			: `ขนาดคำขอรวมต้องไม่เกิน ${fileSize(maxUploadBytes)} รวมข้อมูลการพิมพ์ กรุณาเลือกไฟล์ที่เล็กลง`,
	);

	let submitting = $state(false);
	let uploadProgress = $state(0);
	let isProcessing = $state(false);
	let dragOver = $state(false);

	// Two-step upload flow state.
	let selectedFile = $state<File | null>(null);
	let pagesPerSheet = $state<1 | 2 | 4>(1);
	let copies = $state(1);
	let sides = $state<
		"one-sided" | "two-sided-long-edge" | "two-sided-short-edge"
	>("one-sided");
	let color = $state<"color" | "mono">("color");

	// Refs for the upload form
	let uploadFormEl: HTMLFormElement | null = null;
	let uploadFileEl: HTMLInputElement | null = null;

	// Human-readable file size.
	function fileSize(bytes: number): string {
		if (bytes < 1024) return `${bytes} B`;
		if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
		return `${(bytes / 1024 / 1024).toFixed(1)} MiB`;
	}

	function stageFile(file: File): void {
		if (!uploadFileEl) return;
		if (maxUploadBytes !== null && file.size >= maxUploadBytes) {
			clearStaged();
			uploadError = sizeError;
			toast.error(sizeError);
			return;
		}
		uploadError = "";
		const dt = new DataTransfer();
		dt.items.add(file);
		uploadFileEl.files = dt.files;
		selectedFile = file;
		// Reset print settings each time a new file is staged.
		pagesPerSheet = 1;
		copies = 1;
	}

	function clearStaged(): void {
		selectedFile = null;
		uploadError = "";
		if (uploadFileEl) uploadFileEl.files = null;
	}

	function onFileChosen(): void {
		const file = uploadFileEl?.files?.[0];
		if (file) stageFile(file);
	}

	function confirmPrint(): void {
		if (
			uploadFormEl &&
			uploadFileEl?.files &&
			uploadFileEl.files.length > 0
		) {
			uploadFormEl.requestSubmit();
		}
	}

	async function handleFormSubmit(event: SubmitEvent): Promise<void> {
		event.preventDefault();
		if (submitting) return;

		const form = event.currentTarget as HTMLFormElement;
		const formData = new FormData(form);

		submitting = true;
		uploadProgress = 0;
		isProcessing = false;

		const xhr = new XMLHttpRequest();
		const actionUrl = form.action || "?/print";

		xhr.open("POST", actionUrl, true);
		xhr.setRequestHeader("x-sveltekit-action", "true");

		xhr.upload.onprogress = (e) => {
			if (e.lengthComputable) {
				const pct = Math.round((e.loaded / e.total) * 100);
				uploadProgress = pct;
				if (pct >= 100) {
					isProcessing = true;
				}
			}
		};

		xhr.onload = async () => {
			try {
				if (xhr.status >= 200 && xhr.status < 300) {
					const result = deserialize(xhr.responseText);
					if (result.type === "success") {
						await invalidateAll();
						clearStaged();
					}
					await applyAction(result);
				} else {
					let errorMessage =
						xhr.status === 413
							? sizeError
							: `เกิดข้อผิดพลาดในการส่งไฟล์ (${xhr.status})`;
					if (xhr.status !== 413 && xhr.responseText) {
						try {
							const parsed = JSON.parse(xhr.responseText);
							errorMessage = extractErrorMessage(parsed, errorMessage);
						} catch (parseErr) {
							console.warn("[StagedPrintForm] Non-JSON error response:", parseErr);
						}
					}
					const result = {
						type: "failure",
						status: xhr.status,
						data: {
							ok: false,
							message: errorMessage,
						},
					} as any;
					await applyAction(result);
				}
			} catch (err) {
				console.error("Failed to parse form action response:", err);
				const result = {
					type: "failure",
					status: 500,
					data: {
						ok: false,
						message: "การประมวลผลลัพธ์จากเซิร์ฟเวอร์ล้มเหลว",
					},
				} as any;
				await applyAction(result);
			} finally {
				submitting = false;
				uploadProgress = 0;
				isProcessing = false;
			}
		};

		xhr.onerror = async () => {
			submitting = false;
			uploadProgress = 0;
			isProcessing = false;
			const result = {
				type: "failure",
				status: 500,
				data: {
					ok: false,
					message:
						"เครือข่ายขัดข้อง กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต",
				},
			} as any;
			await applyAction(result);
		};

		xhr.send(formData);
	}
</script>

<section class="mb-8">
	{#if uploadError}
		<div class="mb-4">
			<AlertBanner variant="error" message={uploadError} />
		</div>
	{/if}
	<form
		bind:this={uploadFormEl}
		method="POST"
		action="?/print"
		enctype="multipart/form-data"
		onsubmit={handleFormSubmit}
	>
		<!-- Hidden file input -->
		<input
			id="upload-file-input"
			bind:this={uploadFileEl}
			name="file"
			type="file"
			required
			accept=".pdf,.ps,.jpg,.jpeg,.png,.txt,application/pdf,application/postscript,image/jpeg,image/png,text/plain"
			class="sr-only"
			onchange={onFileChosen}
		/>
		<input type="hidden" name="sides" value={sides} />
		<input type="hidden" name="color" value={color} />
		<input type="hidden" name="pagesPerSheet" value={pagesPerSheet} />
		<input type="hidden" name="copies" value={copies} />

		{#if !selectedFile}
			<PrintDropzone
				bind:dragOver
				{maxUploadBytes}
				sizeLabel={maxUploadBytes !== null ? fileSize(maxUploadBytes) : ""}
				onDropFile={stageFile}
			/>
		{:else}
			<PrintOptionsPanel
				{selectedFile}
				bind:pagesPerSheet
				bind:sides
				bind:color
				bind:copies
				{submitting}
				{uploadProgress}
				{isProcessing}
				formatFileSize={fileSize}
				onClear={clearStaged}
				onConfirm={confirmPrint}
			/>
		{/if}
	</form>
</section>
