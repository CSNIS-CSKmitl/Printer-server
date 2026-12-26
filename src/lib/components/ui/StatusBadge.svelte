<script lang="ts">
	/**
	 * Quiet inline status indicator — dot + plain label per DESIGN.md.
	 * Covers the four `print_jobs` statuses plus cancelled variants.
	 */

	/** Covers known print_jobs statuses while keeping the UI safe for old data. */
	type Status = 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled' | 'canceled' | (string & {});

	interface Props {
		status?: Status | null;
		class?: string;
	}

	let { status, class: extraClass = '' }: Props = $props();

	const config: Record<string, { label: string; dot: string; text: string }> = {
		pending: {
			label: 'รอดำเนินการ',
			dot: 'bg-warning',
			text: 'text-warning'
		},
		processing: {
			label: 'กำลังพิมพ์',
			dot: 'bg-accent',
			text: 'text-accent'
		},
		completed: {
			label: 'สำเร็จ',
			dot: 'bg-success',
			text: 'text-success'
		},
		failed: {
			label: 'ล้มเหลว',
			dot: 'bg-danger',
			text: 'text-danger'
		},
		cancelled: {
			label: 'ยกเลิกแล้ว',
			dot: 'bg-danger',
			text: 'text-danger'
		},
		canceled: {
			label: 'ยกเลิกแล้ว',
			dot: 'bg-danger',
			text: 'text-danger'
		}
	};

	const fallback = {
		label: 'ไม่ทราบสถานะ',
		dot: 'bg-muted-app',
		text: 'text-secondary-app'
	};

	let { label, dot, text } = $derived(config[status ?? ''] ?? fallback);
</script>

<span class={`inline-flex items-center gap-1.5 text-xs font-medium ${text} ${extraClass}`}>
	<span class={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} aria-hidden="true"></span>
	{label}
</span>
