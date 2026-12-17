"use client";
import { useEffect, useState } from "react";
import { Badge, Button, Card, Hero, Segmented, Sparkline, Stat } from "../index";
import { photos } from "./photos";
import styles from "./BentoBlock.module.css";

// Sample numbers for a rent market home. Replace them with your own data source.
const headline = {
  month: { amount: "R$ 2,850", change: "+1.8%", trend: "up", comparison: "vs. last month" },
  year: { amount: "R$ 2,710", change: "+6.4%", trend: "up", comparison: "vs. last year" },
} as const;
type Period = keyof typeof headline;

const indicators = [
  { label: "Vacancy", chartLabel: "Vacancy, last six months", figure: "6.2", unit: "%", description: "Homes listed and empty for 30 days or more.", trend: [7.4, 7.1, 6.9, 6.8, 6.5, 6.2], tone: "good" },
  { label: "Days to rent", chartLabel: "Days to rent, last six months", figure: "23", unit: "days", description: "Median time from listing to signed lease.", trend: [31, 29, 27, 26, 24, 23], tone: "good" },
  { label: "Price per m²", chartLabel: "Price per m², last six months", figure: "R$ 38", unit: "/m²", description: "Median asking rent divided by usable area.", trend: [34, 35, 35, 36, 37, 38], tone: "bad" },
] as const;

const analysis =
  "New bus lines cut the trip downtown, and two-bedroom listings near the stations now rent in under three weeks. Supply did not keep up: fewer homes came on the market than a year before, so asking prices moved first where the commute got shorter.";
const dataNote =
  "Every number on this page is example data for the template. Connect your own source to show real values, and keep the period, the unit and the date next to each figure.";

const sections = [
  { id: "overview", label: "Overview" },
  { id: "neighborhoods", label: "Neighborhoods" },
  { id: "method", label: "Method" },
];

export function BentoBlock() {
  const [period, setPeriod] = useState<Period>("month");
  const current = headline[period];
  // The pill marks the section the reader went to, by click or by the address (back and forward too).
  const [active, setActive] = useState("overview");
  useEffect(() => {
    const follow = () => {
      // No hash means the top of the page, so going back to it marks Overview again.
      const id = window.location.hash.slice(1) || "overview";
      if (sections.some((section) => section.id === id)) setActive(id);
    };
    follow();
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, []);
  return (
    <div className={styles.page}>
      <header className={styles.bar}>
        <Card padding="sm" elevation={2} className={styles.pill}>
          <nav aria-label="Main" className={styles.nav}>
            <span className={styles.brand}>Rent Atlas</span>
            {sections.map((section) => (
              <Button
                key={section.id}
                href={`#${section.id}`}
                size="sm"
                variant={section.id === active ? "primary" : "ghost"}
                aria-current={section.id === active ? "location" : undefined}
                onClick={() => setActive(section.id)}
              >
                {section.label}
              </Button>
            ))}
          </nav>
        </Card>
      </header>
      <main id="overview" className={styles.grid} data-testid="bento-grid">
        <section className={`${styles.tile} ${styles.hero}`} data-testid="bento-hero" aria-label="Rent in Belo Horizonte">
          <img className={styles.photo} src={photos.homeBalcony} alt="" />
          <Card padding="md" elevation={2} className={styles.heroCard}>
            <Hero
              title="Rent in Belo Horizonte, block by block"
              lead="Asking rents, vacancy and time to rent for every neighborhood, updated each month."
              actions={
                <>
                  <Button variant="primary" href="#neighborhoods">See neighborhoods</Button>
                  <Button href="#method">How we measure</Button>
                </>
              }
            />
          </Card>
        </section>
        <Card padding="md" elevation={1} className={`${styles.tile} ${styles.headline}`} data-testid="bento-headline">
          <div className={styles.tileHead}>
            <Badge tone="neutral">Example data</Badge>
            <Segmented
              label="Period"
              value={period}
              onChange={(value) => setPeriod(value as Period)}
              options={[
                { value: "month", label: "Month" },
                { value: "year", label: "Year" },
              ]}
            />
          </div>
          <Stat
            size="lg"
            label="Median rent, two-bedroom"
            value={current.amount}
            unit="/month"
            delta={{ value: current.change, trend: current.trend, sentiment: "negative" }}
            description={current.comparison}
          />
        </Card>
        {indicators.map((item, index) => (
          <Card key={item.label} padding="md" elevation={1} className={`${styles.tile} ${styles.third}`} data-testid={`bento-indicator-${index + 1}`}>
            <Stat
              label={item.label}
              value={item.figure}
              unit={item.unit}
              description={item.description}
              chart={<Sparkline data={[...item.trend]} tone={item.tone} width={160} height={40} label={item.chartLabel} className={styles.spark} />}
            />
          </Card>
        ))}
        <Card padding="md" elevation={1} className={`${styles.tile} ${styles.editorial}`} data-testid="bento-editorial">
          <article id="neighborhoods" className={styles.article}>
            <p className={styles.kicker}>Analysis</p>
            <h2>Why rents rose faster in the north zone</h2>
            <p>{analysis}</p>
          </article>
        </Card>
        <Card padding="md" elevation={1} className={`${styles.tile} ${styles.note}`}>
          <section id="method" className={styles.article} aria-label="About this data">
            <p className={styles.kicker}>About this data</p>
            <p>{dataNote}</p>
          </section>
        </Card>
      </main>
    </div>
  );
}
