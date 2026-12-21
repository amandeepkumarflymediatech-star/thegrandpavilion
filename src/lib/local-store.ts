import fs from 'node:fs';
import path from 'node:path';
import type { PostItem } from './data';
import type { ExportedSeo } from './seo';

const STORE_DIR = path.join(process.cwd(), '.local-data');
const STORE_FILE = path.join(STORE_DIR, 'admin-store.json');

export interface LocalStoreData {
  posts: PostItem[];
  deletedPostIds: number[];
  pages: Record<
    string,
    {
      slug: string;
      path: string;
      h1: string;
      contentHtml: string;
      seo: ExportedSeo;
      isCustom?: boolean;
      updatedAt: string;
    }
  >;
  deletedPageSlugs: string[];
  settings: Record<string, string>;
  bookings: Array<Record<string, unknown>>;
  inquiries: Array<Record<string, unknown>>;
}

const DEFAULT_STORE: LocalStoreData = {
  posts: [],
  deletedPostIds: [],
  pages: {},
  deletedPageSlugs: [],
  settings: {},
  bookings: [],
  inquiries: [],
};

export function readLocalStore(): LocalStoreData {
  try {
    if (!fs.existsSync(STORE_FILE)) return { ...DEFAULT_STORE };
    const raw = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
    return { ...DEFAULT_STORE, ...raw };
  } catch {
    return { ...DEFAULT_STORE };
  }
}

export function writeLocalStore(data: LocalStoreData): void {
  fs.mkdirSync(STORE_DIR, { recursive: true });
  fs.writeFileSync(STORE_FILE, JSON.stringify(data, null, 2), 'utf8');
}
