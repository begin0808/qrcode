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
                // Sunny hand-drawn look: neutrals are warm sand, from cream paper to dark-brown ink
                // (the "stone" name is kept so the markup does not change), and the accent is a
                // sunny orange. Text shades (500 and up) keep 4.5:1 on the cream page.
                stone: {
                    50: '#fffaf0',
                    100: '#fcf1dc',
                    200: '#f2e2c4',
                    300: '#e2cba3',
                    400: '#b99d7a',
                    500: '#836852',
                    600: '#6b5442',
                    700: '#523f31',
                    800: '#3d2e23',
                    900: '#2a1f17',
                    950: '#1b140e'
                },
                brand: {
                    50: '#fff7e6',
                    100: '#ffecc2',
                    200: '#ffd98a',
                    300: '#ffc24d',
                    400: '#ffa928',
                    500: '#f28c0f',
                    600: '#d66d00',
                    700: '#9a4a00',
                    800: '#7f3e05',
                    900: '#5e2e08',
                    950: '#3a1c05'
                }
            },
            boxShadow: {
                'soft-card': '0 1px 2px rgba(28, 25, 23, 0.04), 0 1px 3px rgba(28, 25, 23, 0.06)',
            }
        }
    }
};
