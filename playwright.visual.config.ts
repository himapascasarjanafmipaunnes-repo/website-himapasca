import process from 'node:process';
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
	testDir: './tests/visual',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: 0,
	reporter: [['list']],
	snapshotPathTemplate: '{testDir}/__snapshots__/{testFilePath}/{arg}{ext}',
	use: {
		baseURL: 'http://localhost:4173',
		trace: 'on-first-retry'
	},
	webServer: {
		command: 'npm run preview',
		url: 'http://localhost:4173',
		reuseExistingServer: !process.env.CI,
		timeout: 60_000
	},
	projects: [
		{
			name: 'chromium',
			use: { ...devices['Desktop Chrome'] }
		}
	]
});
