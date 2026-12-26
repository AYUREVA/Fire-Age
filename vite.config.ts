import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => {
  // Отдельный режим сборки для Яндекс Игр: vite build --mode yandex.
  // Обычная веб-сборка (vite build) остаётся без /sdk.js и собирается в dist/.
  const isYandex = mode === 'yandex';

  return {
    // Относительные пути работают и на GitHub Pages, и внутри архива Яндекс Игр.
    base: './',
    define: {
      __YANDEX_BUILD__: JSON.stringify(isYandex),
    },
    build: {
      outDir: isYandex ? 'dist-yandex' : 'dist',
    },
    plugins: [
      {
        name: 'yandex-games-sdk',
        transformIndexHtml(html) {
          if (!isYandex) return html;
          // На Яндекс Играх SDK подключается строго по относительному пути /sdk.js
          // в секции <head> до запуска игры (требование модерации 1.1).
          return html.replace('</title>', '</title>\n    <script src="/sdk.js"></script>');
        },
      },
    ],
    server: {
      host: true,
    },
  };
});
