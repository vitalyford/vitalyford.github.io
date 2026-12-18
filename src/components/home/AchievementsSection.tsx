import React from 'react';
import { achievements } from '@/data/achievements';

const AchievementsSection = () => {
    return (
        <section className="section">
            <h2 className="section-heading">Featured Achievements &amp; Grants</h2>

            <div className="achievements-stack">
                {achievements.map((item) => {
                    const content = (
                        <>
                            <span className="achievement-year">
                                {item.year}
                            </span>
                            <div className="achievement-content">
                                <h3 className="project-card-title achievement-title">
                                    {item.title}
                                </h3>
                                <p className="achievement-desc">
                                    {item.description}
                                </p>
                            </div>
                        </>
                    );

                    return item.href ? (
                        <a
                            key={item.title}
                            href={item.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="project-card-link achievement-card"
                        >
                            {content}
                        </a>
                    ) : (
                        <div
                            key={item.title}
                            className="achievement-card"
                        >
                            {content}
                        </div>
                    );
                })}
            </div>
        </section>
    );
};

export default AchievementsSection;
