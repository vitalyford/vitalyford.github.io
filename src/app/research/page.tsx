import PageHeader from "@/components/PageHeader";
import ExternalLink from "@/components/ExternalLink";
import { researchAreas, interests, projects } from "@/data/research";
import ResearchAreaCard from "@/components/research/ResearchAreaCard";
import ProjectCard from "@/components/research/ProjectCard";

export default function Research() {
  return (
    <div className="page-flow animate-fade-in">
      <PageHeader title="Research Interests" />

      {/* Research Areas Grid */}
      <section className="section">
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "1.5rem",
          }}
        >
          {researchAreas.map((area) => (
            <ResearchAreaCard key={area.title} area={area} />
          ))}
        </div>
      </section>

      {/* Research Interests */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.75rem",
          }}
        >
          {interests.map((interest) => (
            <span
              key={interest}
              className="cyber-badge cyber-badge-lg"
            >
              {interest}
            </span>
          ))}
        </div>
      </section>

      {/* Projects */}
      <section className="section">
        <h2 className="section-heading">Recent Projects</h2>

        <div className="achievements-stack">
          {projects.map((project, index) => (
            <ProjectCard key={project.title} project={project} index={index} />
          ))}
        </div>
      </section>

      {/* CTF Unplugged */}
      <section className="section">
        <h2 className="section-heading">CTF Unplugged</h2>
        <div>
          <p className="prose-block">
            Inspired by the Computer Science Unplugged project, a Capture the Flag (CTF) Unplugged
            was born as an offline cybersecurity competition for high schools.{" "}
            <ExternalLink href="/ctf-unplugged/CTF_Unplugged_May_2019.docx">
              CTF Unplugged
            </ExternalLink>{" "}
            introduces participants to cybersecurity competitions by engaging in a fun team-based
            competition without a need for technical preparation. If you are interested in the
            project or would like to receive the answers to the CTF Unplugged, please contact me.
          </p>
        </div>
      </section>

      {/* Collaboration */}
      <section className="section">
        <h2 className="section-heading">Collaboration</h2>

        <div className="cta-row">
          <p className="prose-block" style={{ flex: 1, minWidth: "200px" }}>
            I am open for collaboration on various cybersecurity, machine learning, and education
            projects.
          </p>
          <a href="/contact" className="cyber-btn">
            <span>Get in Touch</span>
          </a>
        </div>
      </section>
    </div>
  );
}
