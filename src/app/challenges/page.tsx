import Link from "next/link";
import { Metadata } from "next";
import { BookOpen, FileText, LockKeyhole, Megaphone, Microscope, Music, type LucideIcon } from "lucide-react";
import PageHeader from "@/components/PageHeader";

export const metadata: Metadata = {
  title: "Cybersecurity Challenges | Vitaly Ford",
  description: "Interactive cybersecurity challenges and CTF puzzles for learning and fun",
};

interface Challenge {
  title: string;
  description: string;
  href: string;
  difficulty: "Easy" | "Medium" | "Hard";
  type: "Interactive" | "PDF" | "Resource";
  icon: LucideIcon;
}

const challenges: Challenge[] = [
  {
    title: "Pattern Lock",
    description: "Can you crack the pattern lock? Test your logic and pattern recognition skills.",
    href: "/challenges/hack-lock",
    difficulty: "Medium",
    type: "Interactive",
    icon: LockKeyhole,
  },
  {
    title: "Mysterious Song",
    description: "Decode the secret message from Eve's machine. Reverse engineering and cryptography skills required.",
    href: "/challenges/mysterious-song",
    difficulty: "Hard",
    type: "Interactive",
    icon: Music,
  },
  {
    title: "Catch Me If You Can",
    description: "A challenging PDF puzzle. Can you find what's hidden inside?",
    href: "/challenges/catch-me/if-you-can.pdf",
    difficulty: "Easy",
    type: "PDF",
    icon: FileText,
  },
];

interface Resource {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
}

const ctfResources: Resource[] = [
  {
    title: "CTF Unplugged Guide",
    description: "Complete guide for running unplugged CTF competitions",
    href: "/ctf-unplugged/CTF-Unplugged.pdf",
    icon: BookOpen,
  },
  {
    title: "CTF Flyer",
    description: "Promotional flyer for CTF events",
    href: "/ctf-unplugged/Flyer-for-CTF.pdf",
    icon: Megaphone,
  },
  {
    title: "Wireshark Log Appendix",
    description: "Sample Wireshark log for network analysis practice",
    href: "/ctf-unplugged/AppendixA-WiresharkLog.pdf",
    icon: Microscope,
  },
  {
    title: "CTF Unplugged (May 2019)",
    description: "Event documentation from May 2019",
    href: "/ctf-unplugged/CTF_Unplugged_May_2019.docx",
    icon: FileText,
  },
];

const difficultyClass: Record<Challenge["difficulty"], string> = {
  Easy: "cyber-badge cyber-badge--easy",
  Medium: "cyber-badge",
  Hard: "cyber-badge cyber-badge--hard",
};

export default function ChallengesPage() {
  return (
    <div className="page-flow animate-fade-in">
      <PageHeader
        title="Cybersecurity Challenges"
        subtitle="Test your skills with interactive puzzles, cryptography challenges, and CTF exercises"
      />

      <section className="section">
        <h2 className="section-heading">Active Challenges</h2>
        <div className="featured-projects-grid">
          {challenges.map((challenge) => {
            const Icon = challenge.icon;
            return (
              <Link
                key={challenge.title}
                href={challenge.href}
                target={challenge.type === "PDF" ? "_blank" : undefined}
                rel={challenge.type === "PDF" ? "noopener noreferrer" : undefined}
                className="cyber-card project-card-link"
                style={{ display: "block", textDecoration: "none" }}
              >
                <Icon className="card-icon" size={28} strokeWidth={1.75} aria-hidden="true" />
                <h3 className="project-card-title" style={{ marginBottom: "0.5rem" }}>
                  {challenge.title}
                </h3>
                <p className="featured-project-desc">{challenge.description}</p>
                <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginTop: "1rem" }}>
                  <span className={difficultyClass[challenge.difficulty]}>{challenge.difficulty}</span>
                  <span className="cyber-badge">{challenge.type}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="section">
        <h2 className="section-heading">CTF Unplugged Resources</h2>
        <div className="achievements-stack">
          {ctfResources.map((resource) => {
            const Icon = resource.icon;
            return (
              <a
                key={resource.title}
                href={resource.href}
                target="_blank"
                rel="noopener noreferrer"
                className="project-card-link achievement-card achievement-card--index"
              >
                <span className="achievement-year" style={{ alignSelf: "center" }}>
                  <Icon size={22} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <div className="achievement-content">
                  <h3 className="project-card-title achievement-title">{resource.title}</h3>
                  <p className="achievement-desc">{resource.description}</p>
                </div>
              </a>
            );
          })}
        </div>
      </section>

      <section className="section">
        <h2 className="section-heading">About These Challenges</h2>
        <p className="prose-block">
          These challenges are designed to help students and cybersecurity enthusiasts develop
          practical skills in various domains including cryptography, reverse engineering,
          forensics, and logical thinking.
        </p>
        <p className="prose-block">
          Feel free to use these resources in your classroom or for self-study. If you create
          solutions or writeups, please share them with proper attribution!
        </p>
      </section>
    </div>
  );
}
