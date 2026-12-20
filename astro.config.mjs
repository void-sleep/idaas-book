import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightBlog from 'starlight-blog';
import astroMermaid from 'astro-mermaid';
import { satteri } from '@astrojs/markdown-satteri';
import { blogZhI18nPlugin } from './src/plugins/blog-zh-i18n.ts';
import ldifLang from './src/grammars/ldif.mjs';

// 外链新窗口打开：构建期给 <a href="http(s)://..."> 注入 target/rel，零运行时。
const externalLinks = {
  name: 'external-links',
  element: {
    filter: ['a'],
    visit(node, ctx) {
      if (!/^https?:\/\//i.test(node.properties?.href || '')) return;
      ctx.setProperty(node, 'target', '_blank');
      ctx.setProperty(node, 'rel', 'noopener noreferrer');
    },
  },
};

export default defineConfig({
  site: 'https://idaas.xlabs.club',
  trailingSlash: 'ignore',
  markdown: { processor: satteri({ hastPlugins: [externalLinks] }) },
  build: { format: 'directory' },
  vite: {
    build: {
      // Mermaid (and its ELK layout chunk) exceed Vite's 500 kB hint.
      chunkSizeWarningLimit: 1600,
    },
  },
  integrations: [
    starlight({
      title: 'IDaaS Book',
      description:
        '中文 IDaaS / IAM 专业书籍：从身份基础与 OAuth、OIDC、SAML，写到单点登录、权限治理、安全与零信任落地。',
      logo: { src: './src/assets/logo.svg', alt: 'IDaaS Book', replacesTitle: false },
      favicon: '/favicon.svg',
      defaultLocale: 'root',
      locales: { root: { label: '简体中文', lang: 'zh-CN' } },
      // Hugo's menu tree became `weight`-ordered sections; keep the reading order.
      sidebar: [
        { label: '阅读指南', collapsed: true, items: [{ slug: 'docs' }] },
        { label: '基础', collapsed: true, items: [{ autogenerate: { directory: 'docs/fundamentals', collapsed: true } }] },
        { label: '协议与标准', collapsed: true, items: [{ autogenerate: { directory: 'docs/protocols', collapsed: true } }] },
        { label: '核心能力', collapsed: true, items: [{ autogenerate: { directory: 'docs/core-capabilities', collapsed: true } }] },
        { label: '实现与实践', collapsed: true, items: [{ autogenerate: { directory: 'docs/implementation', collapsed: true } }] },
        { label: 'Keycloak 实战', collapsed: true, items: [{ autogenerate: { directory: 'docs/keycloak', collapsed: true } }] },
        { label: '高级主题', collapsed: true, items: [{ autogenerate: { directory: 'docs/advanced-topics', collapsed: true } }] },
        { label: '解决方案', collapsed: true, items: [{ autogenerate: { directory: 'docs/solution-blogs', collapsed: true } }] },
        { slug: 'docs/glossary', label: '术语表' },
      ],
      credits: false,
      social: [
        { icon: 'github', label: 'GitHub', href: 'https://github.com/void-sleep/idaas-book' },
      ],
      expressiveCode: {
        themes: ['github-dark', 'github-light'],
        shiki: {
          langs: [ldifLang],
          langAlias: {
            conf: 'ini',
            promql: 'kusto',
            rego: 'polar',
          },
        },
      },
      customCss: ['./src/styles/custom.css'],
      components: {
        ThemeSelect: './src/overrides/ThemeSelect.astro',
        Head: './src/overrides/Head.astro',
      },
      plugins: [
        starlightBlog({ title: '博客', postCount: Infinity, navigation: 'header-start' }),
        blogZhI18nPlugin(),
      ],
    }),
    astroMermaid({ enableLogging: false }),
  ],
});
