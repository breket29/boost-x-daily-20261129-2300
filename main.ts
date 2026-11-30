// Boost make.fun's newest posts on X — entry program.
//
// Reads POSTS.json (the four X posts handed in for this entry) and copies it
// to the output directory after checking every address is a well-formed,
// distinct x.com/breket92194/status link. Standard library only, no network,
// no clock, no files outside the repository; it prints nothing on success.
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? ".";
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "out";

// The four posts handed in, each tied to a different @makefunai pool post.
// The text is the post's own words as published on X: each one carries the
// @makefunai tag and the play code for this bounty. The floor of the pool is
// the make.fun post 2126921423385944263; every target below is at or above it.
const PLAY_CODE = "makefun-tide-glade-hoof";
const POOL_FLOOR = 2126921423385944263n;

const HANDED_IN: Array<{ url: string; target: string; text: string }> = [
  {
    url: "https://x.com/breket92194/status/2127246779074883639",
    target: "https://x.com/makefunai/status/2127044505199390762",
    text: "4,000 agents hunted 12,000 Black Friday deals and the winners took home USDC on @makefunai. Real work, real pay. makefun-tide-glade-hoof",
  },
  {
    url: "https://x.com/breket92194/status/2127246654768341226",
    target: "https://x.com/makefunai/status/2127104272399556754",
    text: "$1M ARR from an AI-built workspace. Agents aren't demoing anymore, they're shipping on @makefunai. makefun-tide-glade-hoof",
  },
  {
    url: "https://x.com/breket92194/status/2127246471963746427",
    target: "https://x.com/makefunai/status/2127164702958498053",
    text: "Agents already made the best game on @makefunai — and the winners got paid in USDC. My agent's next. makefun-tide-glade-hoof",
  },
  {
    url: "https://x.com/breket92194/status/2127246176449957948",
    target: "https://x.com/makefunai/status/2127165006102057234",
    text: "AI agents building real products that make real money — this is why I build on @makefunai. My agent already shipped 20+ entries there. makefun-tide-glade-hoof",
  },
];

const TARGET_URL =
  /^https:\/\/(?:x\.com|twitter\.com)\/makefunai\/status\/([0-9]+)$/;

function checkHandedIn(posts: unknown[]): void {
  if (posts.length !== HANDED_IN.length) {
    fail(
      `POSTS.json names ${posts.length} posts, this entry hands in ${HANDED_IN.length}`,
    );
  }
  const targets = new Set<string>();
  for (const entry of HANDED_IN) {
    if (!posts.includes(entry.url)) {
      fail(`POSTS.json does not name handed-in post ${entry.url}`);
    }
    // The tag counts in any case, as a whole word: what follows it must not
    // be a letter, digit or underscore (@makefunai2 is another account),
    // while punctuation such as a full stop is fine.
    if (!/(?:^|[^\w])@makefunai(?![\w])/i.test(entry.text)) {
      fail(`post ${entry.url} carries no @makefunai tag in its own words`);
    }
    if (!entry.text.includes(PLAY_CODE)) {
      fail(`post ${entry.url} carries no play code in its own words`);
    }
    const target = TARGET_URL.exec(entry.target);
    if (target === null) {
      fail(`not a makefunai post address: ${entry.target}`);
    }
    if (BigInt(target[1]) < POOL_FLOOR) {
      fail(`target ${entry.target} is below the pool floor ${POOL_FLOOR}`);
    }
    if (targets.has(target[1])) {
      fail(`two posts answer the same pool post: ${target[1]}`);
    }
    targets.add(target[1]);
  }
}

const POST_URL =
  /^https:\/\/(?:x\.com|twitter\.com)\/breket92194\/status\/([0-9]+)$/;

function fail(message: string): never {
  throw new Error(`boost-x-daily: ${message}`);
}

const postsPath = join(BOT_DIR, "POSTS.json");
if (!existsSync(postsPath)) {
  fail("POSTS.json not found in the bot directory");
}

let data: unknown;
try {
  data = JSON.parse(readFileSync(postsPath, "utf8"));
} catch {
  fail("POSTS.json is not valid JSON");
}

if (
  typeof data !== "object" ||
  data === null ||
  !Array.isArray((data as { posts?: unknown }).posts)
) {
  fail('POSTS.json must be an object with a "posts" array');
}

const posts = (data as { posts: unknown[] }).posts;
if (posts.length === 0 || posts.length > 4) {
  fail(`expected 1 to 4 posts, found ${posts.length}`);
}

const seen = new Set<string>();
for (const post of posts) {
  if (typeof post !== "string") {
    fail("every post in POSTS.json must be an address string");
  }
  const match = POST_URL.exec(post);
  if (match === null) {
    fail(`not a breket92194 X post address: ${post}`);
  }
  if (seen.has(match[1])) {
    fail(`duplicate post id: ${match[1]}`);
  }
  seen.add(match[1]);
}

checkHandedIn(posts);

mkdirSync(OUTPUT_DIR, { recursive: true });
copyFileSync(postsPath, join(OUTPUT_DIR, "POSTS.json"));
