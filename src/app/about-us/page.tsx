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
    title: 'Indian food in Sydney | Indian Restaurant Central Coast: The Grand Pavilion',
    path: '/about-us/',
  });
}

const STORY_PILLARS = [
  {
    eyebrow: 'Enjoy!',
    title: 'Food Lover',
    desc: 'We offer the perfect place for food lovers to come and enjoy a tasty meal with family, colleagues, friends, or alone.',
  },
  {
    eyebrow: '100%',
    title: 'Best Quality',
    desc: 'We uphold the highest standards by serving the customer with quality meals. All the ingredients are fresh every time you come to enjoy the meal.',
  },
  {
    eyebrow: 'Safety',
    title: 'All the time',
    desc: 'Amidst the given scenario, we as a team follow all the necessary safety guidelines of COVID-19. We provide a safe and hygienic place to dine in.',
  },
  {
    eyebrow: 'Excellent',
    title: 'Customer-Service',
    desc: 'All the meals are served by our well-trained and professional staff. Just tell them what all you need, and they will get it for you.',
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
              Indian food in Sydney, The Grand Pavilion is the result of hardworking people who
              practice keeping the traditional touch alive in the meal with a modern twist.
              Top-rated restaurants are known for their homestyle taste and welcoming service.
              This is what our team always strives to achieve every day.
            </p>
          </div>

          <div className="mt-12 grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <img
                src="/wp-content/uploads/2022/03/pic.png"
                alt="The Grand Pavilion Restaurant"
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
