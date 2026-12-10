/** Tailwind CSS v3 config (moved from the inline Play CDN config in index.html). */
export default {
    content: ['./index.html', './js/**/*.js'],
    darkMode: 'class',
    theme: {
        extend: {
            fontFamily: {
                sans: ['Inter', 'Noto Sans TC', 'sans-serif'],
                display: ['Outfit', 'Noto Sans TC', 'sans-serif'],
            },
            colors: {
                brand: {
                    50: '#eefcf6',
                    100: '#d6f7e8',
                    200: '#b0eed3',
                    300: '#79dfb7',
                    400: '#3ec797',
                    500: '#10b981',
                    600: '#059669',
                    700: '#047857',
                    800: '#065f46',
                    900: '#064e3b',
                    accent: '#6366f1'
                }
            },
            boxShadow: {
                'glow-emerald': '0 0 25px -5px rgba(16, 185, 129, 0.35)',
                'glow-indigo': '0 0 25px -5px rgba(99, 102, 241, 0.35)',
                'soft-card': '0 10px 30px -5px rgba(0, 0, 0, 0.04), 0 4px 6px -2px rgba(0, 0, 0, 0.02)',
            }
        }
    }
};
