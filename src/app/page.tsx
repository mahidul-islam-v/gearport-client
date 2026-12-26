import {
  ArrowUpRight,
  CalendarDays,
  CircleCheck,
  MapPin,
  Search,
  ShieldCheck,
  Star,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import { EquipmentCard } from "@/components/marketplace/equipment-card";
import { GearSearch } from "@/components/marketplace/gear-search";
import { Reveal, RevealScope } from "@/components/marketplace/reveal";
import { RetryListings } from "@/components/marketplace/retry-listings";
import { SiteFooter, SiteHeader } from "@/components/site/site-chrome";
import {
  catalogHref,
  categories,
  bdt,
  equipmentPath,
  rentalUnits,
  type Data,
  type EquipmentSummary,
} from "@/features/marketplace/equipment";
import { marketplaceRequest } from "@/features/marketplace/api";

export const dynamic = "force-dynamic";

const popular = [
  { label: "Cameras", href: catalogHref({ category: "photography" }) },
  { label: "Power tools", href: catalogHref({ category: "construction" }) },
  {
    label: "Camping gear",
    href: catalogHref({ category: "camping-outdoors" }),
  },
];

const guide = [
  {
    title: "Find nearby gear",
    copy: "Browse reviewed listings and compare daily rates from local owners.",
    icon: Search,
  },
  {
    title: "Pick your dates",
    copy: "Choose the quantity and rental period. See the full cost before you pay.",
    icon: CalendarDays,
  },
  {
    title: "Pay securely",
    copy: "Check out through Stripe and keep your receipt with your rental history.",
    icon: ShieldCheck,
  },
];

const reviews = [
  {
    quote: "The camera was ready before our sunrise shoot.",
    renter: "Asha",
    city: "Dhaka",
  },
  {
    quote: "I could see the full price for both days up front.",
    renter: "Rafi",
    city: "Dhaka",
  },
  {
    quote: "We found a tent close to our Sylhet pickup.",
    renter: "Nila",
    city: "Sylhet",
  },
  {
    quote: "The speaker was perfect for our rooftop event.",
    renter: "Imran",
    city: "Dhaka",
  },
];

function AllEquipment() {
  return (
    <Link className="text-link section-link" href="/equipment">
      All equipment <ArrowUpRight aria-hidden="true" />
    </Link>
  );
}

async function HomeListings({ kind }: { kind: "featured" | "recent" }) {
  const result = await marketplaceRequest<Data<EquipmentSummary[]>>(
    `/api/equipment/${kind}`,
  );
  if (!result.ok)
    return (
      <div className="home-listing-state">
        <p role="status">
          {kind === "featured"
            ? "Featured equipment"
            : "Recently added equipment"}{" "}
          is temporarily unavailable.
        </p>
        <RetryListings />
      </div>
    );
  if (!result.value.data.length)
    return <p role="status">No listings to show yet.</p>;

  if (kind === "featured")
    return (
      <div className="equipment-grid">
        {result.value.data.map((item) => (
          <Reveal key={item.id}>
            <EquipmentCard item={item} variant="home" />
          </Reveal>
        ))}
      </div>
    );

  return result.value.data.map((item) => (
    <Link
      key={item.id}
      className="recent-item"
      href={equipmentPath(item.id)}
      prefetch={false}
    >
      <Image src={item.image.src} alt="" width={104} height={104} />
      <span className="recent-item-text">
        <strong>{item.name}</strong>
        <span>{bdt(item.dailyRate)} / day</span>
        {item.rentalType !== "daily" ? (
          <span>
            {bdt(item.price)} / {rentalUnits[item.rentalType]}
          </span>
        ) : null}
      </span>
      <ArrowUpRight aria-hidden="true" />
    </Link>
  ));
}

export default function Home() {
  return (
    <>
      <div className="home-page">
        <RevealScope>
          <SiteHeader page="home" photo />
          <main id="main-content" className="home-main" tabIndex={-1}>
            <div className="home-opening fixed-dark">
              <Image
                className="hero-image"
                src="/images/home/0.jpg"
                alt=""
                fill
                preload
                sizes="(max-width: 767px) 680px, 100vw"
                quality={85}
              />

              <section className="hero wrap" aria-labelledby="hero-title">
                <Reveal className="hero-intro">
                  <h1 id="hero-title" tabIndex={-1}>
                    Rent with <span>confidence.</span>
                  </h1>
                  <p>
                    Find cameras, tools and outdoor gear from local owners
                    <br className="hero-desktop-break" /> across Bangladesh.
                  </p>
                </Reveal>
                <GearSearch home />
                <div className="popular">
                  <strong>Popular</strong>
                  {popular.map(({ label, href }) => (
                    <Link key={label} href={href}>
                      {label}
                    </Link>
                  ))}
                </div>
                <p className="hero-location">
                  <MapPin aria-hidden="true" /> Sreemangal, Sylhet
                </p>
              </section>
            </div>

            <section
              className="wrap category-section"
              aria-labelledby="category-title"
            >
              <div className="section-heading">
                <h2 id="category-title">Explore by category</h2>
                <AllEquipment />
              </div>
              <div className="category-grid">
                {categories.map(({ key, name, image }, index) => (
                  <Reveal
                    key={key}
                    className={`category-cell category-cell-${index + 1}`}
                  >
                    <Link
                      href={catalogHref({ category: key })}
                      className="category-tile"
                    >
                      <Image
                        src={`/images/home/${image}.jpg`}
                        alt=""
                        fill
                        sizes="(min-width: 1280px) 36vw, (min-width: 768px) 44vw, 48vw"
                      />
                      <span>{name}</span>
                      <ArrowUpRight aria-hidden="true" />
                    </Link>
                  </Reveal>
                ))}
              </div>
            </section>

            <section
              className="wrap featured-section"
              aria-labelledby="featured-title"
            >
              <div className="section-heading">
                <h2 id="featured-title">Featured equipment</h2>
                <AllEquipment />
              </div>
              <Suspense
                fallback={<p role="status">Loading featured equipment…</p>}
              >
                <HomeListings kind="featured" />
              </Suspense>
            </section>

            <section
              className="rental-guide fixed-dark"
              id="how-it-works"
              aria-labelledby="guide-title"
            >
              <div className="wrap">
                <h2 id="guide-title">How it works</h2>
                <ol>
                  {guide.map(({ title, copy, icon: Icon }, index) => (
                    <li key={title}>
                      <div className="step-label" aria-hidden="true">
                        <span>0{index + 1}</span>
                        <Icon />
                      </div>
                      <h3>{title}</h3>
                      <p>{copy}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </section>

            <section
              className="wrap trust-section"
              aria-labelledby="trust-title"
            >
              <h2 id="trust-title">Why rent with GearPort?</h2>
              <ul className="trust-points">
                {[
                  "Listings reviewed before publication",
                  "Clear daily prices in BDT",
                  "Secure Stripe payments",
                ].map((point) => (
                  <li key={point}>
                    <CircleCheck aria-hidden="true" />
                    {point}
                  </li>
                ))}
              </ul>
              <div className="reviews">
                <h3>From our renters</h3>
                <p className="section-note">Illustrative testimonials</p>
                <div className="review-grid">
                  {reviews.map(({ quote, renter, city }) => (
                    <figure className="review" key={renter}>
                      <div
                        className="stars"
                        role="img"
                        aria-label="5 out of 5 stars"
                      >
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star key={star} aria-hidden="true" />
                        ))}
                      </div>
                      <blockquote>“{quote}”</blockquote>
                      <figcaption>
                        {renter} <span aria-hidden="true">/</span> {city}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </div>

              <section className="recent" aria-labelledby="recent-title">
                <h3 id="recent-title">Recently added</h3>
                <Suspense
                  fallback={
                    <p role="status">Loading recently added equipment…</p>
                  }
                >
                  <HomeListings kind="recent" />
                </Suspense>
              </section>
            </section>
          </main>
        </RevealScope>
      </div>
      <SiteFooter />
    </>
  );
}
