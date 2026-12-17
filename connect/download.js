const project = "https://xxpyqgwqysubjuqefttw.supabase.co";
const key = "sb_publishable_hS3KwVHlhQbqQ96yOIZBQw_emh36h5v";
const download = document.querySelector("#download");
const endpoint = new URL("/rest/v1/learning_support_connect_releases", project);
endpoint.search = new URLSearchParams({
  select: "version_name,apk_url,min_android_sdk",
  platform: "eq.android", channel: "eq.stable", package_name: "eq.hu.learningsupport.connect",
  is_published: "eq.true", order: "build_number.desc", limit: "1",
});
fetch(endpoint, { headers: { apikey: key }, redirect: "error", signal: AbortSignal.timeout(6000) })
  .then((response) => response.ok ? response.json() : [])
  .then(([release]) => {
    if (!release || typeof release.apk_url !== "string" ||
        !release.apk_url.startsWith(project + "/storage/v1/object/public/learningsupport-connect-releases/android/stable/") ||
        !/^\d+\.\d+\.\d+$/.test(release.version_name)) return;
    download.href = release.apk_url;
    document.querySelector("#version").textContent = "Connect " + release.version_name + " · Android 8 vagy újabb";
  })
  .catch(() => {});
