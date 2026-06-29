tailwind.config = {
    theme: {
        extend: {
            colors: {
                brand: {
                    blue: '#0058C9',
                    lightBlue: '#00AEEF',
                    darkBlue: '#003B8E',
                    yellow: '#FFD700',
                    white: '#FFFFFF',
                    lightGray: '#F5F7FA',
                    darkBg: '#020617'
                }
            },
            fontFamily: {
                sans: ['Inter', 'sans-serif'],
                serif: ['Playfair Display', 'serif'],
                signature: ['Monsieur La Doulaise', 'cursive']
            },
            animation: {
                'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                'float': 'float 6s ease-in-out infinite',
                'aurora': 'aurora 20s ease infinite',
                'sweep': 'sweep 3s ease-in-out infinite',
                'glow': 'glow 2s ease-in-out infinite'
            }
        }
    }
}