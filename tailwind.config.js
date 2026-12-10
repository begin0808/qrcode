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
                // One muted pine green as the only accent; neutrals are Tailwind's warm "stone".
                brand: {
                    50: '#f2f6f4',
                    100: '#e1ebe5',
                    200: '#c3d6cb',
                    300: '#9bbcaa',
                    400: '#76a38b',
                    500: '#56886e',
                    600: '#416f58',
                    700: '#335846',
                    800: '#2a4739',
                    900: '#223a2f',
                    950: '#13221b'
                }
            },
            boxShadow: {
                'soft-card': '0 1px 2px rgba(28, 25, 23, 0.04), 0 1px 3px rgba(28, 25, 23, 0.06)',
            }
        }
    }
};
