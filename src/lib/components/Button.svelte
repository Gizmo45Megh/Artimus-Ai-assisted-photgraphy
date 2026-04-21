<script lang="ts">
	interface Props {
		variant?: 'primary' | 'secondary' | 'outline';
		size?: 'sm' | 'md' | 'lg';
		disabled?: boolean;
		class?: string;
		type?: 'button' | 'submit' | 'reset';
		onclick?: () => void;
		children: import('svelte').Snippet;
	}

	let {
		variant = 'primary',
		size = 'md',
		disabled = false,
		class: className = '',
		type = 'button',
		onclick,
		children
	}: Props = $props();

	const baseClasses =
		'inline-flex items-center justify-center rounded-md font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-zinc-950';

	const variants = {
		primary:
			'border border-zinc-600/80 bg-zinc-200 text-zinc-950 hover:bg-white focus:ring-zinc-400/60',
		secondary: 'bg-zinc-800 text-zinc-100 hover:bg-zinc-700 focus:ring-zinc-500',
		outline:
			'border border-zinc-600 bg-transparent text-zinc-200 hover:bg-zinc-900/80 focus:ring-zinc-500'
	};

	const sizes = {
		sm: 'px-3 py-1.5 text-sm',
		md: 'px-4 py-2 text-sm',
		lg: 'px-6 py-3 text-base'
	};

	const classes = `${baseClasses} ${variants[variant]} ${sizes[size]} ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`;

	function handleClick(event: MouseEvent | TouchEvent) {
		// Prevent event propagation issues on mobile
		event.stopPropagation();
		if (!disabled && onclick) {
			onclick();
		}
	}
</script>

<button {disabled} {type} class={classes} onclick={handleClick} ontouchend={handleClick}>
	{@render children()}
</button>
