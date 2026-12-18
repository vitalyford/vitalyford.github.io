import ExternalLink from "@/components/ExternalLink";
import { Project } from "@/data/research";

interface ProjectCardProps {
    project: Project;
    index: number;
}

export default function ProjectCard({ project, index }: ProjectCardProps) {
    return (
        <div className="achievement-card achievement-card--index">
            <span className="achievement-year">
                {index < 9 ? `0${index + 1}` : index + 1}
            </span>
            <div className="achievement-content">
                <h3 className="project-card-title achievement-title" style={{ marginBottom: "0.5rem" }}>
                    {project.href ? (
                        <ExternalLink href={project.href}>{project.title}</ExternalLink>
                    ) : (
                        project.title
                    )}
                </h3>
                <p className="achievement-desc">{project.description}</p>
                {project.presenters && (
                    <p className="achievement-desc" style={{ marginTop: "0.5rem" }}>
                        <strong>Students:</strong> {project.presenters}
                    </p>
                )}
                {project.highlights && (
                    <ul
                        style={{
                            margin: "0.75rem 0 0",
                            paddingLeft: "1.25rem",
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                            gap: "0.25rem 1.5rem",
                        }}
                    >
                        {project.highlights.map((highlight) => (
                            <li key={highlight} className="text-medium" style={{ marginBottom: 0 }}>
                                {highlight}
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}
