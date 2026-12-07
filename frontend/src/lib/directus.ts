export interface Profile {
  handle: string;
  tagline: string;
  email: string;
  github_url: string | null;
  twitter_url: string | null;
  resume: string | null;
}

export interface Project {
  id: number;
  title: string;
  description: string;
  image: string | null;
  github_url: string | null;
  live_url: string | null;
}

export interface Blog {
  id: number;
  title: string;
  description: string;
  cover_image: string | null;
  medium_url: string;
}

export interface Cert {
  id: number;
  title: string;
  credential_url: string;
}

const DIRECTUS_URL = (import.meta.env.PUBLIC_DIRECTUS_URL || 'http://localhost:8055').replace(/\/$/, '');

const DEFAULT_PROFILE: Profile = {
  handle: 'prohv',
  tagline: 'Full-stack builder crafting clean systems, web experiences, and thoughtful software.',
  email: 'proharshv11@gmail.com',
  github_url: 'https://github.com/prohv',
  twitter_url: 'https://x.com/proharshv',
  resume: null
};

export function assetUrl(fileId: string | null | undefined): string | null {
  if (!fileId) return null;
  return `${DIRECTUS_URL}/assets/${fileId}`;
}

async function fetchDirectus<T>(path: string, fallback: T): Promise<T> {
  try {
    const res = await fetch(`${DIRECTUS_URL}${path}`);
    if (!res.ok) return fallback;
    const json = (await res.json()) as { data?: T };
    return json.data ?? fallback;
  } catch {
    return fallback;
  }
}

export async function getProfile(): Promise<Profile> {
  const data = await fetchDirectus<Partial<Profile> | null>('/items/profile', null);
  return {
    handle: data?.handle || DEFAULT_PROFILE.handle,
    tagline: data?.tagline || DEFAULT_PROFILE.tagline,
    email: data?.email || DEFAULT_PROFILE.email,
    github_url: data?.github_url ?? DEFAULT_PROFILE.github_url,
    twitter_url: data?.twitter_url ?? DEFAULT_PROFILE.twitter_url,
    resume: data?.resume ?? DEFAULT_PROFILE.resume
  };
}

export function getProjects(): Promise<Project[]> {
  return fetchDirectus<Project[]>(
    '/items/projects?filter[status][_eq]=published&sort=sort,id',
    []
  );
}

export function getBlogs(): Promise<Blog[]> {
  return fetchDirectus<Blog[]>(
    '/items/blogs?filter[status][_eq]=published&sort=sort,id',
    []
  );
}

export function getCerts(): Promise<Cert[]> {
  return fetchDirectus<Cert[]>(
    '/items/certs?filter[status][_eq]=published&sort=sort,id',
    []
  );
}
