import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';
import remarkFlexibleMarkers from 'remark-flexible-markers';


export default defineConfig({ 
    integrations: [tailwind({ applyBaseStyles: false })],
    markdown: { 
        remarkPlugins: [remarkFlexibleMarkers],
        shikiConfig: { theme: 'css-variables' }
    },
 });
