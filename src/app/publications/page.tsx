import PageHeader from "@/components/PageHeader";
import { publications } from "@/data/publications";
import ExternalLink from "@/components/ExternalLink";
import { getPublicationStats } from "@/utils/academicUtils";

export default function Publications() {
  const { totalPapers, yearsActive } = getPublicationStats();

  return (
    <div className="page-flow animate-fade-in">
      <PageHeader title="Publications" />

      {/* Stats */}
      <section className="section">
        <div className="cyber-stats" style={{ maxWidth: "32rem" }}>
          <div className="cyber-stats-grid cyber-stats-grid--2">
            <div className="cyber-stat">
              <div className="cyber-stat-value">{totalPapers}</div>
              <div className="cyber-stat-label">Publications</div>
            </div>
            <div className="cyber-stat">
              <div className="cyber-stat-value">{yearsActive}</div>
              <div className="cyber-stat-label">Years Active</div>
            </div>
          </div>
        </div>
      </section>

      {/* Publications by Year */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="achievements-stack">
        {publications.map((pub) => (
          <div key={pub.year} className="publication-group">
            <h2 className="publication-year">{pub.year}</h2>

            {/* Papers */}
            <div>
              {pub.papers.map((paper, paperIndex) => (
                <div key={paperIndex} className="publication-item">
                  <p>
                    {paper.url && paper.url !== "" && paper.url !== "#" ? (
                      <ExternalLink href={paper.url} style={{ fontWeight: 500 }}>
                        {paper.name}
                      </ExternalLink>
                    ) : (
                      <span style={{ color: "var(--text-primary)" }}>{paper.name}</span>
                    )}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ))}
        </div>
      </section>
    </div>
  );
}
