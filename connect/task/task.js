const project = "https://xxpyqgwqysubjuqefttw.supabase.co";
const publishable = "sb_publishable_hS3KwVHlhQbqQ96yOIZBQw_emh36h5v";
const token = location.hash.slice(1);
const [_, code, key] = token.split(".");
const tokenOk = /^s1\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{22}$/.test(token);
const toBytes = (text) => Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), char => char.charCodeAt(0));
const safeText = (value) => String(value ?? "").replaceAll("\r", "").replaceAll("\\", "\\\\")
  .replaceAll("\n", "\\n").replaceAll(";", "\\;").replaceAll(",", "\\,");
const two = (n) => String(n).padStart(2, "0");

function line(value) {
  const size = new TextEncoder();
  const lines = [];
  let part = "";
  let used = 0;
  for (const point of value) {
    const length = size.encode(point).length;
    if (used + length > 75) { lines.push(part); part = " "; used = 1; }
    part += point;
    used += length;
  }
  return [...lines, part].join("\r\n");
}

function repeat(task) {
  const fixed = { hourly: "HOURLY", daily: "DAILY", weekly: "WEEKLY", monthly: "MONTHLY",
    quarterly: "MONTHLY;INTERVAL=3", twiceYearly: "MONTHLY;INTERVAL=6", yearly: "YEARLY",
    biweekly: "WEEKLY;INTERVAL=2", weekdays: "WEEKLY;BYDAY=MO,TU,WE,TH,FR",
    weekends: "WEEKLY;BYDAY=SA,SU" };
  if (Object.hasOwn(fixed, task.repeat)) return fixed[task.repeat];
  const units = { hours:"HOURLY", days:"DAILY", weeks:"WEEKLY", months:"MONTHLY", years:"YEARLY" };
  if (task.repeat === "custom" && Object.hasOwn(units, task.unit) && Number.isInteger(task.interval) &&
      task.interval >= 1 && task.interval <= 99) return units[task.unit] + ";INTERVAL=" + task.interval;
  return "";
}

function calendar(data) {
  const { task, sender, zone } = data;
  const kind = task.hasDate || task.hasTime ? "VEVENT" : "VTODO";
  const address = safeLink(task.url);
  const event = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//LearningSupport//Connect//HU",
    "CALSCALE:GREGORIAN", "BEGIN:" + kind,
    "UID:" + code + "@learningsupport.hu",
    "DTSTAMP:" + new Date().toISOString().replaceAll(/[-:]/g,"").split(".")[0] + "Z",
    "SUMMARY:" + safeText(task.name),
    "DESCRIPTION:" + safeText(["Küldő: " + sender, task.notes, address].filter(Boolean).join("\n"))];
  if (kind === "VEVENT") {
    const day = task.date.replaceAll("-", "");
    event.push(task.hasTime
      ? "DTSTART;TZID=" + zone + ":" + day + "T" + two(Math.floor(task.minutes / 60)) + two(task.minutes % 60) + "00"
      : "DTSTART;VALUE=DATE:" + day);
    const recurrence = repeat(task);
    if (recurrence) event.push("RRULE:FREQ=" + recurrence);
    if (task.reminder && task.hasTime && Number.isInteger(task.lead) && task.lead > 0) {
      event.push("BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + safeText(task.name),
        "TRIGGER:-PT" + task.lead + "M", "END:VALARM");
    }
  }
  if (address) event.push("URL:" + address.replaceAll(/\r|\n/g, ""));
  event.push("END:" + kind, "END:VCALENDAR", "");
  return event.map(line).join("\r\n");
}

function safeLink(value) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password ? url.href : "";
  } catch { return ""; }
}

function show(selector, text) {
  const element = document.querySelector(selector);
  element.textContent = text;
  element.hidden = false;
}

async function load() {
  if (!tokenOk) throw new Error("Missing token");
  const response = await fetch(project + "/functions/v1/connect-invite", {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(8000),
    headers: { apikey: publishable, "Content-Type": "application/json" },
    body: JSON.stringify({ action: "read", code }),
  });
  if (!response.ok) throw new Error("Unable to read task");
  const { ciphertext } = await response.json();
  if (typeof ciphertext !== "string" || !/^[A-Za-z0-9_-]{44,16038}$/.test(ciphertext)) throw new Error("Invalid task");
  const payload = toBytes(ciphertext);
  const secret = await crypto.subtle.importKey("raw", toBytes(key), "AES-GCM", false, ["decrypt"]);
  const clear = new Uint8Array(await crypto.subtle.decrypt({
    name: "AES-GCM", iv: payload.slice(0, 12),
    additionalData: new TextEncoder().encode("LearningSupport Connect invite s1"),
  }, secret, payload.slice(12)));
  if (clear[0] !== 76 || clear[1] !== 83 || clear[2] !== 67 || clear[3] !== 2) throw new Error("Invalid task version");
  const data = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(clear.slice(4)));
  clear.fill(0);
  const { task, sender, zone } = data;
  if (data.format !== 2 || typeof sender !== "string" || sender.length > 200 ||
      !/^[A-Za-z0-9_+/-]{1,80}$/.test(zone) || !task || typeof task.name !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(task.date) || !Number.isInteger(task.minutes) ||
      task.minutes < 0 || task.minutes > 1439) throw new Error("Invalid task data");
  show("#title", task.name);
  show("#sender", "Küldő · " + sender);
  if (task.hasDate || task.hasTime) {
    const date = new Date(task.date + "T12:00:00Z");
    const formatted = new Intl.DateTimeFormat("hu-HU", { dateStyle: "long", timeZone: "UTC" }).format(date);
    show("#date", formatted + (task.hasTime ? " · " + two(Math.floor(task.minutes / 60)) + ":" + two(task.minutes % 60) + " · " + zone : ""));
  }
  if (task.notes) show("#note", task.notes);
  const url = safeLink(task.url);
  if (url) { document.querySelector("#url").href = url; document.querySelector("#task-link").hidden = false; }
  document.querySelector("#status").hidden = true;
  const open = document.querySelector("#open");
  open.href = "learningsupport-connect://tasks/invite?token=" + encodeURIComponent(token);
  open.hidden = false;
  const save = document.querySelector("#calendar");
  save.hidden = false;
  save.addEventListener("click", () => {
    const file = URL.createObjectURL(new Blob([calendar(data)], { type: "text/calendar;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = file;
    anchor.download = "Connect-teendo.ics";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(file), 30000);
  });
}
load().catch(() => show("#status", "Ez a meghívó nem érhető el. Kérj új linket a küldőtől."));
