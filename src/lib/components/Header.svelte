<header class="lr-header">
	<div class="lr-header-inner">
		<!-- Logo + App Name -->
		<div class="lr-brand">
			<svg class="lr-logo" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
				<path
					stroke-linecap="round"
					stroke-linejoin="round"
					d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
				/>
			</svg>
			<span class="lr-appname">ArtimusAi</span>
			<span class="lr-divider">|</span>
			<span class="lr-module">Develop</span>
		</div>

		<!-- Right actions -->
		<div class="lr-actions">
			<span class="lr-badge">Privacy-first · local pixels</span>
		</div>
	</div>
</header>

<style>
	.lr-header {
		background: #111111;
		border-bottom: 1px solid #2a2a2a;
		height: 36px;
		display: flex;
		align-items: center;
		flex-shrink: 0;
		z-index: 10;
	}
	.lr-header-inner {
		width: 100%;
		padding: 0 14px;
		display: flex;
		align-items: center;
		justify-content: space-between;
	}
	.lr-brand {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.lr-logo {
		width: 16px;
		height: 16px;
		color: #c8a84b;
	}
	.lr-appname {
		font-size: 13px;
		font-weight: 600;
		color: #d0d0d0;
		letter-spacing: 0.02em;
	}
	.lr-divider {
		color: #444;
		font-size: 12px;
	}
	.lr-module {
		font-size: 12px;
		color: #888;
	}
	.lr-actions {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.lr-badge {
		font-size: 10px;
		color: #555;
		border: 1px solid #333;
		border-radius: 3px;
		padding: 2px 7px;
	}
</style>
