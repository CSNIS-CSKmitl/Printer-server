<script lang="ts">
  interface Props {
    checked?: boolean;
    label?: string;
    disabled?: boolean;
    onchange?: (next: boolean) => void;
  }
  let { checked = $bindable(false), label = '', disabled = false, onchange }: Props = $props();

  function toggle() {
    if (disabled) return;
    checked = !checked;
    onchange?.(checked);
  }
</script>

<button
  type="button"
  role="switch"
  aria-checked={Boolean(checked)}
  {disabled}
  onclick={toggle}
  class="group/sw inline-flex cursor-pointer items-center gap-2.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 select-none disabled:cursor-not-allowed disabled:opacity-50"
>
  <span
    class="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-150 {checked
      ? 'border-success bg-success'
      : 'border-border bg-muted group-hover/sw:border-foreground/30'}"
  >
    <span
      class="pointer-events-none block h-3.5 w-3.5 rounded-full bg-white transition-transform duration-150 {checked
        ? 'translate-x-4.5'
        : 'translate-x-0.5'}"
    ></span>
  </span>
  {#if label}
    <span class="text-sm font-medium {checked ? 'text-foreground' : 'text-muted-foreground'}">{label}</span>
  {/if}
</button>
