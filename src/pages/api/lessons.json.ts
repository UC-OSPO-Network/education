import type { APIRoute } from 'astro';
import { getLessons } from '../../lib/lessons';
import type { HealthSnapshot } from '../../lib/githubHealth';
import githubHealthRaw from '../../data/github-health.json';
import { absoluteUrl } from '../../lib/urls';
import { isCreatedByUs } from '../../lib/provenance';
import { topicByName, termId } from '../../data/topics';
import { execSync } from 'node:child_process';
import pkg from '../../../package.json';

// Bump when a field is renamed, removed, or changes type.
const SCHEMA_VERSION = '1.1.0';

function gitSha(): string | null {
  const fromCi = process.env.GITHUB_SHA;
  if (fromCi) return fromCi.slice(0, 7);
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
  } catch {
    return null;
  }
}

const healthData = githubHealthRaw as unknown as HealthSnapshot;

export const GET: APIRoute = async (context) => {
  const lessons = await getLessons();
  const healthLessons = healthData.lessons ?? {};

  const catalog = lessons
    .filter((l) => l.keepStatus !== 'drop')
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((l) => {
      const health = healthLessons[l.slug] ?? null;
      return {
        name: l.name,
        slug: l.slug,
        url: absoluteUrl(context.site, `lessons/${l.slug}`),
        externalUrl: l.url || null,
        repoUrl: l.repoUrl || null,
        description: l.description || null,
        abstract: l.abstract || null,
        domain: l.domain || null,
        pathways: l.pathways.length > 0 ? l.pathways : null,
        educationalLevel: l.educationalLevel || null,
        learningResourceType: l.learningResourceType || null,
        keywords: l.keywords,
        topics: l.topics.map((name) => {
          const t = topicByName(name);
          return {
            id: t ? termId(context.site, t.termCode) : null,
            termCode: t?.termCode ?? null,
            name,
          };
        }),
        author: l.author || null,
        license: l.license || null,
        timeRequired: l.timeRequired || null,
        keepStatus: l.keepStatus,
        // 'created' = we wrote it; 'curated' = an external resource we selected
        provenance: isCreatedByUs(l) ? 'created' : 'curated',
        provider: l.provider || null,
        audiences: l.audiences,
        roles: l.roles,
        learningObjectives: (l.learningObjectives ?? '')
          .split('\n')
          .map((line) => line.trim())
          .filter((line) => line.startsWith('- ') || line.startsWith('* '))
          .map((line) => line.slice(2).trim()),
        prerequisites: l.prerequisites.map((p) => ({ type: p.type, value: p.value, label: p.label ?? null })),
        competencyRequired: l.competencyRequired || null,
        githubHealth: health
          ? {
              lastUpdated: health.pushedAt ?? null,
              stars: health.stars ?? 0,
              forks: health.forks ?? 0,
              contributors: health.contributorCount ?? null,
              // true when the GitHub API page cap (100) was hit: the real count is higher
              contributorsTruncated: health.contributorCountTruncated ?? false,
              openIssues: health.openIssues ?? 0,
              archived: health.archived ?? false,
              license: health.license ?? null,
              sponsorsUrl: health.sponsorsUrl ?? null,
              hasFunding: health.hasFunding ?? false,
              hasCodeOfConduct: health.hasCodeOfConduct ?? false,
              citation: health.citation ?? null,
              fetchedAt: healthData.fetchedAt ?? null,
            }
          : null,
      };
    });

  const sha = gitSha();
  const body = {
    schemaVersion: SCHEMA_VERSION,
    releaseId: sha ? `${pkg.version}+${sha}` : pkg.version,
    // GitHub health fields (stars, contributors, pushedAt) are a snapshot from this date
    githubHealthFetchedAt: healthData.fetchedAt ?? null,
    lessons: catalog,
  };

  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    },
  });
};
