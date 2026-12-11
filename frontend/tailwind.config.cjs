/** @type {import('tailwindcss').Config} */
const plugin = require('tailwindcss/plugin');
const rotateX = plugin(function ({ addUtilities }) {
    addUtilities({
        '.rotate-y-180': {
            transform: 'rotateY(180deg)',
        },
    });
});
module.exports = {
    content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
    darkMode: 'class',
    theme: {
        container: {
            center: true,
        },
        extend: {
            colors: {
                primary: {
                    DEFAULT: '#D82942',
                    light: '#FFE8EC',
                    'dark-light': 'rgba(216, 41, 66, .15)',
                },
                secondary: {
                    DEFAULT: '#1E2A44',
                    light: '#E8ECF5',
                    'dark-light': 'rgba(30, 42, 68, .15)',
                },
                success: {
                    DEFAULT: '#16A34A',
                    light: '#DCFCE7',
                    'dark-light': 'rgba(22,163,74,.15)',
                },
                danger: {
                    DEFAULT: '#EF4444',
                    light: '#FEE2E2',
                    'dark-light': 'rgba(239,68,68,.15)',
                },
                warning: {
                    DEFAULT: '#F59E0B',
                    light: '#FEF3C7',
                    'dark-light': 'rgba(245,158,11,.15)',
                },
                info: {
                    DEFAULT: '#0EA5E9',
                    light: '#E0F2FE',
                    'dark-light': 'rgba(14,165,233,.15)',
                },
                dark: {
                    DEFAULT: '#1F2937',
                    light: '#E5E7EB',
                    'dark-light': 'rgba(31,41,55,.15)',
                },
                black: {
                    DEFAULT: '#0B1220',
                    light: '#E4E7EC',
                    'dark-light': 'rgba(11,18,32,.15)',
                },
                white: {
                    DEFAULT: '#ffffff',
                    light: '#F3F4F6',
                    dark: '#9CA3AF',
                },
            },
            fontFamily: {
                nunito: ['Nunito', 'sans-serif'],
            },
            spacing: {
                4.5: '18px',
            },
            boxShadow: {
                '3xl': '0 2px 2px rgb(224 230 237 / 46%), 1px 6px 7px rgb(224 230 237 / 46%)',
            },
            typography: ({ theme }) => ({
                DEFAULT: {
                    css: {
                        '--tw-prose-invert-headings': theme('colors.white.dark'),
                        '--tw-prose-invert-links': theme('colors.white.dark'),
                        h1: { fontSize: '40px', marginBottom: '0.5rem', marginTop: 0 },
                        h2: { fontSize: '32px', marginBottom: '0.5rem', marginTop: 0 },
                        h3: { fontSize: '28px', marginBottom: '0.5rem', marginTop: 0 },
                        h4: { fontSize: '24px', marginBottom: '0.5rem', marginTop: 0 },
                        h5: { fontSize: '20px', marginBottom: '0.5rem', marginTop: 0 },
                        h6: { fontSize: '16px', marginBottom: '0.5rem', marginTop: 0 },
                        p: { marginBottom: '0.5rem' },
                        li: { margin: 0 },
                        img: { margin: 0 },
                    },
                },
            }),
        },
    },
    plugins: [
        require('@tailwindcss/forms')({
            strategy: 'class',
        }),
        require('@tailwindcss/typography'),
        rotateX,
    ],
};
