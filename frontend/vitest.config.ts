import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, type Plugin } from 'vitest/config';

/**
 * Rewrites named imports from the MUI icon index to one import per icon, as Next.js does in the app.
 * The index loads thousands of files, and every isolated test file would load them again.
 */
function directIconImports(): Plugin {
    return {
        name: 'direct-icon-imports',
        enforce: 'pre',
        transform(code, id) {
            if (id.includes('node_modules') || !code.includes("'@mui/icons-material'")) {
                return null;
            }
            return code.replace(
                /import \{([^}]*)\} from '@mui\/icons-material';/g,
                (statement: string, names: string) =>
                    names
                        .split(',')
                        .map((name) => name.trim())
                        .filter((name) => name && !name.startsWith('type '))
                        .map((name) => {
                            const [icon, alias = icon] = name.split(/\s+as\s+/);
                            return `import ${alias} from '@mui/icons-material/${icon}';`;
                        })
                        .join(' ') + '\n'.repeat(statement.split('\n').length - 1),
            );
        },
    };
}

export default defineConfig({
    plugins: [directIconImports(), react()],
    envPrefix: 'NEXT_PUBLIC_',
    resolve: {
        alias: {
            '@': path.resolve(__dirname, 'src'),
            '~': path.resolve(__dirname),
            'node_modules/next-navigation-guard': path.resolve(
                __dirname,
                'node_modules/next-navigation-guard',
            ),
        },
    },
    test: {
        environment: 'happy-dom',
        isolate: false,
        unstubGlobals: true,
        unstubEnvs: true,
        include: ['./src/**/*.test.ts', './src/**/*.test.tsx'],
        setupFiles: ['./src/setupTests.ts'],
        server: {
            deps: {
                // https://github.com/vercel/next.js/issues/77200
                inline: ['next-intl'],
            },
        },
    },
});
