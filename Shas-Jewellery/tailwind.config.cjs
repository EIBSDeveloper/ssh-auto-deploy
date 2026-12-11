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
                    DEFAULT: '#8B3E1F',
                    light: '#e9dbd6',
                    'dark-light': 'rgba(139,62,31,.15)',
                },

                secondary: {
                    DEFAULT: '#FE9A00',
                    light: '#eee5d8',
                    'dark-light': 'rgb(254, 154, 0, .15)',
                },

                success: {
                    DEFAULT: '#00ab55',
                    light: '#ddf5f0',
                    'dark-light': 'rgba(0,171,85,.15)',
                },

                danger: {
                    DEFAULT: '#e7515a',
                    light: '#fff5f5',
                    'dark-light': 'rgba(231,81,90,.15)',
                },

                warning: {
                    DEFAULT: '#e2a03f',
                    light: '#fff9ed',
                    'dark-light': 'rgba(226,160,63,.15)',
                },

                info: {
                    DEFAULT: '#2196f3',
                    light: '#e7f7ff',
                    'dark-light': 'rgba(33,150,243,.15)',
                },

                dark: {
                    DEFAULT: '#3b3f5c',
                    light: '#eaeaec',
                    'dark-light': 'rgba(59,63,92,.15)',
                },

                black: {
                    DEFAULT: '#0e1726',
                    light: '#e3e4eb',
                    'dark-light': 'rgba(14,23,38,.15)',
                },

                surface: {
                    DEFAULT: '#ffffff',
                    light: '#e0e6ed',
                    dark: '#888ea8',
                },

                /* ===== your root-based theme tokens ===== */
                bg: 'var(--bg-color)',
                text: 'var(--text-color)',
                card: 'var(--card-bg)',

                red: {
                    50: 'var(--color-red-50)',
                    100: 'var(--color-red-100)',
                    400: 'var(--color-red-400)',
                    500: 'var(--color-red-500)',
                    900: 'var(--color-red-900)',
                    950: 'var(--color-red-950)',
                },

                orange: {
                    50: 'var(--color-orange-50)',
                    400: 'var(--color-orange-400)',
                    600: 'var(--color-orange-600)',
                    950: 'var(--color-orange-950)',
                },

                amber: {
                    50: 'var(--color-amber-50)',
                    100: 'var(--color-amber-100)',
                    200: 'var(--color-amber-200)',
                    300: 'var(--color-amber-300)',
                    400: 'var(--color-amber-400)',
                    500: 'var(--color-amber-500)',
                    600: 'var(--color-amber-600)',
                    700: 'var(--color-amber-700)',
                    800: 'var(--color-amber-800)',
                    900: 'var(--color-amber-900)',
                    950: 'var(--color-amber-950)',
                },

                emerald: {
                    50: 'var(--color-emerald-50)',
                    100: 'var(--color-emerald-100)',
                    200: 'var(--color-emerald-200)',
                    300: 'var(--color-emerald-300)',
                    400: 'var(--color-emerald-400)',
                    500: 'var(--color-emerald-500)',
                    600: 'var(--color-emerald-600)',
                    700: 'var(--color-emerald-700)',
                    900: 'var(--color-emerald-900)',
                    950: 'var(--color-emerald-950)',
                },

                sky: {
                    50: 'var(--color-sky-50)',
                    100: 'var(--color-sky-100)',
                    200: 'var(--color-sky-200)',
                    400: 'var(--color-sky-400)',
                    700: 'var(--color-sky-700)',
                    900: 'var(--color-sky-900)',
                    950: 'var(--color-sky-950)',
                },

                blue: {
                    50: 'var(--color-blue-50)',
                    100: 'var(--color-blue-100)',
                    200: 'var(--color-blue-200)',
                    300: 'var(--color-blue-300)',
                    400: 'var(--color-blue-400)',
                    500: 'var(--color-blue-500)',
                    600: 'var(--color-blue-600)',
                    700: 'var(--color-blue-700)',
                    800: 'var(--color-blue-800)',
                    900: 'var(--color-blue-900)',
                    950: 'var(--color-blue-950)',
                },

                indigo: {
                    50: 'var(--color-indigo-50)',
                    100: 'var(--color-indigo-100)',
                    200: 'var(--color-indigo-200)',
                    300: 'var(--color-indigo-300)',
                    400: 'var(--color-indigo-400)',
                    500: 'var(--color-indigo-500)',
                    600: 'var(--color-indigo-600)',
                    700: 'var(--color-indigo-700)',
                    900: 'var(--color-indigo-900)',
                    950: 'var(--color-indigo-950)',
                },

                violet: {
                    50: 'var(--color-violet-50)',
                    100: 'var(--color-violet-100)',
                    400: 'var(--color-violet-400)',
                    500: 'var(--color-violet-500)',
                    600: 'var(--color-violet-600)',
                    700: 'var(--color-violet-700)',
                    900: 'var(--color-violet-900)',
                    950: 'var(--color-violet-950)',
                },

                purple: {
                    50: 'var(--color-purple-50)',
                    100: 'var(--color-purple-100)',
                    200: 'var(--color-purple-200)',
                    400: 'var(--color-purple-400)',
                    700: 'var(--color-purple-700)',
                    900: 'var(--color-purple-900)',
                    950: 'var(--color-purple-950)',
                },

                pink: {
                    50: 'var(--color-pink-50)',
                    100: 'var(--color-pink-100)',
                    200: 'var(--color-pink-200)',
                    300: 'var(--color-pink-300)',
                    400: 'var(--color-pink-400)',
                    500: 'var(--color-pink-500)',
                    600: 'var(--color-pink-600)',
                    700: 'var(--color-pink-700)',
                    900: 'var(--color-pink-900)',
                    950: 'var(--color-pink-950)',
                },

                rose: {
                    50: 'var(--color-rose-50)',
                    100: 'var(--color-rose-100)',
                    200: 'var(--color-rose-200)',
                    400: 'var(--color-rose-400)',
                    500: 'var(--color-rose-500)',
                    600: 'var(--color-rose-600)',
                    700: 'var(--color-rose-700)',
                    900: 'var(--color-rose-900)',
                    950: 'var(--color-rose-950)',
                },

                slate: {
                    50: 'var(--color-slate-50)',
                    100: 'var(--color-slate-100)',
                    200: 'var(--color-slate-200)',
                    300: 'var(--color-slate-300)',
                    400: 'var(--color-slate-400)',
                    500: 'var(--color-slate-500)',
                    600: 'var(--color-slate-600)',
                    700: 'var(--color-slate-700)',
                    800: 'var(--color-slate-800)',
                    900: 'var(--color-slate-900)',
                    950: 'var(--color-slate-950)',
                },

                neutral: {
                    900: 'var(--color-neutral-900)',
                },

                black: '#000',
                white: '#fff',
            },

            /* ================= FONTS ================= */
            fontFamily: {
                sans: ['var(--font-sans)'],
                serif: ['var(--font-serif)'],
                mono: ['var(--font-mono)'],
                display: ['var(--font-display)'],
                nunito: ['var(--font-nunito)'],
            },
            fontSize: {
                xs: ['var(--text-xs)', 'var(--text-xs--line-height)'],
                sm: ['var(--text-sm)', 'var(--text-sm--line-height)'],
                base: ['var(--text-base)', 'var(--text-base--line-height)'],
                lg: ['var(--text-lg)', 'var(--text-lg--line-height)'],
                xl: ['var(--text-xl)', 'var(--text-xl--line-height)'],
                '2xl': ['var(--text-2xl)', 'var(--text-2xl--line-height)'],
                '3xl': ['var(--text-3xl)', 'var(--text-3xl--line-height)'],
                '4xl': ['var(--text-4xl)', 'var(--text-4xl--line-height)'],
                '6xl': ['var(--text-6xl)', 'var(--text-6xl--line-height)'],
            },

            /* ================= SPACING ================= */
            spacing: {
                4.5: '18px',
                xs: 'var(--spacing)',
            },

            /* ================= LETTER SPACING ================= */
            letterSpacing: {
                tight: 'var(--tracking-tight)',
                wide: 'var(--tracking-wide)',
                wider: 'var(--tracking-wider)',
                widest: 'var(--tracking-widest)',
            },

            /* ================= LINE HEIGHT ================= */
            lineHeight: {
                tight: 'var(--leading-tight)',
                normal: 'var(--leading-normal)',
                relaxed: 'var(--leading-relaxed)',
            },

            /* ================= BORDER RADIUS ================= */
            borderRadius: {
                md: 'var(--radius-md)',
                lg: 'var(--radius-lg)',
                xl: 'var(--radius-xl)',
                '2xl': 'var(--radius-2xl)',
                '3xl': 'var(--radius-3xl)',
            },

            /* ================= EFFECTS ================= */
            boxShadow: {
                '3xl': '0 2px 2px rgb(224 230 237 / 46%), 1px 6px 7px rgb(224 230 237 / 46%)',
            },

            blur: {
                xs: 'var(--blur-xs)',
                sm: 'var(--blur-sm)',
                md: 'var(--blur-md)',
                '2xl': 'var(--blur-2xl)',
                '3xl': 'var(--blur-3xl)',
            },

            /* ================= TYPOGRAPHY PLUGIN ================= */
            typography: ({ theme }) => ({
                DEFAULT: {
                    css: {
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

    plugins: [require('@tailwindcss/forms')({ strategy: 'class' }), require('@tailwindcss/typography'), rotateX],
};
