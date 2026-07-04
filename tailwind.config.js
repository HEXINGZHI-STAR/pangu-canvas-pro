/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // 背景层级（从深到浅）
        void: '#0a0a0f',
        surface: '#12121a',
        elevated: {
          DEFAULT: '#1c1c26',
          hover: '#252530',
        },
        input: '#252530',

        // 文字色
        text: {
          DEFAULT: '#e8e6e1',
          dim: '#9a9590',
          faint: '#5c5854',
        },

        // Accent（琥珀台灯，唯一彩色）
        amber: {
          DEFAULT: '#d4a574',
          dim: 'rgba(212,165,116,0.12)',
          glow: 'rgba(212,165,116,0.20)',
        },

        // 语义色（极低饱和）
        success: '#6b9b7a',
        error: '#b05a5a',
        warning: '#b89b5a',

        // 写作台纸张区（暖白，与深色形成对比）
        paper: {
          DEFAULT: '#faf6ef',
          dim: '#f0ece4',
        },
        ink: '#2c2c2c',
      },
      borderColor: {
        DEFAULT: 'rgba(255,255,255,0.05)',
        hover: 'rgba(255,255,255,0.08)',
        active: 'rgba(212,165,116,0.25)',
      },
      borderRadius: {
        sm: '4px',
        md: '8px',
        lg: '12px',
        xl: '16px',
      },
      boxShadow: {
        sm: '0 1px 2px rgba(0,0,0,0.4)',
        md: '0 4px 12px rgba(0,0,0,0.5)',
        lg: '0 8px 24px rgba(0,0,0,0.6)',
        amber: '0 0 20px rgba(212,165,116,0.15)',
      },
      fontFamily: {
        sans: [
          'LXGW WenKai', 'PingFang SC', 'Microsoft YaHei',
          '-apple-system', 'BlinkMacSystemFont', 'Segoe UI',
          'sans-serif'
        ],
      },
      transitionDuration: {
        fast: '150ms',
        normal: '250ms',
      },
      transitionTimingFunction: {
        smooth: 'cubic-bezier(0.4, 0, 0.2, 1)',
      },
    },
  },
  plugins: [],
}
