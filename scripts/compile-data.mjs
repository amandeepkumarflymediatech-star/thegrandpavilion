import fs from 'node:fs';
import path from 'node:path';
import { load } from 'cheerio';

const ROOT = process.cwd();
const EXPORT_DIR = path.join(ROOT, '_wp_export');
const PUBLIC_DIR = path.join(ROOT, 'public');
const DATA_DIR = path.join(ROOT, 'src', 'data');

fs.mkdirSync(DATA_DIR, { recursive: true });

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function writeJson(name, data) {
  fs.writeFileSync(path.join(DATA_DIR, name), JSON.stringify(data, null, 2), 'utf8');
}

function publicFileExists(relUrlPath) {
  const cleanRel = decodeURIComponent(relUrlPath.split('?')[0].split('#')[0]).replace(/^\/+/, '');
  const full = path.join(PUBLIC_DIR, cleanRel.split('/').map(s => s.replace(/[<>:"/\\|?*]/g, '_')).join(path.sep));
  return fs.existsSync(full) && fs.statSync(full).isFile();
}

function toSafeLocalPath(relUrlPath) {
  const cleanRel = decodeURIComponent(relUrlPath.split('?')[0].split('#')[0]).replace(/^\/+/, '');
  return '/' + cleanRel.split('/').map(s => s.replace(/[<>:"/\\|?*]/g, '_')).join('/');
}

function rewriteMediaUrl(raw) {
  if (!raw) return null;
  let u = raw.trim();
  if (u.startsWith('data:')) return null;

  // Unwrap ShortPixel CDN or relative ShortPixel strings
  const sp = u.match(/thegrandpavilion\.com\.au\/(wp-(?:content|includes)\/[^\s"'`<>()\\?#]+)/i);
  if (sp) {
    u = 'https://thegrandpavilion.com.au/' + sp[1];
  }

  if (/^https?:\/\/(?:www\.)?thegrandpavilion\.com\.au\/(wp-(?:content|includes)\/.+)/i.test(u)) {
    const pathname = '/' + u.replace(/^https?:\/\/(?:www\.)?thegrandpavilion\.com\.au\//i, '').split('?')[0].split('#')[0];
    if (publicFileExists(pathname)) return toSafeLocalPath(pathname);
    // Try stripping WordPress -WxH thumbnail suffix
    const orig = pathname.replace(/-\d+x\d+(\.[a-z0-9]+)$/i, '$1');
    if (orig !== pathname && publicFileExists(orig)) return toSafeLocalPath(orig);
    return toSafeLocalPath(pathname);
  }

  if (u.startsWith('/wp-content/') || u.startsWith('/wp-includes/')) {
    const pathname = u.split('?')[0].split('#')[0];
    if (publicFileExists(pathname)) return toSafeLocalPath(pathname);
    const orig = pathname.replace(/-\d+x\d+(\.[a-z0-9]+)$/i, '$1');
    if (orig !== pathname && publicFileExists(orig)) return toSafeLocalPath(orig);
    return toSafeLocalPath(pathname);
  }

  // Check if external file was mirrored in public/external/
  try {
    const parsed = new URL(u);
    const extPath = `/external/${parsed.hostname}${parsed.pathname}`;
    if (publicFileExists(extPath)) return toSafeLocalPath(extPath);
  } catch {}

  return u;
}

function rewriteInternalHref(raw) {
  if (!raw) return raw;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('#') || /^(mailto|tel|javascript):/i.test(trimmed)) return trimmed;
  if (/^https?:\/\/(?:www\.)?thegrandpavilion\.com\.au\/wp-content\//i.test(trimmed)) {
    return rewriteMediaUrl(trimmed) || trimmed;
  }
  try {
    const u = new URL(trimmed, 'https://thegrandpavilion.com.au');
    if (u.hostname === 'thegrandpavilion.com.au' || u.hostname === 'www.thegrandpavilion.com.au') {
      return (u.pathname || '/') + (u.search || '') + (u.hash || '');
    }
  } catch {}
  return trimmed;
}

function cleanHtml(rawHtml) {
  if (!rawHtml) return '';
  const $ = load(`<div id="__root__">${rawHtml}</div>`);
  const root = $('#__root__');

  root.find('script, style, noscript, #xmas-lights, #xmas-snow-canvas, #xmas-snow-toggle, #xmas3-floating-santa').remove();

  root.find('img').each((_, el) => {
    const rawSrc = $(el).attr('src') || $(el).attr('data-src') || $(el).attr('data-lazy-src') || '';
    const newSrc = rewriteMediaUrl(rawSrc);
    if (newSrc) $(el).attr('src', newSrc);
    $(el).removeAttr('srcset');
    $(el).removeAttr('data-srcset');
    $(el).removeAttr('sizes');
    $(el).removeAttr('data-src');
    $(el).removeAttr('data-lazy-src');
    $(el).attr('loading', 'lazy');
  });

  root.find('a[href]').each((_, el) => {
    const href = $(el).attr('href');
    const rewritten = rewriteInternalHref(href);
    if (rewritten) $(el).attr('href', rewritten);
  });

  root.find('[style]').each((_, el) => {
    const st = $(el).attr('style') || '';
    const next = st.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi, (_, q, urlVal) => {
      const rw = rewriteMediaUrl(urlVal) || urlVal;
      return `url(${q}${rw}${q})`;
    });
    $(el).attr('style', next);
  });

  return (root.html() || '').trim();
}

function cleanSeo(seo) {
  if (!seo) return null;
  const og = { ...(seo.openGraph || {}) };
  if (og['og:image']) og['og:image'] = rewriteMediaUrl(og['og:image']) || og['og:image'];
  const tw = { ...(seo.twitter || {}) };
  if (tw['twitter:image']) tw['twitter:image'] = rewriteMediaUrl(tw['twitter:image']) || tw['twitter:image'];
  return {
    title: seo.title || null,
    metaDescription: seo.metaDescription || null,
    robots: seo.robots || null,
    canonical: seo.canonical ? rewriteInternalHref(seo.canonical) : null,
    keywords: seo.keywords || null,
    googleSiteVerification: seo.googleSiteVerification || null,
    openGraph: og,
    twitter: tw,
    article: seo.article || {},
    jsonLd: seo.jsonLd || []
  };
}

// 1. Compile HOME
console.log('Compiling home.json...');
{
  const homeHtml = fs.readFileSync(path.join(EXPORT_DIR, 'raw-html', 'index.html'), 'utf8');
  const homePageJson = readJson(path.join(EXPORT_DIR, 'pages', 'index.json'));
  const $ = load(homeHtml);

  const heroSlides = [];
  $('.full-height-slider .swiper-slide').each((_, el) => {
    const style = $(el).find('.bg').attr('style') || '';
    const bgMatch = style.match(/url\(\s*['"]?([^'")]+)['"]?\s*\)/i);
    heroSlides.push({
      backgroundImage: bgMatch ? rewriteMediaUrl(bgMatch[1]) : '/wp-content/uploads/2026/07/Gemini_Generated_Image_olyqjxolyqjxolyq-scaled.png',
      title: $(el).find('.title').text().trim(),
      subtitle: $(el).find('.sub-title').text().trim(),
      description: $(el).find('.simple-text').text().replace(/\s+/g, ' ').trim()
    });
  });

  // Home About section
  const aboutHeading = $('.homeabout .heading .title, .homeabout h1').first().text().replace(/\s+/g, ' ').trim();
  const aboutIntro = $('.homeabout .desc').first().text().replace(/\s+/g, ' ').trim();
  const aboutCards = [];
  $('.homeabout .content-col').each((_, el) => {
    const img = rewriteMediaUrl($(el).find('img').attr('src'));
    const subheading = $(el).find('.subheading').text().trim();
    const heading = $(el).find('.heading').text().trim();
    const desc = $(el).find('.desc').text().replace(/\s+/g, ' ').trim();
    if (heading || desc || img) {
      aboutCards.push({ image: img, subheading, heading, description: desc });
    }
  });

  // Daily Specials
  const specialsBgStyle = $('.home-menu').first().attr('style') || '';
  const specialsBgMatch = specialsBgStyle.match(/url\(\s*['"]?([^'")]+)['"]?\s*\)/i);
  const specialsHeading = $('.home-menu').first().find('.heading .title').text().trim() || 'Check Our Daily Specials';
  const dailySpecials = [];
  $('.home-menu').first().find('li.menu').each((_, el) => {
    const title = $(el).find('.title').text().trim();
    const description = $(el).find('.desc').text().replace(/\s+/g, ' ').trim();
    const price = $(el).find('.price').text().trim();
    if (title) dailySpecials.push({ title, description, price: price || null });
  });

  // Gallery
  const galleryHeading = $('.homegallery .heading .title').text().trim() || 'Our Gallery';
  const gallerySubtitle = $('.homegallery .desc').first().text().replace(/\s+/g, ' ').trim();
  const galleryImages = [];
  $('.homegallery img').each((_, el) => {
    const src = rewriteMediaUrl($(el).attr('src'));
    const alt = $(el).attr('alt') || 'The Grand Pavilion Dish';
    if (src) galleryImages.push({ src, alt });
  });

  // FAQs (prefer JSON-LD FAQPage if present, else DOM)
  const faqSchema = (homePageJson.seo?.jsonLd || []).find(j => j['@type'] === 'FAQPage');
  const faqs = (faqSchema?.mainEntity || []).map(q => ({
    question: q.name,
    answer: q.acceptedAnswer?.text || ''
  }));

  // Testimonials
  const testimonialsHeading = $('.home-menu').last().find('.heading .title').text().trim() || 'Our Guestbook';
  const testimonials = [];
  $('.home-menu').last().find('.swiper-slide').each((_, el) => {
    const quote = $(el).find('p, .simple-text, .desc').first().text().replace(/\s+/g, ' ').trim();
    const author = $(el).find('.author, .name, h4, h5, .title').last().text().replace(/\s+/g, ' ').trim();
    const fullText = $(el).text().replace(/\s+/g, ' ').trim();
    if (quote || fullText) {
      testimonials.push({
        quote: quote || fullText,
        author: author && author !== quote ? author : ''
      });
    }
  });

  writeJson('home.json', {
    seo: cleanSeo(homePageJson.seo),
    heroSlides,
    about: {
      heading: aboutHeading,
      intro: aboutIntro,
      cards: aboutCards
    },
    specials: {
      heading: specialsHeading,
      backgroundImage: specialsBgMatch ? rewriteMediaUrl(specialsBgMatch[1]) : '/wp-content/uploads/2021/05/bgfoodicon.png',
      items: dailySpecials
    },
    gallery: {
      heading: galleryHeading,
      subtitle: gallerySubtitle,
      images: galleryImages
    },
    faqs,
    testimonials: {
      heading: testimonialsHeading,
      items: testimonials
    }
  });
}

// 2. Compile OUR MENU
console.log('Compiling our-menu.json...');
{
  const html = fs.readFileSync(path.join(EXPORT_DIR, 'raw-html', 'our-menu', 'index.html'), 'utf8');
  const pageJson = readJson(path.join(EXPORT_DIR, 'pages', 'our-menu.json'));
  const $ = load(html);

  const categories = [];
  $('.vs-category-box').each((_, box) => {
    const id = $(box).attr('id') || '';
    const eyebrow = $(box).find('.vs-box-eyebrow').first().text().trim();
    const title = $(box).find('.vs-box-title').first().text().trim();
    const meta = $(box).find('.vs-box-meta').first().text().trim();
    const isBanquet = $(box).hasClass('vs-category-box--banquet');

    const banquetRows = [];
    if (isBanquet) {
      $(box).find('.vs-banquet-row').each((_, r) => {
        banquetRows.push({
          course: $(r).find('.vs-banquet-course').text().trim(),
          dish: $(r).find('.vs-banquet-dish').text().trim(),
          note: $(r).find('.vs-banquet-note').text().replace(/\s+/g, ' ').trim() || null
        });
      });
    }

    const items = [];
    $(box).find('article.vs-dish-entry').each((_, art) => {
      const name = $(art).find('.vs-dish-name').text().trim();
      const price = $(art).find('.vs-dish-price').text().trim() || null;
      const tags = $(art).find('.vs-dish-tag').map((_, t) => $(t).text().trim()).get();
      const description = $(art).find('.vs-dish-copy').text().replace(/\s+/g, ' ').trim();
      const isGf = $(art).attr('data-gf') === 'true';
      const spice = ($(art).attr('data-spice') || '').trim() || null;
      items.push({ name, price, tags, description, isGf, spice });
    });

    categories.push({ id, eyebrow, title, meta, isBanquet, banquetRows, items });
  });

  writeJson('our-menu.json', {
    seo: cleanSeo(pageJson.seo),
    breadcrumbs: pageJson.breadcrumbs || [],
    categories
  });
}

// 3. Compile WARNERS BAY MENU
console.log('Compiling warners-bay-menu.json...');
{
  const html = fs.readFileSync(path.join(EXPORT_DIR, 'raw-html', 'warners-bay-menu', 'index.html'), 'utf8');
  const pageJson = readJson(path.join(EXPORT_DIR, 'pages', 'warners-bay-menu.json'));
  const $ = load(html);

  const sections = [];
  $('.menulist .maindiv').each((_, div) => {
    const id = $(div).attr('id') || '';
    const title = $(div).find('.maintitle h4, .maintitle').first().text().replace(/\s+/g, ' ').trim();
    const items = [];
    $(div).find('.mainset').each((_, set) => {
      const img = rewriteMediaUrl($(set).find('img').attr('src'));
      const name = $(set).find('.menurec h5').first().text().replace(/\s+/g, ' ').trim();
      const price = $(set).find('.menurec span, .price').first().text().replace(/\s+/g, ' ').trim() || null;
      const description = $(set).find('.menurec p').first().text().replace(/\s+/g, ' ').trim() || $(set).find('.menurec').clone().children('h5, span').remove().end().text().replace(/\s+/g, ' ').trim();
      if (name) items.push({ name, price, description, image: img });
    });
    if (title || items.length) sections.push({ id, title, items });
  });

  writeJson('warners-bay-menu.json', {
    seo: cleanSeo(pageJson.seo),
    h1: pageJson.content?.h1?.[0] || 'Menu – Warners Bay: The Grand Pavilion',
    sections
  });
}

// 4. Compile CATERING
console.log('Compiling catering.json...');
{
  const html = fs.readFileSync(path.join(EXPORT_DIR, 'raw-html', 'catering', 'index.html'), 'utf8');
  const pageJson = readJson(path.join(EXPORT_DIR, 'pages', 'catering.json'));
  const $ = load(html);
  const sec = $('section.gp-catering-section');

  const packages = [];
  sec.find('.gp-package-card').each((_, card) => {
    const name = $(card).find('.gp-package-name').text().trim();
    const price = $(card).find('.gp-package-price').text().trim();
    const per = $(card).find('.gp-package-per').text().trim();
    const rows = $(card).find('.gp-package-rows li').map((_, li) => {
      const strong = $(li).find('strong').text().trim();
      const rest = $(li).clone().children('strong').remove().end().text().trim();
      return { label: strong || $(li).text().trim(), detail: strong ? rest : '' };
    }).get();
    const featured = $(card).hasClass('gp-package-card--featured') || $(card).hasClass('featured') || $(card).find('.gp-package-badge').length > 0;
    const badge = $(card).find('.gp-package-badge').text().trim() || null;
    if (name) packages.push({ name, price, per, rows, featured, badge });
  });

  // Also grab full cleaned catering section HTML as fallback / rich sections (starter/main/rice/dessert lists)
  const extraHtml = cleanHtml(sec.html() || '');

  writeJson('catering.json', {
    seo: cleanSeo(pageJson.seo),
    eyebrow: sec.find('.gp-catering-eyebrow, .gp-hero-eyebrow').first().text().trim() || 'The Grand Pavilion',
    title: sec.find('h1, h2').first().text().replace(/\s+/g, ' ').trim() || 'Catering Menu & Packages',
    subtitle: sec.find('p').first().text().replace(/\s+/g, ' ').trim(),
    packages,
    sectionHtml: extraHtml
  });
}

// 5. Compile OFFERS
console.log('Compiling offers.json...');
{
  const html = fs.readFileSync(path.join(EXPORT_DIR, 'raw-html', 'offers', 'index.html'), 'utf8');
  const pageJson = readJson(path.join(EXPORT_DIR, 'pages', 'offers.json'));
  const $ = load(html);
  const banners = [];
  $('section.offer-banner img').each((_, el) => {
    const src = rewriteMediaUrl($(el).attr('src'));
    const alt = $(el).attr('alt') || 'Special Offer';
    if (src) banners.push({ src, alt });
  });
  writeJson('offers.json', {
    seo: cleanSeo(pageJson.seo),
    h1: pageJson.content?.h1?.[0] || 'Offers',
    banners
  });
}

// 6. Compile Remaining Core PAGES
console.log('Compiling pages.json...');
{
  const coreSlugs = [
    'about-us',
    'contact-us',
    'warners-bay',
    'book-a-table',
    'thank-you',
    'theme-options',
    'blog',
    'best-chicken-in-warners-bay',
    'best-lamb-in-warners-bay',
    'best-paneer-dish-in-warners-bay',
    'best-vegetable-in-warners-bay',
    'best-prawn-in-warners-bay',
    'chicken-tikka-masala-in-warners-bay'
  ];

  const pagesMap = {};
  for (const slug of coreSlugs) {
    const pageJson = readJson(path.join(EXPORT_DIR, 'pages', `${slug}.json`));
    const rawHtml = fs.readFileSync(path.join(EXPORT_DIR, 'raw-html', slug, 'index.html'), 'utf8');
    const $ = load(rawHtml);

    let bodyHtml = '';
    if (slug === 'thank-you') {
      bodyHtml = $('.container.main').html() || pageJson.content?.mainHtml || '';
    } else {
      bodyHtml = pageJson.content?.mainHtml || '';
    }

    const iframes = $('iframe').map((_, el) => ({
      src: $(el).attr('src') || $(el).attr('data-src') || null,
      title: $(el).attr('title') || 'Embedded Content'
    })).get().filter(i => i.src && !i.src.includes('recaptcha'));

    pagesMap[slug] = {
      slug,
      path: `/${slug}/`,
      seo: cleanSeo(pageJson.seo),
      h1: pageJson.content?.h1?.[0] || $('h1').first().text().trim() || pageJson.seo?.title || slug,
      breadcrumbs: pageJson.breadcrumbs || [],
      contentHtml: cleanHtml(bodyHtml),
      contentText: pageJson.content?.mainText || '',
      images: (pageJson.media?.images || []).map(im => ({ ...im, src: rewriteMediaUrl(im.src) })).filter(im => im.src && !im.src.endsWith('logo.png')),
      iframes,
      wpData: pageJson.wpData || null
    };
  }
  writeJson('pages.json', pagesMap);
}

// 7. Compile ALL 284 POSTS
console.log('Compiling posts.json...');
{
  const wpPosts = readJson(path.join(EXPORT_DIR, 'wp-api', 'posts.json'));
  const wpMedia = readJson(path.join(EXPORT_DIR, 'wp-api', 'media.json'));
  const wpCats = readJson(path.join(EXPORT_DIR, 'wp-api', 'categories.json'));
  const wpTags = readJson(path.join(EXPORT_DIR, 'wp-api', 'tags.json'));

  const mediaById = new Map(wpMedia.map(m => [m.id, m]));
  const catById = new Map(wpCats.map(c => [c.id, { id: c.id, name: c.name, slug: c.slug }]));
  const tagById = new Map(wpTags.map(t => [t.id, { id: t.id, name: t.name, slug: t.slug }]));

  const compiledPosts = wpPosts.map(p => {
    let pageJson = null;
    const candidatePath = path.join(EXPORT_DIR, 'pages', `${p.slug}.json`);
    if (fs.existsSync(candidatePath)) {
      pageJson = readJson(candidatePath);
    }

    const mediaItem = p.featured_media ? mediaById.get(p.featured_media) : null;
    let featuredImage = mediaItem?.source_url ? rewriteMediaUrl(mediaItem.source_url) : null;
    const featuredAlt = mediaItem?.alt_text || p.title?.rendered || '';

    // Check raw HTML for clean article body or use WP rendered content
    let rawArticleHtml = p.content?.rendered || '';
    if (fs.existsSync(path.join(EXPORT_DIR, 'raw-html', p.slug, 'index.html'))) {
      const postHtml = fs.readFileSync(path.join(EXPORT_DIR, 'raw-html', p.slug, 'index.html'), 'utf8');
      const $ = load(postHtml);
      const entryContent = $('.entry-content').first();
      if (entryContent.length && entryContent.text().trim().length > 50) {
        rawArticleHtml = entryContent.html() || rawArticleHtml;
      }
      if (!featuredImage) {
        const ogImg = $('meta[property="og:image"]').attr('content');
        if (ogImg) featuredImage = rewriteMediaUrl(ogImg);
      }
    }

    const excerptText = load(`<div>${p.excerpt?.rendered || ''}</div>`).text().replace(/\s+/g, ' ').trim();
    const titleText = load(`<div>${p.title?.rendered || ''}</div>`).text().trim();
    const plainText = load(`<div>${rawArticleHtml}</div>`).text().replace(/\s+/g, ' ').trim();
    const wordCount = plainText ? plainText.split(/\s+/).length : 0;

    return {
      id: p.id,
      slug: p.slug,
      title: titleText,
      date: p.date,
      modified: p.modified,
      excerpt: excerptText,
      readingTimeMinutes: Math.max(1, Math.ceil(wordCount / 200)),
      featuredImage,
      featuredAlt,
      categories: (p.categories || []).map(id => catById.get(id)).filter(Boolean),
      tags: (p.tags || []).map(id => tagById.get(id)).filter(Boolean),
      contentHtml: cleanHtml(rawArticleHtml),
      seo: cleanSeo(pageJson?.seo) || {
        title: `${titleText} - The Grand Pavilion`,
        metaDescription: excerptText.slice(0, 160),
        robots: 'index, follow',
        canonical: `/${p.slug}/`,
        openGraph: {
          'og:title': titleText,
          'og:description': excerptText.slice(0, 160),
          ...(featuredImage && { 'og:image': featuredImage })
        },
        twitter: {},
        article: {},
        jsonLd: []
      }
    };
  });

  // Sort newest first
  compiledPosts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  writeJson('posts.json', compiledPosts);
  console.log(`   Compiled ${compiledPosts.length} posts.`);
}

// 8. Compile TAXONOMIES (Categories, Tags, Date Archives)
console.log('Compiling taxonomies.json...');
{
  const wpCats = readJson(path.join(EXPORT_DIR, 'wp-api', 'categories.json'));
  const wpTags = readJson(path.join(EXPORT_DIR, 'wp-api', 'tags.json'));
  const crawlResults = readJson(path.join(EXPORT_DIR, 'crawl-results.json'));

  const categories = wpCats.map(c => {
    const pj = fs.existsSync(path.join(EXPORT_DIR, 'pages', 'category', `${c.slug}.json`))
      ? readJson(path.join(EXPORT_DIR, 'pages', 'category', `${c.slug}.json`))
      : null;
    return {
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description || '',
      count: c.count,
      seo: cleanSeo(pj?.seo)
    };
  });

  const tags = wpTags.map(t => {
    const pj = fs.existsSync(path.join(EXPORT_DIR, 'pages', 'tag', `${t.slug}.json`))
      ? readJson(path.join(EXPORT_DIR, 'pages', 'tag', `${t.slug}.json`))
      : null;
    return {
      id: t.id,
      name: t.name,
      slug: t.slug,
      description: t.description || '',
      count: t.count,
      seo: cleanSeo(pj?.seo)
    };
  });

  const dateArchives = [];
  for (const r of crawlResults) {
    const m = r.route?.match(/^(\d{4})\\(\d{2})$/) || r.route?.match(/^(\d{4})\/(\d{2})$/);
    if (m && r.status === 200) {
      const pj = fs.existsSync(path.join(EXPORT_DIR, r.jsonFile)) ? readJson(path.join(EXPORT_DIR, r.jsonFile)) : null;
      dateArchives.push({
        year: m[1],
        month: m[2],
        seo: cleanSeo(pj?.seo)
      });
    }
  }

  writeJson('taxonomies.json', { categories, tags, dateArchives });
}

// 9. Compile WEB STORIES
console.log('Compiling web-stories.json...');
{
  const wsList = readJson(path.join(EXPORT_DIR, 'wp-api', 'web-stories.json'));
  const compiledStories = wsList.map(ws => {
    const pjPath = path.join(EXPORT_DIR, 'pages', 'web-stories', `${ws.slug}.json`);
    const pj = fs.existsSync(pjPath) ? readJson(pjPath) : null;
    const rawPath = path.join(EXPORT_DIR, 'raw-html', 'web-stories', ws.slug, 'index.html');
    const slides = [];
    if (fs.existsSync(rawPath)) {
      const $ = load(fs.readFileSync(rawPath, 'utf8'));
      $('amp-story-page').each((i, el) => {
        const imgs = $(el).find('amp-img').map((_, im) => rewriteMediaUrl($(im).attr('src'))).get().filter(Boolean);
        const texts = $(el).find('h1, h2, h3, p').map((_, t) => $(t).text().replace(/\s+/g, ' ').trim()).get().filter(Boolean);
        slides.push({
          index: i,
          id: $(el).attr('id') || `slide-${i + 1}`,
          images: imgs,
          texts
        });
      });
    }
    return {
      id: ws.id,
      slug: ws.slug,
      title: load(`<div>${ws.title?.rendered || ''}</div>`).text().trim(),
      date: ws.date,
      modified: ws.modified,
      slides,
      seo: cleanSeo(pj?.seo)
    };
  });
  writeJson('web-stories.json', compiledStories);
}

// 10. Compile REDIRECTS & SITE CONFIG
console.log('Compiling redirects.json & site.json...');
{
  const rawRedirects = readJson(path.join(EXPORT_DIR, 'global', 'redirects.json'));
  const nav = readJson(path.join(EXPORT_DIR, 'global', 'navigation-and-layout.json'));
  const homeSeo = readJson(path.join(EXPORT_DIR, 'pages', 'index.json')).seo;

  const cleanRedirects = [];
  const seenSrc = new Set();
  for (const r of rawRedirects) {
    const srcPath = new URL(r.from).pathname;
    if (seenSrc.has(srcPath)) continue;
    seenSrc.add(srcPath);
    let dest = r.to;
    try {
      const u = new URL(r.to);
      if (u.hostname === 'thegrandpavilion.com.au' || u.hostname === 'www.thegrandpavilion.com.au') {
        dest = u.pathname;
      }
    } catch {}
    if (dest !== srcPath) {
      cleanRedirects.push({
        source: srcPath.endsWith('/') && srcPath.length > 1 ? srcPath.slice(0, -1) : srcPath,
        destination: dest,
        permanent: true
      });
    }
  }
  writeJson('redirects.json', cleanRedirects);

  const restaurantSchema = (homeSeo?.jsonLd || []).find(j => j['@type'] === 'Restaurant') || null;
  if (restaurantSchema && restaurantSchema.image) {
    restaurantSchema.image = rewriteMediaUrl(restaurantSchema.image) || restaurantSchema.image;
  }

  writeJson('site.json', {
    name: 'The Grand Pavilion',
    tagline: 'Indian Restaurant in Warners Bay, NSW',
    url: 'https://thegrandpavilion.com.au',
    logo: '/wp-content/uploads/2021/05/logo.png',
    favicon: '/wp-content/uploads/2021/05/favicon.jpg',
    internalBanner: '/wp-content/uploads/2021/05/internal-banner.jpg',
    orderOnlineUrl: 'https://thegrandpavilion-warnerbay.twirll.com/menu',
    googleSiteVerification: homeSeo?.googleSiteVerification || 'cx97dnyLV8m9dR4wG8Tx5iZodxguJQz-MGyxjhyo9pc',
    branch: {
      name: 'Warners Bay',
      address: '452 The Esplanade, Warners Bay, NSW – 2282, AU',
      phones: ['+61249480092', '+61249480093'],
      email: 'contact@tgpwb.com.au',
      altEmail: 'contact@tgpeb.com.au',
      hours: 'Open Daily: 10:00 AM – 10:00 PM'
    },
    socials: [
      { name: 'Facebook', url: 'https://www.facebook.com/thegrandpavilion.com.au/' },
      { name: 'Instagram', url: 'https://www.instagram.com/thegrandpavilionaus/' },
      { name: 'YouTube', url: 'https://www.youtube.com/@thegrandpavilion5636/featured' }
    ],
    navigation: [
      { label: 'Home', href: '/' },
      { label: 'About Us', href: '/about-us/' },
      {
        label: 'Menu',
        href: '/warners-bay-menu/',
        children: [
          { label: 'Warners Bay Menu', href: '/warners-bay-menu/' },
          { label: 'Best Chicken in Warners Bay', href: '/best-chicken-in-warners-bay/' },
          { label: 'Best Lamb in Warners Bay', href: '/best-lamb-in-warners-bay/' },
          { label: 'Best Paneer Dish in Warners Bay', href: '/best-paneer-dish-in-warners-bay/' },
          { label: 'Best Vegetable in Warners Bay', href: '/best-vegetable-in-warners-bay/' },
          { label: 'Best Prawn in Warners Bay', href: '/best-prawn-in-warners-bay/' },
          { label: 'Chicken Tikka Masala in Warners Bay', href: '/chicken-tikka-masala-in-warners-bay/' }
        ]
      },
      { label: 'Our Menu', href: '/our-menu/' },
      { label: 'Catering', href: '/catering/' },
      { label: 'Offers', href: '/offers/' },
      { label: 'Blog', href: '/blog/' },
      { label: 'Contact Us', href: '/contact-us/' }
    ],
    restaurantSchema,
    footerText: nav.footerText || []
  });
}

console.log('\nAll src/data/*.json compiled successfully!');
