import Script from "next/script";
import GitHubActivityFun from "@/components/GitHubActivityFun";
import AdventOfRustShowcase from "@/components/AdventOfRustShowcase";
import QuotesStream from "@/components/QuotesStream";
import { getPublicationStats } from "@/utils/academicUtils";

import HeroSection from "@/components/home/HeroSection";
import StatsSection from "@/components/home/StatsSection";
import FeaturedProjects from "@/components/home/FeaturedProjects";
import AchievementsSection from "@/components/home/AchievementsSection";
import AboutSection from "@/components/home/AboutSection";

export const dynamic = 'force-dynamic';

export default function Home() {
  const { totalPapers, yearsActive } = getPublicationStats();
  const citationCount = process.env.SCHOLAR_CITATIONS || "721";
  const isLerliaEnabled = process.env.NEXT_PUBLIC_LERLIA === "true";

  return (
    <div className="home page-flow animate-fade-in">
      {isLerliaEnabled && (
        <Script
          src="https://privacy-staging.lerlia.com/snippet/v1.js"
          data-key="pk_test_f231055fc9b24bf7879f16f645b39e4b"
          data-privacy-slug="c4ea918e25ee42629550e59a06b7faf4"
        />
      )}
      <HeroSection />

      <StatsSection
        totalPapers={totalPapers}
        citationCount={citationCount}
        yearsActive={yearsActive}
      />

      {/* GitHub Activity */}
      <section className="section">
        <h2 className="section-heading">GitHub Activity</h2>
        <GitHubActivityFun username="vitalyford" />
      </section>

      <AdventOfRustShowcase />

      <FeaturedProjects />

      <AchievementsSection />

      <AboutSection />

      <QuotesStream />
    </div>
  );
}
