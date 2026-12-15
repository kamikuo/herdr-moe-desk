// Translations for Moe Desk (English, Traditional Chinese, Japanese).
import { shared, setShared } from "herdr";
import { LANG_KEY } from "./theme.js";

export const LANGS = { en: "English", "zh-TW": "繁體中文", ja: "日本語" };

const T = {
  "top.newTab": { en: "New tab", "zh-TW": "開新分頁", ja: "新しいタブ" },
  "top.files": { en: "Files", "zh-TW": "檔案", ja: "ファイル" },
  "top.changes": { en: "Changes", "zh-TW": "變更", ja: "変更" },
  "top.settings": { en: "Moe Desk Settings", "zh-TW": "Moe Desk 設定", ja: "Moe Desk 設定" },
  "top.sidebar": { en: "Toggle sidebar", "zh-TW": "切換側邊欄", ja: "サイドバー切替" },
  "top.layout": { en: "Switch layout", "zh-TW": "切換版面", ja: "レイアウト切替" },

  "spaces.title": { en: "Spaces", "zh-TW": "專案空間", ja: "スペース" },
  "spaces.local": { en: "This computer", "zh-TW": "本機", ja: "このPC" },
  "spaces.new": { en: "+ Space", "zh-TW": "＋ 新增空間", ja: "＋ スペース" },
  "spaces.empty": { en: "No spaces yet", "zh-TW": "還沒有空間", ja: "スペースなし" },

  "lounge.title": { en: "Breakroom", "zh-TW": "茶水間", ja: "休憩室" },
  "lounge.list": { en: "Agents", "zh-TW": "成員列表", ja: "メンバー" },
  "lounge.quiet": { en: "Everyone is at their desk~", "zh-TW": "大家都在專心上班～", ja: "みんなデスクで作業中～" },
  "lounge.calling": { en: "Calling you!", "zh-TW": "在找你喔！", ja: "呼んでるよ！" },
  "lounge.done": { en: "Finished!", "zh-TW": "完成囉！", ja: "完了したよ！" },
  "lounge.none": { en: "No active agents", "zh-TW": "目前沒有執行中的 Agent", ja: "稼働中のエージェントなし" },

  "desk.empty": { en: "Empty desk", "zh-TW": "空辦公桌", ja: "空きデスク" },
  "desk.onBreak": { en: "☕ On break", "zh-TW": "☕ 去茶水間了", ja: "☕ 休憩中" },
  "desk.working": { en: "Working", "zh-TW": "工作中", ja: "作業中" },
  "desk.blocked": { en: "Needs you!", "zh-TW": "卡住了！", ja: "困り中！" },
  "desk.done": { en: "Done~ ♡", "zh-TW": "完成囉～♡", ja: "完了～♡" },
  "desk.idle": { en: "Relaxing", "zh-TW": "休息中", ja: "のんびり" },
  "desk.zoomed": { en: "Zoomed", "zh-TW": "已放大", ja: "拡大中" },
  "desk.help": { en: "Help!!", "zh-TW": "救命!!", ja: "助けて!!" },

  "water": { en: "💧 Water break!", "zh-TW": "💧 該喝水囉！", ja: "💧 お水タイム！" },
  "waterDone": { en: "Drank!", "zh-TW": "喝完了！", ja: "飲んだよ！" },

  "chat": {
    en: ["📱…", "need coffee ☕", "stretching~", "hehe", "so cozy", "♡", "after work? 🍰", "✨"],
    "zh-TW": ["📱…", "想喝咖啡 ☕", "伸懶腰～", "嘿嘿", "好舒服", "♡", "下班吃甜點？🍰", "✨"],
    ja: ["📱…", "コーヒー飲みたい ☕", "のび～", "えへへ", "まったり", "♡", "帰りにケーキ？🍰", "✨"],
  },
  "sip": {
    en: ["💧", "gulp gulp", "refreshing~", "🥤", "stay hydrated ♡"],
    "zh-TW": ["💧", "咕嚕咕嚕", "好清爽～", "🥤", "要多喝水 ♡"],
    ja: ["💧", "ごくごく", "ぷは～", "🥤", "水分補給 ♡"],
  },
  "cakeHere": { en: "Cake's here 🍰", "zh-TW": "蛋糕來囉 🍰", ja: "ケーキ届いたよ 🍰" },
  "cakeChat": {
    en: ["🍰", "so good!", "more tea?", "🫖", "best tea time", "strawberry ♡"],
    "zh-TW": ["🍰", "好好吃！", "再來點茶？", "🫖", "最棒的下午茶", "草莓 ♡"],
    ja: ["🍰", "おいしい！", "お茶おかわり？", "🫖", "最高のお茶会", "いちご ♡"],
  },
  "settings.party": { en: "🍰 Tea time", "zh-TW": "🍰 下午茶", ja: "🍰 お茶会" },

  "settings.scene": { en: "Scene", "zh-TW": "場景主題", ja: "シーン" },
  "settings.lang": { en: "Language", "zh-TW": "語言", ja: "言語" },
  "settings.deskSize": { en: "Desk height", "zh-TW": "桌面高度", ja: "デスク高さ" },
  "settings.cozy": { en: "Cozy", "zh-TW": "舒適", ja: "ゆったり" },
  "settings.compact": { en: "Compact", "zh-TW": "精簡", ja: "コンパクト" },
  "settings.preview": { en: "Preview", "zh-TW": "預覽測試", ja: "プレビュー" },
  "settings.forceLounge": { en: "Send idle to lounge", "zh-TW": "待機直接去茶水間", ja: "待機をすぐ休憩室へ" },
  "settings.time": { en: "Time", "zh-TW": "時間", ja: "時間" },
  "settings.water": { en: "💧 Water", "zh-TW": "💧 喝水提醒", ja: "💧 お水" },
  "settings.close": { en: "Close", "zh-TW": "關閉", ja: "閉じる" },

  "scene.pastel": { en: "Pastel", "zh-TW": "粉彩", ja: "パステル" },
  "scene.jirai": { en: "Jirai-kei", "zh-TW": "地雷系", ja: "地雷系" },
  "scene.gothic": { en: "Gothic", "zh-TW": "哥德深色", ja: "ゴスロリ" },
  "time.auto": { en: "Auto", "zh-TW": "自動", ja: "自動" },
  "time.12": { en: "Day", "zh-TW": "白天", ja: "昼" },
  "time.18": { en: "Dusk", "zh-TW": "黃昏", ja: "夕方" },
  "time.22": { en: "Night", "zh-TW": "夜晚", ja: "夜" },
};

export function getLang() {
  const saved = shared(LANG_KEY);
  return typeof saved === "string" && saved in LANGS ? saved : "zh-TW";
}

export function setLang(name) {
  if (name in LANGS) setShared(LANG_KEY, name);
}

export function t(key) {
  const e = T[key];
  if (!e) return key;
  return e[getLang()] ?? e.en;
}
