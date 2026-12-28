import type { Metadata } from 'next';
import { getPageBySlug } from '@/lib/data';
import { getDynamicPageSeo, getFaqSectionDynamic } from '@/lib/content';
import { buildMetadata } from '@/lib/seo';
import { PageBanner } from '@/components/PageBanner';
import { FaqSection } from '@/components/FaqSection';

export async function generateMetadata(): Promise<Metadata> {
  const page = getPageBySlug('about-us');
  const seo = await getDynamicPageSeo('about-us', page?.seo);
  return buildMetadata(seo, {
    title: 'About Our Warners Bay Restaurant | The Grand Pavilion',
    path: '/about-us/',
  });
}

const STORY_PILLARS = [
  {
    eyebrow: 'Enjoy!',
    title: 'Food Lover',
    desc: 'We offer a welcoming waterfront destination in Warners Bay for food lovers to share authentic Indian meals with family, colleagues, and friends.',
  },
  {
    eyebrow: '100%',
    title: 'Best Quality',
    desc: 'We uphold the highest culinary standards by cooking every curry and tandoori dish fresh to order using carefully sourced spices and seasonal produce.',
  },
  {
    eyebrow: 'Heritage',
    title: 'Expert Chefs',
    desc: 'Founded by experienced hospitality professionals and skilled North and South Indian chefs, we craft heirloom flavours tailored to Australian diners.',
  },
  {
    eyebrow: 'Excellent',
    title: 'Customer-Service',
    desc: 'From dietary guidance to mild, medium, or hot spice adjustments, our attentive dining room team ensures every visit is effortless.',
  },
];

const HIGHLIGHTS = [
  {
    title: 'Daily Fresh Meal',
    img: '/wp-content/uploads/2021/05/Daily-Fresh-Meal.png',
    desc: 'We are here to offer you different yet fresh meals every day. All thanks to our creative chefs who make sure customers get what they want!',
  },
  {
    title: 'Fresh Ingredient',
    img: '/wp-content/uploads/2021/05/Fresh-Ingredient.png',
    desc: 'Healthy food is what our body needs, and it can only come from fresh ingredients. So we serve your food with a hint of freshness.',
  },
  {
    title: 'Tasty Chicken',
    img: '/wp-content/uploads/2021/05/Tasty-Chicken.png',
    desc: 'It would not be wrong to say that our Indian restaurant is well known for preparing mouth-watering chicken dishes.',
  },
  {
    title: 'Talented Chef',
    img: '/wp-content/uploads/2021/05/Talented-chef.png',
    desc: 'The credit goes to our talented chefs who put their heart and soul into cooking tasty Indian food.',
  },
  {
    title: 'Vegetarian Meal',
    img: '/wp-content/uploads/2021/05/Vegetarian-Meal.png',
    desc: 'Enjoy authentic vegetarian dishes cooked with handpicked spices, paneer, lentils, and fresh garden produce.',
  },
  {
    title: 'Perfect Ambiance',
    img: '/wp-content/uploads/2021/05/Perfect-Ambiance.png',
    desc: 'Experience warm hospitality and welcoming waterfront dining in Warners Bay, NSW.',
  },
];

export default async function AboutUsPage() {
  const faqSection = await getFaqSectionDynamic('about-us');

  return (
    <>
      <PageBanner title="About Us" breadcrumbs={[{ label: 'About Us' }]} />

      {/* Section 1: Welcome + Left Photo + 2x2 Editorial Pillars (#fcfcfc) */}
      <section className="bg-[#fcfcfc] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="font-display text-4xl font-semibold text-[#464646] sm:text-5xl">
              Welcome to The Grand Pavilion
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#555]">
              Situated at 452 The Esplanade in Warners Bay on Lake Macquarie, The Grand Pavilion
              blends traditional Indian culinary heritage with contemporary Australian hospitality.
              Our chefs roast whole spices in-house every day to deliver rich, homestyle curries,
              smoky tandoori specialities, and warm bedside table service.
            </p>
          </div>

          <div className="mt-12 grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <img
                src="/wp-content/uploads/2022/03/pic.webp"
                alt="The Grand Pavilion Restaurant"
                width={649}
                height={510}
                decoding="async"
                className="mx-auto w-full object-cover"
              />
            </div>

            <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:col-span-6">
              {STORY_PILLARS.map((item) => (
                <div key={item.title} className="text-center">
                  <div className="font-display text-3xl text-[#c79a39]">{item.eyebrow}</div>
                  <h3 className="font-display mt-1 text-4xl font-semibold text-[#464646]">
                    {item.title}
                  </h3>
                  <img
                    src="/wp-content/uploads/2021/05/line.png"
                    alt=""
                    className="mx-auto my-3 h-[11px] w-[149px] object-contain"
                  />
                  <p className="px-2 text-sm leading-relaxed text-[#555]">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: 6 Icon Features (White Flat Cards with Great Vibes + Line Divider) */}
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {HIGHLIGHTS.map((h) => (
              <div key={h.title} className="text-center">
                <img
                  src={h.img}
                  alt={h.title}
                  className="mx-auto h-14 w-auto object-contain"
                />
                <h3 className="font-display mt-4 text-4xl font-semibold text-[#464646]">
                  {h.title}
                </h3>
                <img
                  src="/wp-content/uploads/2021/05/line.png"
                  alt=""
                  className="mx-auto my-3 h-[11px] w-[149px] object-contain"
                />
                <p className="mx-auto max-w-sm text-sm leading-relaxed text-[#555]">{h.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {faqSection?.enabled && faqSection.items.length > 0 && (
        <FaqSection
          eyebrow={faqSection.eyebrow}
          heading={faqSection.heading}
          items={faqSection.items}
          enabled={faqSection.enabled}
        />
      )}
    </>
  );
}
