export interface OsintIndustriesResult {
  siteName: string;
  siteUrl: string;
  profileUrl: string | null;
  status: "found" | "not_found" | "error";
  tags: string[];
  isNsfw: boolean;
  responseTime: number;
  moduleData: string | null;
}

export interface OsintIndustriesProgress {
  results: OsintIndustriesResult[];
  totalModules: number;
  completedModules: number;
  done: boolean;
}

const NSFW_MODULE_KEYWORDS = [
  "adult", "porn", "xxx", "nsfw", "onlyfans", "fansly",
  "dating", "erotic", "webcam", "escort", "stripchat",
];

function isNsfwModule(moduleName: string, data: any): boolean {
  const lower = moduleName.toLowerCase();
  if (NSFW_MODULE_KEYWORDS.some(k => lower.includes(k))) return true;
  if (data?.category && typeof data.category === "string") {
    const catLower = data.category.toLowerCase();
    if (NSFW_MODULE_KEYWORDS.some(k => catLower.includes(k))) return true;
  }
  return false;
}

function extractTags(moduleName: string, data: any): string[] {
  const tags: string[] = [];
  if (data?.category) tags.push(data.category);
  if (data?.type) tags.push(data.type);
  return tags;
}

export async function searchOsintIndustries(
  apiKey: string,
  searchType: string,
  query: string,
  timeout: number = 60,
): Promise<OsintIndustriesProgress> {
  const startTime = Date.now();
  const results: OsintIndustriesResult[] = [];

  try {
    const response = await fetch("https://api.osint.industries/v2/request", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
        "accept": "application/json",
      },
      body: JSON.stringify({
        type: searchType,
        query: query,
        timeout: timeout,
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      console.error(`OSINT Industries API error ${response.status}: ${errText}`);
      return {
        results: [{
          siteName: "OSINT Industries",
          siteUrl: "https://osint.industries",
          profileUrl: null,
          status: "error",
          tags: ["api-error"],
          isNsfw: false,
          responseTime: Date.now() - startTime,
          moduleData: JSON.stringify({ error: response.status, message: errText.slice(0, 200) }),
        }],
        totalModules: 0,
        completedModules: 0,
        done: true,
      };
    }

    const data = await response.json();
    const elapsed = Date.now() - startTime;

    if (data && typeof data === "object") {
      const modules = data.modules || data.data || data.results || data;

      if (Array.isArray(modules)) {
        for (const mod of modules) {
          const moduleName = mod.module || mod.name || mod.source || "Unknown";
          const moduleResults = mod.data || mod.results || [];

          if (Array.isArray(moduleResults) && moduleResults.length > 0) {
            for (const item of moduleResults) {
              results.push({
                siteName: `${moduleName}${item.name ? ` - ${item.name}` : ""}`,
                siteUrl: item.url || item.link || item.domain || `https://osint.industries`,
                profileUrl: item.url || item.link || item.profile_url || null,
                status: "found",
                tags: extractTags(moduleName, item),
                isNsfw: isNsfwModule(moduleName, item),
                responseTime: elapsed,
                moduleData: JSON.stringify(item).slice(0, 2000),
              });
            }
          } else if (mod.found || mod.status === "found" || mod.exists) {
            results.push({
              siteName: moduleName,
              siteUrl: mod.url || mod.link || `https://osint.industries`,
              profileUrl: mod.url || mod.link || mod.profile_url || null,
              status: "found",
              tags: extractTags(moduleName, mod),
              isNsfw: isNsfwModule(moduleName, mod),
              responseTime: elapsed,
              moduleData: JSON.stringify(mod).slice(0, 2000),
            });
          }
        }
      } else if (typeof modules === "object" && !Array.isArray(modules)) {
        for (const [key, value] of Object.entries(modules)) {
          if (value && typeof value === "object") {
            const modData = value as any;
            const moduleResults = modData.data || modData.results || [];

            if (Array.isArray(moduleResults) && moduleResults.length > 0) {
              for (const item of moduleResults) {
                results.push({
                  siteName: `${key}${item.name ? ` - ${item.name}` : ""}`,
                  siteUrl: item.url || item.link || item.domain || `https://osint.industries`,
                  profileUrl: item.url || item.link || item.profile_url || null,
                  status: "found",
                  tags: extractTags(key, item),
                  isNsfw: isNsfwModule(key, item),
                  responseTime: elapsed,
                  moduleData: JSON.stringify(item).slice(0, 2000),
                });
              }
            } else if (modData.found || modData.exists || modData.status === "found") {
              results.push({
                siteName: key,
                siteUrl: modData.url || modData.link || `https://osint.industries`,
                profileUrl: modData.url || modData.link || null,
                status: "found",
                tags: extractTags(key, modData),
                isNsfw: isNsfwModule(key, modData),
                responseTime: elapsed,
                moduleData: JSON.stringify(modData).slice(0, 2000),
              });
            }
          }
        }
      }
    }

    return {
      results,
      totalModules: results.length,
      completedModules: results.length,
      done: true,
    };
  } catch (err: any) {
    console.error("OSINT Industries search error:", err?.message || err);
    return {
      results: [{
        siteName: "OSINT Industries",
        siteUrl: "https://osint.industries",
        profileUrl: null,
        status: "error",
        tags: ["connection-error"],
        isNsfw: false,
        responseTime: Date.now() - startTime,
        moduleData: JSON.stringify({ error: err?.message || "Unknown error" }),
      }],
      totalModules: 0,
      completedModules: 0,
      done: true,
    };
  }
}

export function isOsintIndustriesConfigured(): boolean {
  return !!process.env.OSINT_INDUSTRIES_API_KEY;
}

export function getApiKey(): string | null {
  return process.env.OSINT_INDUSTRIES_API_KEY || null;
}
