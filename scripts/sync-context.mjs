import { readFileSync, writeFileSync } from 'node:fs';

const siteContent = JSON.parse(readFileSync('src/data/site-content.json', 'utf8'));
const { summary, about, contact, skills, skillCategories, projects, experience, education, achievements, socialLinks } = siteContent;

const github = socialLinks.find((link) => link.platform === 'GitHub')?.url ?? '';
const linkedin = socialLinks.find((link) => link.platform === 'LinkedIn')?.url ?? '';

const groupedSkills = skills.reduce((acc, skill) => {
  (acc[skill.category] ??= []).push(skill.name);
  return acc;
}, {});

const skillLines = Object.entries(groupedSkills)
  .map(([category, items]) => `- **${skillCategories[category] ?? category}:** ${items.join(', ')}`)
  .join('\n');

const projectLines = [...projects]
  .sort((a, b) => b.year - a.year || a.title.localeCompare(b.title))
  .map((project) => `- **${project.title} (${project.year}):** ${project.description} [${project.technologies.join(', ')}]`)
  .join('\n');

const experienceLines = experience
  .map((exp) => {
    const start = exp.startDate.slice(0, 7);
    const end = exp.endDate ? exp.endDate.slice(0, 7) : 'Present';
    return `- **${exp.title}, ${exp.company}** (${start} – ${end}, ${exp.location})`;
  })
  .join('\n');

const educationLines = education
  .map((edu) => `- **${edu.degree}** in ${edu.field}, ${edu.institution} (${edu.periodLabel})`)
  .join('\n');

const achievementLines = achievements
  .map((item) => `- **${item.title}** (${item.year}) — ${item.description}`)
  .join('\n');

const llmsTxt = `# ${summary.name}

> ${summary.bio}

## Overview

- **Role:** ${summary.title}
- **Location:** ${contact.location}
- **Portfolio:** https://nimishvishnoi.github.io/
- **Résumé (PDF):** https://nimishvishnoi.github.io/Nimish_Resume.pdf
- **GitHub:** ${github}
- **LinkedIn:** ${linkedin}

${about.fullDescription.join('\n\n')}

## Skills

${skillLines}

## Experience

${experienceLines}

## Selected Projects

${projectLines}

## Education

${educationLines}

## Achievements

${achievementLines}

## Contact

- Email: ${contact.email}
- Phone: ${contact.phone}
- Location: ${contact.location}
`;

writeFileSync('public/llms.txt', llmsTxt, 'utf8');
console.log('Generated public/llms.txt from src/data/site-content.json');
