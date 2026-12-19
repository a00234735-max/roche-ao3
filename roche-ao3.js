/**
 * Roche Plugin: AO3 同人馆 (roche-ao3)
 * Author: 温语初
 * Version: 1.0.0
 *
 * 功能概览：
 * 1. 高还原 AO3 同人档案与追更界面（全页原生贴合，无外框，顶栏返回直接 closeApp）
 * 2. 读取 Roche 角色人设、会话绑定用户面具、有效世界书、长期与最近聊天记忆
 * 3. 自定义目标字数（1500/2500/4000/6000/8000 或手填 300~20000），写足 90%+ 字数
 * 4. 内置 8 套精选文风 + 自定义文风工坊 + 去八股写作禁令与一键正则净化
 * 5. 单章一键重 roll / 带要求重 roll + 酒馆式 < 1 / 2 > 左右翻页保留旧版，续写以前台版本为准
 * 6. 整篇删除二次确认、单章正文一键复制、全本 UTF-8 BOM TXT 下载
 * 7. 同人圈读者评论、角色本人围观评论、AO3 作品卡片直发聊天并支持点击回跳
 */
(function () {
  if (typeof window === "undefined" || !window.RochePlugin || typeof window.RochePlugin.register !== "function") {
    console.warn("[roche-ao3] window.RochePlugin.register 不可用");
    return;
  }

  const PLUGIN_ID = "roche-ao3";
  const APP_ID = "roche-ao3-home";
  const CARD_TYPE_ID = "ao3-work-card";
  const STYLE_ID = "roche-plugin-roche-ao3-style";
  const CARD_STYLE_ID = "roche-plugin-roche-ao3-card-style";
  const SHARED_LS_PREFIX = "roche_plugin_roche_ao3_shared_v1_";

  const STORAGE_KEYS = {
    WORKS: "works",
    STYLES: "styles",
    SETTINGS: "settings",
    PENDING_OPEN: "pendingOpenWork"
  };

  const RATINGS = {
    G: { code: "G", label: "G · 全年龄", color: "#56962c" },
    T: { code: "T", label: "T · 青少年", color: "#d6a400" },
    M: { code: "M", label: "M · 成熟向", color: "#e87a1c" },
    E: { code: "E", label: "E · 成人向 (18R)", color: "#990000" }
  };

  const CATEGORIES = {
    BG: "BG 言情",
    BL: "BL 耽美",
    GL: "GL 百合",
    GEN: "Gen 无CP",
    MULTI: "Multi 多线"
  };

  const DEFAULT_ANTI_CLICHE_PROMPT =
    "【去八股与自然语感禁令】严禁使用以下高频 AI 套话与油腻比喻：'像投入湖面的石子泛起层层涟漪'、'刻进骨血'、'如受惊的小兽'、'喉结上下滚动'、'眼里闪过一丝不易察觉的'、'空气仿佛凝固了'、'指节泛白'、'声音低沉沙哑得像砂纸'、'嘴角勾起一抹苦笑/弧度'、'心尖狠狠一颤'。请用具体动作、环境细节、生活化对白和克制的心理留白来推动情绪。";

  const ANTI_CLICHE_REGEX = [
    [/像投入[一平平静]*湖面[的]?石子[，,、]?泛起[层层细微]*涟漪/g, ""],
    [/刻[进在入]骨血[里中]?/g, "牢记在心"],
    [/如[同]?受惊的?小兽/g, "猛地一怔"],
    [/眼里闪过一丝不易察觉的/g, "神色微动，露出几分"],
    [/空气仿佛[在一瞬间]*凝固了?/g, "四周一时安静下来"],
    [/嘴角勾起一抹/g, "轻轻扬起嘴角，带着点"]
  ];

  const DEFAULT_STYLES = [
    {
      id: "ao3-classic",
      name: "AO3 经典叙事",
      prompt: "标准高质感同人叙事，情感递进细腻，对话自然贴合原著人设，场景描写有画面感与呼吸感。"
    },
    {
      id: "restrained-cinema",
      name: "白描克制 · 电影镜头",
      prompt: "少用形容词堆砌，多用镜头感强的动作、光影、声响和停顿留白，情感暗流涌动而不直白说破。"
    },
    {
      id: "sweet-daily",
      name: "甜宠日常 · 轻喜拉扯",
      prompt: "轻松温暖的生活流节奏，斗嘴与关心自然穿插，细节甜而不腻，有真实相处的烟火气。"
    },
    {
      id: "angst-tension",
      name: "酸涩暗恋 · 极限拉扯",
      prompt: "强调克制、试探、欲言又止的张力，注重细节反差与情绪余韵，避免狗血大喊大叫。"
    },
    {
      id: "jp-private",
      name: "日式私小说 · 细腻物哀",
      prompt: "偏清淡细腻的心理独白与季节感描写（雨声、电车、便利店灯光等），语速舒缓，留白感强。"
    },
    {
      id: "noir-suspense",
      name: "暗黑悬疑 · 宿命感",
      prompt: "冷峻紧凑的叙事节奏，氛围感强，人物博弈与试探步步紧逼，伏笔自然。"
    },
    {
      id: "classical-poetic",
      name: "古风雅韵 · 含蓄风骨",
      prompt: "文辞清雅有古意但不晦涩堆砌辞藻，注重礼数细节、山水意象与克制深情。"
    },
    {
      id: "road-romance",
      name: "公路浪漫 · 自由随性",
      prompt: "带点微风、夜路、音乐与短暂出逃感的散文式浪漫，对话松弛真实，氛围自由。"
    }
  ];

  const DEFAULT_SETTINGS = {
    defaultStyleId: "ao3-classic",
    antiClichePromptEnabled: true,
    antiClicheRegexEnabled: true,
    customSystemPrefix: "",
    customSystemSuffix: ""
  };

  /* ======================== 工具函数 ======================== */
  function uid(prefix) {
    try {
      if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
        return (prefix || "id") + "_" + crypto.randomUUID().slice(0, 12);
      }
    } catch (_) {}
    return (prefix || "id") + "_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
  }

  function escHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function countWords(text) {
    const s = String(text || "").replace(/\s+/g, "");
    return s.length;
  }

  function pad2(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function fmtDate(ms) {
    const d = new Date(ms || Date.now());
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function fmtDateTime(ms) {
    const d = new Date(ms || Date.now());
    return fmtDate(ms) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }

  function sanitizeFilename(name) {
    return String(name || "").replace(/[\\/:*?"<>|\r\n]+/g, "_").trim().slice(0, 60) || "ao3-work";
  }

  function sanitizeProse(text, enabled) {
    let out = String(text || "");
    let hits = 0;
    if (!enabled) return { text: out, hits: 0 };
    ANTI_CLICHE_REGEX.forEach(([re, rep]) => {
      out = out.replace(re, () => {
        hits += 1;
        return rep;
      });
    });
    return { text: out, hits };
  }

  /* ======================== 章节多版本（Swipes）管理 ======================== */
  function ensureChapterSwipes(ch) {
    if (!ch || typeof ch !== "object") return ch;
    if (!Array.isArray(ch.swipes) || !ch.swipes.length) {
      ch.swipes = [
        {
          title: ch.title || "",
          noteStart: ch.noteStart || "",
          content: ch.content || "",
          noteEnd: ch.noteEnd || "",
          words: ch.words || countWords(ch.content || ""),
          at: ch.at || Date.now()
        }
      ];
      ch.activeSwipe = 0;
    }
    let idx = Number(ch.activeSwipe);
    if (!Number.isFinite(idx) || idx < 0) idx = 0;
    if (idx >= ch.swipes.length) idx = ch.swipes.length - 1;
    ch.activeSwipe = idx;
    return ch;
  }

  function applyActiveSwipe(ch) {
    ensureChapterSwipes(ch);
    if (!ch || !ch.swipes || !ch.swipes.length) return ch;
    const sw = ch.swipes[ch.activeSwipe] || ch.swipes[0];
    ch.title = sw.title || "";
    ch.noteStart = sw.noteStart || "";
    ch.content = sw.content || "";
    ch.noteEnd = sw.noteEnd || "";
    ch.words = sw.words || countWords(ch.content);
    if (sw.at) ch.at = sw.at;
    return ch;
  }

  function syncCurrentSwipeFromChapter(ch) {
    ensureChapterSwipes(ch);
    ch.words = countWords(ch.content || "");
    ch.swipes[ch.activeSwipe] = {
      title: ch.title || "",
      noteStart: ch.noteStart || "",
      content: ch.content || "",
      noteEnd: ch.noteEnd || "",
      words: ch.words,
      at: ch.at || Date.now()
    };
    return ch;
  }

  function switchChapterSwipe(ch, delta) {
    ensureChapterSwipes(ch);
    let next = ch.activeSwipe + (Number(delta) || 0);
    if (next < 0) next = 0;
    if (next >= ch.swipes.length) next = ch.swipes.length - 1;
    ch.activeSwipe = next;
    applyActiveSwipe(ch);
    return { activeIndex: ch.activeSwipe, total: ch.swipes.length };
  }

  function appendChapterSwipe(ch, data) {
    ensureChapterSwipes(ch);
    const body = String((data && data.content) || "");
    ch.swipes.push({
      title: String((data && data.title) || ch.title || ""),
      noteStart: String((data && data.noteStart) || ""),
      content: body,
      noteEnd: String((data && data.noteEnd) || ""),
      words: countWords(body),
      at: (data && data.at) || Date.now()
    });
    ch.activeSwipe = ch.swipes.length - 1;
    applyActiveSwipe(ch);
    return { activeIndex: ch.activeSwipe, total: ch.swipes.length };
  }

  function deleteCurrentSwipe(ch) {
    ensureChapterSwipes(ch);
    if (ch.swipes.length <= 1) return false;
    ch.swipes.splice(ch.activeSwipe, 1);
    if (ch.activeSwipe >= ch.swipes.length) ch.activeSwipe = ch.swipes.length - 1;
    applyActiveSwipe(ch);
    return true;
  }

  function workTotalWords(work) {
    return (work && Array.isArray(work.chapters) ? work.chapters : []).reduce((sum, ch) => {
      ensureChapterSwipes(ch);
      applyActiveSwipe(ch);
      return sum + (Number(ch.words) || countWords(ch.content || ""));
    }, 0);
  }

  function formatChapterCopyText(work, chIdx) {
    if (!work || !Array.isArray(work.chapters) || !work.chapters.length) return "";
    const ch = work.chapters[Math.max(0, Math.min(Number(chIdx) || 0, work.chapters.length - 1))];
    if (!ch) return "";
    ensureChapterSwipes(ch);
    applyActiveSwipe(ch);
    return String(ch.content || "").trim();
  }

  function formatWorkFullTxt(work) {
    if (!work) return "";
    const chapters = Array.isArray(work.chapters) ? work.chapters : [];
    chapters.forEach((ch) => {
      ensureChapterSwipes(ch);
      applyActiveSwipe(ch);
    });
    const r = RATINGS[work.rating] || RATINGS.T;
    const cat = CATEGORIES[work.category] || work.category || "BG";
    const lines = [
      "《" + (work.title || "无题") + "》",
      "作者：" + (work.author || "佚名"),
      "分级：" + r.label + " · " + cat,
      work.fandom ? "原作/圈：" + work.fandom : "",
      work.relationships && work.relationships.length ? "CP/关系：" + work.relationships.join("、") : "",
      work.characters && work.characters.length ? "角色：" + work.characters.join("、") : "",
      work.tags && work.tags.length ? "标签：" + work.tags.join("、") : "",
      "统计：共 " + chapters.length + " 章 · 约 " + workTotalWords(work) + " 字" + (work.isComplete ? "（已完结）" : "（连载中）")
    ].filter(Boolean);

    if (work.summary) {
      lines.push("", "【简介】", String(work.summary).trim());
    }
    lines.push("", "========================================");

    chapters.forEach((ch, idx) => {
      lines.push("", "第 " + (idx + 1) + " 章  " + (ch.title || "第" + (idx + 1) + "章"), "----------------------------------------");
      if (ch.noteStart) lines.push("【作者的话（章前）】" + String(ch.noteStart).trim(), "");
      lines.push(String(ch.content || "").trim());
      if (ch.noteEnd) lines.push("", "【作者的话（章末）】" + String(ch.noteEnd).trim());
      lines.push("");
    });
    return lines.join("\n").trim() + "\n";
  }

  /* ======================== 共享镜像辅助（供卡片点击回跳） ======================== */
  function readShared(key) {
    try {
      if (typeof localStorage !== "undefined") {
        const raw = localStorage.getItem(SHARED_LS_PREFIX + key);
        if (raw) return JSON.parse(raw);
      }
    } catch (_) {}
    return null;
  }

  function writeShared(key, val) {
    try {
      if (typeof localStorage !== "undefined") {
        if (val == null) localStorage.removeItem(SHARED_LS_PREFIX + key);
        else localStorage.setItem(SHARED_LS_PREFIX + key, JSON.stringify(val));
      }
    } catch (_) {}
  }

  async function copyToClipboard(text) {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {}
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return Boolean(ok);
    } catch (_) {
      return false;
    }
  }

  /* ======================== 提示词构建与解析 ======================== */
  function extractSection(text, tag) {
    const re = new RegExp("===" + tag + "===[\\r\\n]*([\\s\\S]*?)(?====[A-Z_]+===|$)", "i");
    const m = String(text || "").match(re);
    return m ? m[1].trim() : "";
  }

  function parseNewWorkOutput(rawText, fallback) {
    const text = String(rawText || "").trim();
    const title = extractSection(text, "TITLE") || (fallback && fallback.title) || "无题";
    const author = extractSection(text, "AUTHOR") || (fallback && fallback.author) || "匿名同人写手";
    const summary = extractSection(text, "SUMMARY") || "";
    const chTitle = extractSection(text, "CH_TITLE") || "第一章";
    const noteStart = extractSection(text, "NOTE_START") || "";
    const noteEnd = extractSection(text, "NOTE_END") || "";
    let body = extractSection(text, "BODY");
    if (!body) body = text.replace(/===[A-Z_]+===/g, "").trim();
    return { title, author, summary, chTitle, noteStart, body, noteEnd };
  }

  function parseChapterOutput(rawText, chNum) {
    const text = String(rawText || "").trim();
    const title = extractSection(text, "CH_TITLE") || ("第" + chNum + "章");
    const noteStart = extractSection(text, "NOTE_START") || "";
    const noteEnd = extractSection(text, "NOTE_END") || "";
    let body = extractSection(text, "BODY");
    if (!body) body = text.replace(/===[A-Z_]+===/g, "").trim();
    return { title, noteStart, body, noteEnd };
  }

  function buildRatingRule(code) {
    if (code === "G") return "分级 G（全年龄）：温和健康，无暴力与成人描写。";
    if (code === "M") return "分级 M（成熟向）：允许较深的情感冲突与成人议题，注意审美分寸。";
    if (code === "E") return "分级 E（成人向）：允许浓烈张力与亲密氛围，注重文学质感与情绪流动。";
    return "分级 T（青少年）：情感细腻自然，可含轻度冲突与亲密互动。";
  }

  function applyCustomSys(sys, settings) {
    const parts = [];
    if (settings && settings.customSystemPrefix && settings.customSystemPrefix.trim()) {
      parts.push(settings.customSystemPrefix.trim());
    }
    parts.push(sys);
    if (settings && settings.antiClichePromptEnabled !== false) {
      parts.push(DEFAULT_ANTI_CLICHE_PROMPT);
    }
    if (settings && settings.customSystemSuffix && settings.customSystemSuffix.trim()) {
      parts.push(settings.customSystemSuffix.trim());
    }
    return parts.filter(Boolean).join("\n\n");
  }

  async function collectRocheContext(roche, selectedChars, opts) {
    const blocks = [];
    let userPersona = null;
    const primaryConv = selectedChars[0] && selectedChars[0].conversationId;
    try {
      if (primaryConv && typeof roche.persona.getUserPersonaForConversation === "function") {
        userPersona = await roche.persona.getUserPersonaForConversation(primaryConv);
      }
      if (!userPersona) userPersona = await roche.persona.getActiveUserPersona();
    } catch (_) {}

    if (opts.includeMe && userPersona) {
      blocks.push("【主角之一（用户身份）】" + (userPersona.name || userPersona.handle || "我") + "\n" + (userPersona.persona || userPersona.bio || ""));
    }

    for (const c of selectedChars) {
      const charBlock = ["【角色】" + (c.name || c.handle) + (c.handle && c.handle !== c.name ? "（昵称：" + c.handle + "）" : "")];
      if (c.persona || c.bio) charBlock.push("人设：" + (c.persona || c.bio));
      if (c.conversationId) {
        if (opts.useWb && typeof roche.worldbook.getEffectiveEntries === "function") {
          try {
            const wb = await roche.worldbook.getEffectiveEntries({ conversationId: c.conversationId, includeGlobal: true, includeMounted: true });
            const entries = (wb && wb.entries) || [];
            if (entries.length) {
              charBlock.push("世界书：\n" + entries.slice(0, 12).map((e) => "- " + (e.title || "") + "：" + String(e.content || "").slice(0, 220)).join("\n"));
            }
          } catch (_) {}
        }
        if (opts.useMem) {
          try {
            const lt = await roche.memory.getLongTerm({ conversationId: c.conversationId, limit: 40 });
            if (lt) {
              const mLines = [];
              if (lt.core && lt.core.summary) mLines.push("核心记忆：" + lt.core.summary);
              (lt.facts || []).slice(-15).forEach((f) => {
                const t = f.summaryText || f.action || f.text || "";
                if (t) mLines.push("- " + t);
              });
              if (mLines.length) charBlock.push("记忆：\n" + mLines.join("\n"));
            }
          } catch (_) {}
          try {
            const st = await roche.memory.getShortTerm({ conversationId: c.conversationId, limit: 25 });
            if (Array.isArray(st) && st.length) {
              charBlock.push("最近私聊参考：\n" + st.filter((m) => m && m.text).map((m) => (m.senderHandle || m.senderName || "成员") + "：" + String(m.text).slice(0, 140)).join("\n"));
            }
          } catch (_) {}
        }
      }
      blocks.push(charBlock.join("\n"));
    }

    return {
      userPersona,
      contextText: blocks.join("\n\n")
    };
  }

  function buildNewWorkMessages(params) {
    const targetWords = Math.max(300, Math.min(20000, Number(params.targetWords) || 4000));
    const minWords = Math.round(targetWords * 0.9);
    const sys = [
      "你是一位备受喜爱的 AO3 高质量同人作者。请根据给定设定创作一篇新的同人作品第 1 章。",
      buildRatingRule(params.rating || "T"),
      params.style ? "【文风要求：" + params.style.name + "】" + params.style.prompt : "",
      "【字数要求】请严格写足目标字数：正文至少 " + minWords + " 字，目标约 " + targetWords + " 字；充分展开剧情推进、对话交锋与感官细节，切忌草率概括。",
      "【输出格式】请严格按照以下标记输出：",
      "===TITLE===\n（作品标题）",
      "===AUTHOR===\n（一个贴合 AO3 风格的作者笔名）",
      "===SUMMARY===\n（作品简介，2-3句）",
      "===CH_TITLE===\n（第1章标题）",
      "===NOTE_START===\n（可选，章前作者的话或提示，1句）",
      "===BODY===\n（第1章完整正文，不少于 " + minWords + " 字）",
      "===NOTE_END===\n（可选，章末作者的话，1-2句）",
      params.contextText ? "\n【世界与角色资料】\n" + params.contextText : ""
    ].filter(Boolean).join("\n");

    const userMsg = [
      "原作/圈：" + (params.fandom || "同人"),
      "分类：" + (CATEGORIES[params.category] || params.category || "BG"),
      params.relationships.length ? "CP/关系：" + params.relationships.join("、") : "",
      params.tags.length ? "标签：" + params.tags.join("、") : "",
      "目标字数：约 " + targetWords + " 字（不少于 " + minWords + " 字）",
      "灵感 / 梗概：" + (params.premise || "自由发挥一个贴合人设的精彩开篇。")
    ].filter(Boolean).join("\n");

    return [
      { role: "system", content: applyCustomSys(sys, params.settings) },
      { role: "user", content: userMsg }
    ];
  }

  function buildContinueMessages(params) {
    const work = params.work;
    const chapters = work.chapters || [];
    const nextNum = chapters.length + 1;
    const targetWords = Math.max(300, Math.min(20000, Number(params.targetWords) || 4000));
    const minWords = Math.round(targetWords * 0.9);

    const prevText = chapters.map((ch, idx) => {
      ensureChapterSwipes(ch);
      applyActiveSwipe(ch);
      const isLast = idx === chapters.length - 1;
      const body = String(ch.content || "");
      const excerpt = isLast ? body.slice(-1500) : (body.slice(0, 320) + "……" + body.slice(-260));
      return "【第" + (idx + 1) + "章 " + (ch.title || "") + "】\n" + excerpt;
    }).join("\n\n");

    const sys = [
      "你是 AO3 连载作品《" + work.title + "》（笔名：" + work.author + "）的作者。请无缝续写第 " + nextNum + " 章。",
      buildRatingRule(work.rating || "T"),
      params.style ? "【文风要求：" + params.style.name + "】" + params.style.prompt : "",
      params.markComplete
        ? "本章为【完结章】，请收束情感与伏笔，给出完整有余韵的结局。"
        : "本章为连载章节，请推进剧情与人物关系，章末留出自然余韵。",
      "【字数要求】严格写足目标字数：正文至少 " + minWords + " 字，目标约 " + targetWords + " 字。",
      "严格按以下标记输出：\n===CH_TITLE===\n（第" + nextNum + "章标题）\n===NOTE_START===\n（可选，1句）\n===BODY===\n（本章正文）\n===NOTE_END===\n（可选，1-2句）",
      params.contextText ? "\n【角色参考】\n" + params.contextText : ""
    ].filter(Boolean).join("\n");

    const userMsg = [
      "作品：《" + work.title + "》｜CP：" + (work.relationships || []).join("、") + "｜简介：" + (work.summary || ""),
      "【前文回顾（以当前前台版本为准）】\n" + prevText,
      "【目标字数】约 " + targetWords + " 字（不少于 " + minWords + " 字）",
      "【本章方向】" + (params.direction || (params.markComplete ? "自然收束完结。" : "顺应前文自然推进剧情与感情线。"))
    ].join("\n\n");

    return [
      { role: "system", content: applyCustomSys(sys, params.settings) },
      { role: "user", content: userMsg }
    ];
  }

  function buildRerollMessages(params) {
    const work = params.work;
    const chIdx = Math.max(0, Number(params.chIdx) || 0);
    const chNum = chIdx + 1;
    const targetWords = Math.max(300, Math.min(20000, Number(params.targetWords) || 4000));
    const minWords = Math.round(targetWords * 0.9);
    const allChapters = work.chapters || [];
    const curCh = allChapters[chIdx] || {};
    ensureChapterSwipes(curCh);
    applyActiveSwipe(curCh);

    const prevList = allChapters.slice(0, chIdx);
    const prevText = prevList.map((ch, idx) => {
      ensureChapterSwipes(ch);
      applyActiveSwipe(ch);
      const isLast = idx === prevList.length - 1;
      const body = String(ch.content || "");
      const excerpt = isLast ? body.slice(-1500) : (body.slice(0, 320) + "……" + body.slice(-260));
      return "【第" + (idx + 1) + "章 " + (ch.title || "") + "】\n" + excerpt;
    }).join("\n\n");

    const sys = [
      "你是 AO3 作品《" + work.title + "》（笔名：" + work.author + "）的作者。现在请你正式撰写第 " + chNum + " 章。",
      chIdx === 0
        ? "1. 保持作品核心设定、CP 关系与基调，用全新的切入点、场景调度与对白写出第 1 章，避开参考废稿的句式。"
        : "1. 紧承前 " + chIdx + " 章的剧情与人物状态，用不同的切入角度、场景细节与对白写出第 " + chNum + " 章，避开参考废稿的重复桥段。",
      "2. " + buildRatingRule(work.rating || "T"),
      params.style ? "3. 【文风要求：" + params.style.name + "】" + params.style.prompt : "",
      "4. 保持完全沉浸的正常连载口吻：标题、正文以及「作者的话（NOTE_START / NOTE_END）」中严禁出现“重写”“重写完毕”“重roll”“新版”“旧版”“修改版”等打破第四面墙的字眼；作者的话只能像正常更新一样随口和读者互动，或直接留空。",
      "5. 严格写足目标字数：正文至少 " + minWords + " 字，目标约 " + targetWords + " 字。",
      "6. 严格按以下标记输出：\n===CH_TITLE===\n（第" + chNum + "章标题）\n===NOTE_START===\n（可选，正常连载更新感言，禁止提重写/改稿）\n===BODY===\n（本章正文）\n===NOTE_END===\n（可选，正常连载章末感言，禁止提重写/改稿）",
      params.contextText ? "\n【角色参考】\n" + params.contextText : ""
    ].filter(Boolean).join("\n");

    const userParts = [
      "作品：《" + work.title + "》｜CP：" + (work.relationships || []).join("、") + "｜简介：" + (work.summary || "")
    ];
    if (prevText) userParts.push("【前文回顾（以前台版本为准）】\n" + prevText);
    if (curCh.content) {
      userParts.push("【需避开的开头片段（仅作去重参考，勿在文内或作者的话中提及）】\n" + String(curCh.content).slice(0, 240) + "……");
    }
    userParts.push(
      "【目标字数】约 " + targetWords + " 字（不少于 " + minWords + " 字）",
      "【本章剧情方向】" + (params.direction || "保留人物与情感张力，顺着前文写出自然精彩的叙事节奏与细节。")
    );

    return [
      { role: "system", content: applyCustomSys(sys, params.settings) },
      { role: "user", content: userParts.join("\n\n") }
    ];
  }

  /* ======================== 聊天 AO3 卡片 ======================== */
  function ensureCardStyles() {
    if (document.getElementById(CARD_STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = CARD_STYLE_ID;
    style.textContent = `
      .roche-ao3-chat-card {
        display: block;
        width: 100%;
        min-width: 220px;
        max-width: 290px;
        text-align: left;
        background: #ffffff;
        border: 1px solid #d9d4cc;
        border-left: 4px solid #990000;
        border-radius: 10px;
        padding: 11px 13px;
        color: #2a2a2a;
        cursor: pointer;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        box-sizing: border-box;
      }
      .roche-ao3-chat-card__brand {
        font-size: 11px;
        font-weight: 700;
        color: #990000;
        margin-bottom: 4px;
      }
      .roche-ao3-chat-card__title {
        font-size: 14.5px;
        font-weight: 700;
        color: #990000;
        line-height: 1.35;
      }
      .roche-ao3-chat-card__meta {
        margin-top: 3px;
        font-size: 11.5px;
        color: #666;
      }
      .roche-ao3-chat-card__snip {
        margin-top: 7px;
        font-size: 12.5px;
        line-height: 1.5;
        color: #3a3a3a;
        word-break: break-word;
      }
      .roche-ao3-chat-card__foot {
        margin-top: 8px;
        font-size: 11px;
        color: #990000;
        font-weight: 600;
      }
    `;
    document.head.appendChild(style);
  }

  function renderWorkCardDom(container, message, roche) {
    ensureCardStyles();
    const d = message.cardData || {};
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "roche-ao3-chat-card";
    btn.innerHTML =
      '<div class="roche-ao3-chat-card__brand">AO3 同人馆</div>' +
      '<div class="roche-ao3-chat-card__title"></div>' +
      '<div class="roche-ao3-chat-card__meta"></div>' +
      '<div class="roche-ao3-chat-card__snip"></div>' +
      '<div class="roche-ao3-chat-card__foot">点击在 AO3 同人馆中阅读 →</div>';

    btn.querySelector(".roche-ao3-chat-card__title").textContent = d.title || "同人作品";
    btn.querySelector(".roche-ao3-chat-card__meta").textContent =
      "by " + (d.author || "佚名") + " · " + (d.rating || "T") + " · 约 " + (d.words || 0) + " 字";
    btn.querySelector(".roche-ao3-chat-card__snip").textContent = d.snippet || (message.modelText || "").slice(0, 120);

    btn.onclick = () => {
      if (roche && roche.chat && typeof roche.chat.dispatchCardAction === "function") {
        roche.chat.dispatchCardAction({
          conversationId: message.conversationId,
          messageId: message.id,
          action: "open_work",
          payload: { workId: d.workId || "", chIdx: Number(d.chIdx) || 0 }
        });
      }
    };
    container.replaceChildren(btn);
  }

  /* ======================== App 样式 ======================== */
  function buildAppStyles() {
    return `
      .roche-plugin-roche-ao3 {
        position: relative;
        display: flex;
        flex-direction: column;
        width: 100%;
        height: 100%;
        min-width: 0;
        min-height: 0;
        overflow: hidden;
        background: #f9f7f4;
        color: #2a2a2a;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", sans-serif;
        box-sizing: border-box;
      }
      .roche-plugin-roche-ao3 * { box-sizing: border-box; }
      .roche-plugin-roche-ao3 [hidden] { display: none !important; }
      .roche-plugin-roche-ao3 .ao3-top {
        flex: 0 0 auto;
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 10px 14px;
        background: #990000;
        color: #ffffff;
      }
      .roche-plugin-roche-ao3 .ao3-top-btn {
        flex: 0 0 auto;
        height: 32px;
        padding: 0 10px;
        border-radius: 16px;
        border: 1px solid rgba(255,255,255,0.35);
        background: rgba(255,255,255,0.14);
        color: #fff;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
      }
      .roche-plugin-roche-ao3 .ao3-brand {
        flex: 1 1 auto;
        min-width: 0;
        font-size: 16px;
        font-weight: 700;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .roche-plugin-roche-ao3 .ao3-busy {
        flex: 0 0 auto;
        padding: 8px 14px;
        background: #fff3cd;
        border-bottom: 1px solid #ffe69c;
        color: #664d03;
        font-size: 12.5px;
      }
      .roche-plugin-roche-ao3 .ao3-main {
        flex: 1 1 auto;
        min-height: 0;
        overflow-y: auto;
        padding: 12px 14px 20px;
      }
      .roche-plugin-roche-ao3 .ao3-nav {
        flex: 0 0 auto;
        display: flex;
        border-top: 1px solid #e2ddd5;
        background: #ffffff;
      }
      .roche-plugin-roche-ao3 .ao3-nav-btn {
        flex: 1;
        height: 50px;
        border: 0;
        background: transparent;
        color: #666;
        font-size: 12.5px;
        font-weight: 600;
        cursor: pointer;
      }
      .roche-plugin-roche-ao3 .ao3-nav-btn.is-active {
        color: #990000;
        border-top: 2px solid #990000;
      }
      .roche-plugin-roche-ao3 .ao3-work-item {
        background: #ffffff;
        border: 1px solid #e2ddd5;
        border-radius: 10px;
        padding: 13px 14px;
        margin-bottom: 10px;
        cursor: pointer;
      }
      .roche-plugin-roche-ao3 .ao3-work-title {
        font-size: 16px;
        font-weight: 700;
        color: #990000;
        line-height: 1.35;
      }
      .roche-plugin-roche-ao3 .ao3-work-author {
        font-size: 12.5px;
        color: #666;
        margin-top: 2px;
      }
      .roche-plugin-roche-ao3 .ao3-tags {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
        margin-top: 8px;
      }
      .roche-plugin-roche-ao3 .ao3-tag {
        font-size: 11.5px;
        padding: 2px 7px;
        border-radius: 4px;
        background: #f1ede6;
        color: #444;
      }
      .roche-plugin-roche-ao3 .ao3-tag.is-cp {
        background: #f8e5e5;
        color: #8a0000;
        font-weight: 600;
      }
      .roche-plugin-roche-ao3 .ao3-work-sum {
        margin-top: 8px;
        font-size: 13px;
        line-height: 1.55;
        color: #3b3b3b;
      }
      .roche-plugin-roche-ao3 .ao3-work-stat {
        margin-top: 8px;
        font-size: 11.5px;
        color: #777;
      }
      .roche-plugin-roche-ao3 .ao3-field {
        margin-bottom: 12px;
      }
      .roche-plugin-roche-ao3 .ao3-field label {
        display: block;
        font-size: 12.5px;
        font-weight: 600;
        color: #444;
        margin-bottom: 5px;
      }
      .roche-plugin-roche-ao3 .ao3-input,
      .roche-plugin-roche-ao3 .ao3-select,
      .roche-plugin-roche-ao3 .ao3-textarea {
        width: 100%;
        padding: 9px 11px;
        border: 1px solid #d5cfc6;
        border-radius: 8px;
        font-size: 14px;
        font-family: inherit;
        background: #ffffff;
        color: #222;
      }
      .roche-plugin-roche-ao3 .ao3-textarea {
        min-height: 82px;
        resize: vertical;
      }
      .roche-plugin-roche-ao3 .ao3-btn {
        height: 36px;
        padding: 0 13px;
        border-radius: 8px;
        border: 1px solid #d5cfc6;
        background: #ffffff;
        color: #2a2a2a;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
      }
      .roche-plugin-roche-ao3 .ao3-btn.is-sm {
        height: 30px;
        padding: 0 10px;
        font-size: 12px;
      }
      .roche-plugin-roche-ao3 .ao3-btn.is-primary {
        border-color: #990000;
        background: #990000;
        color: #ffffff;
      }
      .roche-plugin-roche-ao3 .ao3-btn.is-danger {
        border-color: #e5b4b4;
        color: #b00020;
      }
      .roche-plugin-roche-ao3 .ao3-btn:disabled {
        opacity: 0.5;
        cursor: default;
      }
      .roche-plugin-roche-ao3 .ao3-check {
        display: flex;
        align-items: center;
        gap: 7px;
        margin-bottom: 8px;
        font-size: 13px;
        color: #333;
      }
      .roche-plugin-roche-ao3 .ao3-char-grid {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .roche-plugin-roche-ao3 .ao3-char-pill {
        padding: 5px 10px;
        border-radius: 16px;
        border: 1px solid #d5cfc6;
        background: #fff;
        font-size: 12.5px;
        cursor: pointer;
      }
      .roche-plugin-roche-ao3 .ao3-char-pill.is-on {
        border-color: #990000;
        background: #990000;
        color: #fff;
      }
      .roche-plugin-roche-ao3 .ao3-reader {
        position: absolute;
        inset: 0;
        z-index: 10;
        display: flex;
        flex-direction: column;
        background: #fcfaf7;
      }
      .roche-plugin-roche-ao3 .ao3-reader-body {
        flex: 1 1 auto;
        min-height: 0;
        overflow-y: auto;
        padding: 16px 16px 36px;
      }
      .roche-plugin-roche-ao3 .ao3-ch-bar {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
        margin: 12px 0;
      }
      .roche-plugin-roche-ao3 .ao3-prose {
        font-size: 15.5px;
        line-height: 1.9;
        color: #222;
      }
      .roche-plugin-roche-ao3 .ao3-prose p {
        margin: 0 0 14px;
        text-indent: 2em;
      }
      .roche-plugin-roche-ao3 .ao3-note {
        padding: 10px 12px;
        margin: 12px 0;
        border-left: 3px solid #990000;
        background: #f3efe8;
        font-size: 13px;
        line-height: 1.6;
        color: #444;
      }
      .roche-plugin-roche-ao3 .ao3-swipe-bar {
        margin: 18px 0 14px;
        padding: 11px 12px;
        border: 1px solid #e2ddd5;
        border-radius: 10px;
        background: rgba(153,0,0,0.03);
      }
      .roche-plugin-roche-ao3 .ao3-swipe-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
      }
      .roche-plugin-roche-ao3 .ao3-pager {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .roche-plugin-roche-ao3 .ao3-pager-btn {
        width: 32px;
        height: 32px;
        border-radius: 8px;
        border: 1px solid #d5cfc6;
        background: #fff;
        font-size: 16px;
        font-weight: 700;
        cursor: pointer;
      }
      .roche-plugin-roche-ao3 .ao3-pager-btn:disabled {
        opacity: 0.35;
        cursor: default;
      }
      .roche-plugin-roche-ao3 .ao3-cmt {
        padding: 10px 12px;
        border: 1px solid #e2ddd5;
        border-radius: 8px;
        background: #fff;
        margin-top: 8px;
      }
      .roche-plugin-roche-ao3 .ao3-modal-mask {
        position: absolute;
        inset: 0;
        z-index: 20;
        background: rgba(0,0,0,0.38);
        display: flex;
        align-items: flex-end;
      }
      .roche-plugin-roche-ao3 .ao3-modal-sheet {
        width: 100%;
        max-height: 88%;
        background: #fff;
        border-radius: 16px 16px 0 0;
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
      .roche-plugin-roche-ao3 .ao3-modal-head {
        flex: 0 0 auto;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 13px 16px;
        border-bottom: 1px solid #eee;
        font-size: 15px;
        font-weight: 700;
      }
      .roche-plugin-roche-ao3 .ao3-modal-body {
        flex: 1 1 auto;
        min-height: 0;
        overflow-y: auto;
        padding: 14px 16px 22px;
      }
    `;
  }

  /* ======================== 注册 Roche 插件 ======================== */
  window.RochePlugin.register({
    id: PLUGIN_ID,
    name: "AO3 同人馆",
    version: "1.0.0",

    chat: {
      messageTypes: [
        {
          id: CARD_TYPE_ID,
          name: "AO3 同人卡片",
          scope: { conversationTypes: ["direct", "group"] },
          mount(container, message, roche) {
            renderWorkCardDom(container, message, roche);
          },
          update(container, message, roche) {
            renderWorkCardDom(container, message, roche);
          },
          unmount(container) {
            container.replaceChildren();
          },
          async onAction(message, action, payload, roche) {
            if (action === "open_work") {
              const target = {
                workId: (payload && payload.workId) || (message.cardData && message.cardData.workId) || "",
                chIdx: Number((payload && payload.chIdx) || (message.cardData && message.cardData.chIdx) || 0)
              };
              if (target.workId) {
                writeShared(STORAGE_KEYS.PENDING_OPEN, target);
                if (roche && roche.storage) {
                  try { await roche.storage.set(STORAGE_KEYS.PENDING_OPEN, target); } catch (_) {}
                }
              }
              if (roche && roche.ui && typeof roche.ui.openApp === "function") {
                roche.ui.openApp(APP_ID);
              }
            }
          }
        }
      ]
    },

    apps: [
      {
        id: APP_ID,
        name: "AO3 同人馆",
        icon: "book",
        iconImage: "",

        async mount(container, roche) {
          let styleEl = document.getElementById(STYLE_ID);
          if (!styleEl) {
            styleEl = document.createElement("style");
            styleEl.id = STYLE_ID;
            styleEl.textContent = buildAppStyles();
            document.head.appendChild(styleEl);
          }

          let works = [];
          let styles = DEFAULT_STYLES.map((s) => Object.assign({}, s));
          let settings = Object.assign({}, DEFAULT_SETTINGS);
          let characters = [];

          try {
            const w = await roche.storage.get(STORAGE_KEYS.WORKS);
            if (Array.isArray(w)) works = w;
          } catch (_) {}
          try {
            const st = await roche.storage.get(STORAGE_KEYS.STYLES);
            if (Array.isArray(st) && st.length) styles = st;
          } catch (_) {}
          try {
            const cfg = await roche.storage.get(STORAGE_KEYS.SETTINGS);
            if (cfg && typeof cfg === "object") settings = Object.assign({}, DEFAULT_SETTINGS, cfg);
          } catch (_) {}
          try {
            characters = (await roche.character.list()) || [];
          } catch (_) {}

          const ui = {
            tab: "archive",
            search: "",
            readerWorkId: "",
            readerChIdx: 0,
            selectedCharIds: characters[0] ? [characters[0].id] : [],
            busy: ""
          };

          container.innerHTML =
            '<div class="roche-plugin-roche-ao3">' +
            '  <header class="ao3-top">' +
            '    <button class="ao3-top-btn" id="ao3-close" type="button">⌂ 桌面</button>' +
            '    <div class="ao3-brand">AO3 同人馆</div>' +
            '    <button class="ao3-top-btn" id="ao3-set" type="button">⚙ 设置</button>' +
            "  </header>" +
            '  <div class="ao3-busy" id="ao3-busy" hidden></div>' +
            '  <main class="ao3-main" id="ao3-main"></main>' +
            '  <nav class="ao3-nav" id="ao3-nav">' +
            '    <button class="ao3-nav-btn is-active" data-tab="archive" type="button">📚 档案</button>' +
            '    <button class="ao3-nav-btn" data-tab="follow" type="button">🔖 追更</button>' +
            '    <button class="ao3-nav-btn" data-tab="create" type="button">✍️ 创作</button>' +
            '    <button class="ao3-nav-btn" data-tab="styles" type="button">🖋️ 文风</button>' +
            "  </nav>" +
            '  <section class="ao3-reader" id="ao3-reader" hidden></section>' +
            '  <div class="ao3-modal-mask" id="ao3-modal" hidden></div>' +
            "</div>";

          const root = container.firstElementChild;
          const q = (sel) => root.querySelector(sel);

          function setBusy(text) {
            ui.busy = text || "";
            const el = q("#ao3-busy");
            if (!el) return;
            el.hidden = !ui.busy;
            el.textContent = ui.busy;
          }

          async function persistWorks() {
            try { await roche.storage.set(STORAGE_KEYS.WORKS, works); } catch (_) {}
          }
          async function persistStyles() {
            try { await roche.storage.set(STORAGE_KEYS.STYLES, styles); } catch (_) {}
          }
          async function persistSettings() {
            try { await roche.storage.set(STORAGE_KEYS.SETTINGS, settings); } catch (_) {}
          }

          function getWork(id) {
            return works.find((w) => w.id === id) || null;
          }
          function getStyle(id) {
            return styles.find((s) => s.id === id) || styles[0] || DEFAULT_STYLES[0];
          }

          function resolveWordsInput(selEl, customEl, fallback) {
            if (!selEl) return fallback;
            if (selEl.value === "custom") {
              const v = parseInt(customEl && customEl.value, 10);
              if (!Number.isFinite(v) || v < 300) return fallback;
              return Math.min(20000, v);
            }
            return parseInt(selEl.value, 10) || fallback;
          }

          function closeModal() {
            const m = q("#ao3-modal");
            m.hidden = true;
            m.replaceChildren();
          }

          function openModal(title, bodyHtml, onReady) {
            const m = q("#ao3-modal");
            m.hidden = false;
            m.innerHTML =
              '<div class="ao3-modal-sheet">' +
              '  <div class="ao3-modal-head"><span id="am-title"></span><button class="ao3-btn is-sm" id="am-close" type="button">✕</button></div>' +
              '  <div class="ao3-modal-body">' + bodyHtml + "</div>" +
              "</div>";
            m.querySelector("#am-title").textContent = title;
            m.querySelector("#am-close").onclick = closeModal;
            m.onclick = (e) => { if (e.target === m) closeModal(); };
            if (typeof onReady === "function") onReady(m);
          }

          /* ======================== 渲染各主标签页 ======================== */
          function renderWorkList(list, emptyMsg) {
            const main = q("#ao3-main");
            main.innerHTML =
              '<div class="ao3-field"><input id="ao3-search" class="ao3-input" type="search" value="' +
              escHtml(ui.search) + '" placeholder="搜索标题、CP、标签或作者…"></div><div id="ao3-list-box"></div>';

            main.querySelector("#ao3-search").oninput = (e) => {
              ui.search = e.target.value;
              renderCurrentTab();
            };

            const kw = ui.search.trim().toLowerCase();
            const filtered = list.filter((w) => {
              if (!kw) return true;
              const hay = [w.title, w.author, w.summary, ...(w.relationships || []), ...(w.tags || [])].join(" ").toLowerCase();
              return hay.includes(kw);
            });

            const box = main.querySelector("#ao3-list-box");
            if (!filtered.length) {
              box.innerHTML = '<div style="text-align:center;color:#777;padding:42px 16px;font-size:13.5px;">' + escHtml(emptyMsg) + "</div>";
              return;
            }

            const frag = document.createDocumentFragment();
            filtered.forEach((w) => {
              const card = document.createElement("div");
              card.className = "ao3-work-item";
              const r = RATINGS[w.rating] || RATINGS.T;
              const chCount = (w.chapters && w.chapters.length) || 0;
              card.innerHTML =
                '<div class="ao3-work-title"></div>' +
                '<div class="ao3-work-author"></div>' +
                '<div class="ao3-tags"></div>' +
                '<div class="ao3-work-sum"></div>' +
                '<div class="ao3-work-stat"></div>';

              card.querySelector(".ao3-work-title").textContent = w.title || "无题";
              card.querySelector(".ao3-work-author").textContent = "by " + (w.author || "佚名") + " · " + r.label;

              const tagWrap = card.querySelector(".ao3-tags");
              (w.relationships || []).forEach((cp) => {
                const s = document.createElement("span");
                s.className = "ao3-tag is-cp";
                s.textContent = cp;
                tagWrap.appendChild(s);
              });
              (w.tags || []).slice(0, 6).forEach((t) => {
                const s = document.createElement("span");
                s.className = "ao3-tag";
                s.textContent = t;
                tagWrap.appendChild(s);
              });

              card.querySelector(".ao3-work-sum").textContent = w.summary || "（暂无简介）";
              card.querySelector(".ao3-work-stat").textContent =
                "字数 " + workTotalWords(w) + " · 章节 " + chCount + "/" + (w.isComplete ? chCount : "?") +
                " · Kudos " + (w.kudos || 0) + " · 更新 " + fmtDate(w.updatedAt || w.createdAt);

              card.onclick = () => openReader(w.id, w.lastReadCh || 0);
              frag.appendChild(card);
            });
            box.replaceChildren(frag);
          }

          function renderCreateTab() {
            const main = q("#ao3-main");
            const styleOpts = styles.map((s) =>
              '<option value="' + escHtml(s.id) + '"' + (s.id === settings.defaultStyleId ? " selected" : "") + ">" + escHtml(s.name) + "</option>"
            ).join("");

            main.innerHTML =
              '<div class="ao3-field"><label>选择参演角色（可多选，自动读取人设）</label><div class="ao3-char-grid" id="cr-chars"></div></div>' +
              '<label class="ao3-check"><input id="cr-me" type="checkbox" checked><span>把「我（当前面具）」作为主角之一写入 CP</span></label>' +
              '<label class="ao3-check"><input id="cr-wb" type="checkbox" checked><span>读取有效世界书设定</span></label>' +
              '<label class="ao3-check"><input id="cr-mem" type="checkbox" checked><span>读取角色长期记忆与最近聊天参考</span></label>' +
              '<div class="ao3-field"><label>原作/圈名</label><input id="cr-fandom" class="ao3-input" value="Roche 同人" placeholder="例：原创 / 校园AU"></div>' +
              '<div style="display:flex;gap:8px;">' +
              '  <div class="ao3-field" style="flex:1;"><label>分级</label><select id="cr-rating" class="ao3-select">' +
              '    <option value="G">G · 全年龄</option><option value="T" selected>T · 青少年</option><option value="M">M · 成熟向</option><option value="E">E · 成人向(18R)</option>' +
              "  </select></div>" +
              '  <div class="ao3-field" style="flex:1;"><label>分类</label><select id="cr-cat" class="ao3-select">' +
              '    <option value="BG">BG 言情</option><option value="BL">BL 耽美</option><option value="GL">GL 百合</option><option value="GEN">Gen 无CP</option>' +
              "  </select></div>" +
              "</div>" +
              '<div style="display:flex;gap:8px;">' +
              '  <div class="ao3-field" style="flex:1;"><label>文风</label><select id="cr-style" class="ao3-select">' + styleOpts + "</select></div>" +
              '  <div class="ao3-field" style="flex:1;"><label>目标字数</label><select id="cr-words" class="ao3-select">' +
              '    <option value="1500">约 1500 字</option><option value="2500">约 2500 字</option><option value="4000" selected>约 4000 字</option><option value="6000">约 6000 字</option><option value="8000">约 8000 字</option><option value="custom">自定义字数…</option>' +
              '  </select><input id="cr-words-custom" class="ao3-input" type="number" min="300" max="20000" step="100" placeholder="300~20000" style="margin-top:6px;" hidden></div>' +
              "</div>" +
              '<div class="ao3-field"><label>标签（空格或逗号分隔）</label><input id="cr-tags" class="ao3-input" placeholder="例：雨夜重逢 双向暗恋 HE"></div>' +
              '<div class="ao3-field"><label>脑洞 / 剧情梗概</label><textarea id="cr-premise" class="ao3-textarea" placeholder="写下你想看的设定、场景或冲突，留空则自由发挥…"></textarea></div>' +
              '<button id="cr-go" class="ao3-btn is-primary" type="button" style="width:100%;height:42px;">✨ 生成第 1 章并发布到档案</button>';

            const grid = main.querySelector("#cr-chars");
            if (!characters.length) {
              grid.innerHTML = '<span style="font-size:12.5px;color:#777;">暂无角色（可直接纯原创创作）</span>';
            } else {
              characters.forEach((c) => {
                const pill = document.createElement("button");
                pill.type = "button";
                pill.className = "ao3-char-pill" + (ui.selectedCharIds.includes(c.id) ? " is-on" : "");
                pill.textContent = c.handle || c.name;
                pill.onclick = () => {
                  if (ui.selectedCharIds.includes(c.id)) {
                    ui.selectedCharIds = ui.selectedCharIds.filter((id) => id !== c.id);
                  } else {
                    ui.selectedCharIds.push(c.id);
                  }
                  pill.classList.toggle("is-on", ui.selectedCharIds.includes(c.id));
                };
                grid.appendChild(pill);
              });
            }

            const wSel = main.querySelector("#cr-words");
            const wCus = main.querySelector("#cr-words-custom");
            wSel.onchange = () => {
              wCus.hidden = wSel.value !== "custom";
              if (!wCus.hidden && !wCus.value) wCus.value = "4000";
            };

            main.querySelector("#cr-go").onclick = async () => {
              const btn = main.querySelector("#cr-go");
              btn.disabled = true;
              const pickedChars = characters.filter((c) => ui.selectedCharIds.includes(c.id));
              const includeMe = main.querySelector("#cr-me").checked;
              const targetWords = resolveWordsInput(wSel, wCus, 4000);
              const style = getStyle(main.querySelector("#cr-style").value);
              const tags = main.querySelector("#cr-tags").value.split(/[,，\s]+/).map((s) => s.trim()).filter(Boolean);

              setBusy("正在读取角色设定并创作第 1 章（目标约 " + targetWords + " 字）…");
              try {
                const ctx = await collectRocheContext(roche, pickedChars, {
                  includeMe,
                  useWb: main.querySelector("#cr-wb").checked,
                  useMem: main.querySelector("#cr-mem").checked
                });
                const meName = (ctx.userPersona && (ctx.userPersona.name || ctx.userPersona.handle)) || "我";
                const relationships = pickedChars.length
                  ? (includeMe ? pickedChars.map((c) => (c.name || c.handle) + "/" + meName) : [pickedChars.map((c) => c.name || c.handle).join("/")])
                  : [];

                const messages = buildNewWorkMessages({
                  fandom: main.querySelector("#cr-fandom").value.trim() || "同人",
                  rating: main.querySelector("#cr-rating").value,
                  category: main.querySelector("#cr-cat").value,
                  relationships,
                  tags,
                  premise: main.querySelector("#cr-premise").value.trim(),
                  targetWords,
                  style,
                  contextText: ctx.contextText,
                  settings
                });

                const res = await roche.ai.chat({ messages, temperature: 0.85 });
                const parsed = parseNewWorkOutput(res && res.text, { title: "无题" });
                const cleanedBody = sanitizeProse(parsed.body, settings.antiClicheRegexEnabled !== false).text;
                const nowMs = Date.now();
                const ch1 = {
                  id: uid("ch"),
                  num: 1,
                  title: parsed.chTitle,
                  noteStart: parsed.noteStart,
                  content: cleanedBody,
                  noteEnd: parsed.noteEnd,
                  words: countWords(cleanedBody),
                  at: nowMs
                };
                ensureChapterSwipes(ch1);

                const work = {
                  id: uid("wk"),
                  title: parsed.title,
                  author: parsed.author,
                  rating: main.querySelector("#cr-rating").value,
                  category: main.querySelector("#cr-cat").value,
                  fandom: main.querySelector("#cr-fandom").value.trim() || "同人",
                  relationships,
                  characters: pickedChars.map((c) => c.name || c.handle),
                  charIds: pickedChars.map((c) => c.id),
                  tags,
                  summary: parsed.summary,
                  styleId: style.id,
                  styleName: style.name,
                  isComplete: false,
                  following: true,
                  kudos: 0,
                  kudosByMe: false,
                  createdAt: nowMs,
                  updatedAt: nowMs,
                  lastReadCh: 0,
                  chapters: [ch1],
                  comments: []
                };

                works.unshift(work);
                await persistWorks();
                roche.ui.toast("✨ 《" + work.title + "》已发布！");
                openReader(work.id, 0);
              } catch (e) {
                roche.ui.toast("生成失败：" + ((e && e.message) || "未知错误"));
              } finally {
                setBusy("");
                btn.disabled = false;
              }
            };
          }

          function renderStylesTab() {
            const main = q("#ao3-main");
            main.innerHTML =
              '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
              '  <span style="font-size:13px;color:#666;">共 ' + styles.length + ' 套文风</span>' +
              '  <button id="st-add" class="ao3-btn is-primary is-sm" type="button">+ 新建文风</button>' +
              "</div><div id='st-list'></div>";

            main.querySelector("#st-add").onclick = () => openStyleModal(null);
            const listEl = main.querySelector("#st-list");
            styles.forEach((s) => {
              const item = document.createElement("div");
              item.className = "ao3-work-item";
              item.style.cursor = "default";
              item.innerHTML =
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
                '  <strong class="st-name" style="color:#990000;font-size:14.5px;"></strong>' +
                '  <div style="display:flex;gap:6px;"><button class="ao3-btn is-sm st-edit" type="button">编辑</button><button class="ao3-btn is-sm is-danger st-del" type="button">删除</button></div>' +
                "</div>" +
                '<div class="st-prompt" style="margin-top:6px;font-size:12.5px;color:#555;line-height:1.55;"></div>';
              item.querySelector(".st-name").textContent = s.name;
              item.querySelector(".st-prompt").textContent = s.prompt;
              item.querySelector(".st-edit").onclick = () => openStyleModal(s);
              item.querySelector(".st-del").onclick = async () => {
                if (styles.length <= 1) { roche.ui.toast("至少保留 1 套文风"); return; }
                const ok = await roche.ui.confirm({ title: "删除文风？", message: "确定删除文风「" + s.name + "」吗？" });
                if (!ok) return;
                styles = styles.filter((x) => x.id !== s.id);
                await persistStyles();
                renderStylesTab();
              };
              listEl.appendChild(item);
            });
          }

          function openStyleModal(styleObj) {
            openModal(
              styleObj ? "编辑文风" : "新建自定义文风",
              '<div class="ao3-field"><label>文风名称</label><input id="sm-name" class="ao3-input" value="' + escHtml(styleObj ? styleObj.name : "") + '" placeholder="例：冷冽冬日电影感"></div>' +
              '<div class="ao3-field"><label>文风指令</label><textarea id="sm-prompt" class="ao3-textarea" style="min-height:110px;">' + escHtml(styleObj ? styleObj.prompt : "") + "</textarea></div>" +
              '<button id="sm-save" class="ao3-btn is-primary" type="button" style="width:100%;">保存文风</button>',
              (m) => {
                m.querySelector("#sm-save").onclick = async () => {
                  const name = m.querySelector("#sm-name").value.trim();
                  const prompt = m.querySelector("#sm-prompt").value.trim();
                  if (!name || !prompt) { roche.ui.toast("请填写名称和文风指令"); return; }
                  if (styleObj) {
                    styleObj.name = name;
                    styleObj.prompt = prompt;
                  } else {
                    styles.unshift({ id: uid("sty"), name, prompt });
                  }
                  await persistStyles();
                  closeModal();
                  renderStylesTab();
                  roche.ui.toast("文风已保存");
                };
              }
            );
          }

          function renderCurrentTab() {
            root.querySelectorAll("#ao3-nav .ao3-nav-btn").forEach((b) => {
              b.classList.toggle("is-active", b.dataset.tab === ui.tab);
            });
            if (ui.tab === "archive") {
              renderWorkList(works, "档案库还是空的，点底部「✍️ 创作」生成第一篇同人文吧！");
            } else if (ui.tab === "follow") {
              renderWorkList(works.filter((w) => w.following), "还没有追更的作品。");
            } else if (ui.tab === "create") {
              renderCreateTab();
            } else if (ui.tab === "styles") {
              renderStylesTab();
            }
          }

          /* ======================== 全屏阅读页 ======================== */
          function openReader(workId, chIdx) {
            const work = getWork(workId);
            if (!work) return;
            ui.readerWorkId = workId;
            ui.readerChIdx = Math.max(0, Math.min(Number(chIdx) || 0, Math.max(0, (work.chapters || []).length - 1)));
            work.lastReadCh = ui.readerChIdx;
            persistWorks();
            renderReader();
          }

          function renderReader() {
            const work = getWork(ui.readerWorkId);
            const reader = q("#ao3-reader");
            if (!work) {
              reader.hidden = true;
              return;
            }
            reader.hidden = false;
            const chapters = work.chapters || [];
            const ch = chapters[ui.readerChIdx] || chapters[0] || { title: "第一章", content: "" };
            ensureChapterSwipes(ch);
            applyActiveSwipe(ch);
            const swipeCount = ch.swipes.length;
            const swipeIdx = ch.activeSwipe;

            const chOpts = chapters.map((c, i) => {
              ensureChapterSwipes(c);
              applyActiveSwipe(c);
              return '<option value="' + i + '"' + (i === ui.readerChIdx ? " selected" : "") + ">第" + (i + 1) + "章：" + escHtml(c.title || "第" + (i + 1) + "章") + "</option>";
            }).join("");

            const bodyHtml = String(ch.content || "")
              .split(/\n+/)
              .map((p) => p.trim())
              .filter(Boolean)
              .map((p) => "<p>" + escHtml(p) + "</p>")
              .join("");

            const charOpts = characters.map((c) => '<option value="' + escHtml(c.id) + '">' + escHtml(c.handle || c.name) + "</option>").join("");

            reader.innerHTML =
              '<header class="ao3-top">' +
              '  <button class="ao3-top-btn" id="rd-back" type="button">← 列表</button>' +
              '  <div class="ao3-brand" id="rd-title"></div>' +
              '  <button class="ao3-top-btn" id="rd-share" type="button">⤴ 卡片</button>' +
              '  <button class="ao3-top-btn" id="rd-home" type="button">⌂ 桌面</button>' +
              "</header>" +
              '<div class="ao3-reader-body">' +
              '  <h1 id="rd-work-title" style="margin:0;font-size:20px;color:#990000;text-align:center;"></h1>' +
              '  <div id="rd-work-author" style="text-align:center;font-size:13px;color:#666;margin-top:4px;"></div>' +
              '  <div class="ao3-ch-bar">' +
              '    <select id="rd-ch-sel" class="ao3-select" style="flex:1;min-width:130px;height:32px;padding:0 8px;">' + chOpts + "</select>" +
              (!work.isComplete ? '    <button class="ao3-btn is-primary is-sm" id="rd-cont" type="button">🚀 催更下章</button>' : "") +
              '    <button class="ao3-btn is-sm" id="rd-clean" type="button">🧹 去八股</button>' +
              '    <button class="ao3-btn is-sm" id="rd-copy" type="button">📋 复制正文</button>' +
              '    <button class="ao3-btn is-sm" id="rd-txt" type="button">⬇ 全本TXT</button>' +
              '    <button class="ao3-btn is-sm" id="rd-edit" type="button">编辑</button>' +
              '    <button class="ao3-btn is-sm is-danger" id="rd-del-work" type="button">删除整篇</button>' +
              "  </div>" +
              (ch.noteStart ? '<div class="ao3-note"><b>作者的话（章前）：</b><span id="rd-ns"></span></div>' : "") +
              '  <h2 id="rd-ch-title" style="font-size:17px;margin:12px 0 10px;"></h2>' +
              '  <div class="ao3-prose">' + (bodyHtml || '<p style="color:#777;">（本章暂无正文）</p>') + "</div>" +
              (ch.noteEnd ? '<div class="ao3-note"><b>作者的话（章末）：</b><span id="rd-ne"></span></div>' : "") +
              '  <div class="ao3-swipe-bar">' +
              '    <div class="ao3-swipe-row">' +
              '      <div class="ao3-pager">' +
              '        <button class="ao3-pager-btn" id="rd-sw-prev" type="button"' + (swipeIdx <= 0 ? " disabled" : "") + ">‹</button>" +
              '        <span style="min-width:44px;text-align:center;font-size:13px;font-weight:700;">' + (swipeIdx + 1) + " / " + swipeCount + "</span>" +
              '        <button class="ao3-pager-btn" id="rd-sw-next" type="button"' + (swipeIdx >= swipeCount - 1 ? " disabled" : "") + ">›</button>" +
              "      </div>" +
              '      <div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              '        <button class="ao3-btn is-sm" id="rd-rr-quick" type="button">↻ 重 roll 本章</button>' +
              '        <button class="ao3-btn is-sm" id="rd-rr-custom" type="button">⚙ 带要求重 roll</button>' +
              (swipeCount > 1 ? '        <button class="ao3-btn is-sm is-danger" id="rd-sw-del" type="button">删此版</button>' : "") +
              "      </div>" +
              "    </div>" +
              '    <div style="margin-top:7px;font-size:12px;color:#777;">' +
              (swipeCount > 1 ? ("当前前台为第 " + (swipeIdx + 1) + "/" + swipeCount + " 版 · 续写下一章将直接顺着本版衔接") : "不满意本章可点「↻ 重 roll 本章」，旧版会自动保留并可左右翻页找回") +
              "    </div>" +
              "  </div>" +
              '  <div style="display:flex;gap:8px;flex-wrap:wrap;margin:14px 0;">' +
              (ui.readerChIdx > 0 ? '<button class="ao3-btn" id="rd-prev-ch" type="button">‹ 上一章</button>' : "") +
              (ui.readerChIdx < chapters.length - 1 ? '<button class="ao3-btn" id="rd-next-ch" type="button">下一章 ›</button>' : "") +
              (!work.isComplete ? '<button class="ao3-btn is-primary" id="rd-cont-2" type="button">🚀 催更 / 生成第 ' + (chapters.length + 1) + " 章</button>" : "") +
              '    <button class="ao3-btn" id="rd-kudos" type="button">♥ ' + (work.kudosByMe ? "已留 Kudos" : "留 Kudos") + " (" + (work.kudos || 0) + ")</button>" +
              '    <button class="ao3-btn" id="rd-follow" type="button">🔖 ' + (work.following ? "已追更" : "加入追更") + "</button>" +
              "  </div>" +
              '  <section style="margin-top:18px;padding-top:14px;border-top:1px solid #e2ddd5;">' +
              '    <h3 style="margin:0 0 8px;font-size:15px;">评论区 (' + (work.comments || []).length + ")</h3>" +
              '    <textarea id="rd-cmt-in" class="ao3-textarea" style="min-height:60px;" placeholder="写下读后感或催更留言…"></textarea>' +
              '    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">' +
              '      <button class="ao3-btn is-primary is-sm" id="rd-cmt-post" type="button">发表评论</button>' +
              '      <button class="ao3-btn is-sm" id="rd-cmt-ai" type="button">✨ 刷同人圈评论</button>' +
              (charOpts ? '<select id="rd-cmt-char" class="ao3-select" style="width:auto;height:30px;padding:0 8px;">' + charOpts + '</select><button class="ao3-btn is-sm" id="rd-cmt-char-go" type="button">👀 请角色评论</button>' : "") +
              "    </div>" +
              '    <div id="rd-cmt-list"></div>' +
              "  </section>" +
              "</div>";

            reader.querySelector("#rd-title").textContent = work.title;
            reader.querySelector("#rd-work-title").textContent = work.title;
            reader.querySelector("#rd-work-author").textContent = "by " + (work.author || "佚名") + " · 总字数 " + workTotalWords(work);
            reader.querySelector("#rd-ch-title").textContent = ch.title || ("第" + (ui.readerChIdx + 1) + "章");
            if (ch.noteStart) reader.querySelector("#rd-ns").textContent = ch.noteStart;
            if (ch.noteEnd) reader.querySelector("#rd-ne").textContent = ch.noteEnd;

            const cmtList = reader.querySelector("#rd-cmt-list");
            (work.comments || []).slice().reverse().forEach((c) => {
              const div = document.createElement("div");
              div.className = "ao3-cmt";
              div.innerHTML =
                '<div style="display:flex;justify-content:space-between;font-size:12px;color:#666;"><strong class="c-a" style="color:#990000;"></strong><span class="c-t"></span></div>' +
                '<div class="c-b" style="margin-top:5px;font-size:13.5px;line-height:1.55;white-space:pre-wrap;"></div>';
              div.querySelector(".c-a").textContent = c.author + (c.role === "character" ? " [角色本人]" : "");
              div.querySelector(".c-t").textContent = fmtDateTime(c.at);
              div.querySelector(".c-b").textContent = c.text;
              cmtList.appendChild(div);
            });

            /* ---- 阅读页事件 ---- */
            reader.querySelector("#rd-back").onclick = () => {
              ui.readerWorkId = "";
              reader.hidden = true;
              renderCurrentTab();
            };
            reader.querySelector("#rd-home").onclick = () => roche.ui.closeApp();
            reader.querySelector("#rd-share").onclick = () => openShareCardModal(work, ui.readerChIdx);
            reader.querySelector("#rd-ch-sel").onchange = (e) => {
              ui.readerChIdx = Number(e.target.value) || 0;
              work.lastReadCh = ui.readerChIdx;
              persistWorks();
              renderReader();
            };
            if (reader.querySelector("#rd-prev-ch")) {
              reader.querySelector("#rd-prev-ch").onclick = () => { ui.readerChIdx -= 1; renderReader(); };
            }
            if (reader.querySelector("#rd-next-ch")) {
              reader.querySelector("#rd-next-ch").onclick = () => { ui.readerChIdx += 1; renderReader(); };
            }
            if (reader.querySelector("#rd-cont")) reader.querySelector("#rd-cont").onclick = () => openContinueModal(work);
            if (reader.querySelector("#rd-cont-2")) reader.querySelector("#rd-cont-2").onclick = () => openContinueModal(work);

            reader.querySelector("#rd-clean").onclick = async () => {
              const res = sanitizeProse(ch.content || "", true);
              if (!res.hits) { roche.ui.toast("本章很干净，未检测到八股词 ✨"); return; }
              ch.content = res.text;
              syncCurrentSwipeFromChapter(ch);
              await persistWorks();
              renderReader();
              roche.ui.toast("已净化 " + res.hits + " 处八股词 🧹");
            };

            reader.querySelector("#rd-copy").onclick = async () => {
              const txt = formatChapterCopyText(work, ui.readerChIdx);
              if (!txt) { roche.ui.toast("本章暂无正文"); return; }
              const ok = await copyToClipboard(txt);
              roche.ui.toast(ok ? ("已复制本章正文（约 " + countWords(txt) + " 字）📋") : "复制失败，请点编辑手动复制");
            };

            reader.querySelector("#rd-txt").onclick = () => {
              const txt = formatWorkFullTxt(work);
              const blob = new Blob(["\uFEFF" + txt], { type: "text/plain;charset=utf-8" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = sanitizeFilename(work.title) + ".txt";
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
              setTimeout(() => URL.revokeObjectURL(url), 1500);
              roche.ui.toast("已导出《" + work.title + "》全本 TXT ⬇");
            };

            reader.querySelector("#rd-edit").onclick = () => {
              openModal(
                "编辑第 " + (ui.readerChIdx + 1) + " 章",
                '<div class="ao3-field"><label>章节标题</label><input id="ed-t" class="ao3-input" value="' + escHtml(ch.title) + '"></div>' +
                '<div class="ao3-field"><label>正文</label><textarea id="ed-b" class="ao3-textarea" style="min-height:180px;">' + escHtml(ch.content) + "</textarea></div>" +
                '<button id="ed-save" class="ao3-btn is-primary" type="button" style="width:100%;">保存修改</button>',
                (m) => {
                  m.querySelector("#ed-save").onclick = async () => {
                    ch.title = m.querySelector("#ed-t").value.trim() || ch.title;
                    ch.content = m.querySelector("#ed-b").value;
                    syncCurrentSwipeFromChapter(ch);
                    work.updatedAt = Date.now();
                    await persistWorks();
                    closeModal();
                    renderReader();
                    roche.ui.toast("修改已保存");
                  };
                }
              );
            };

            reader.querySelector("#rd-del-work").onclick = async () => {
              const chCount = (work.chapters || []).length;
              const ok1 = await roche.ui.confirm({
                title: "⚠️ 确定要删除整篇作品吗？",
                message: "注意：这将删除《" + work.title + "》的【全部 " + chCount + " 章】及所有评论，【不是只删当前单章】！"
              });
              if (!ok1) return;
              const ok2 = await roche.ui.confirm({
                title: "再次确认：彻底删除整篇？",
                message: "最后确认一次：将永久清空《" + work.title + "》全部 " + chCount + " 章（约 " + workTotalWords(work) + " 字）及所有重 roll 版本，无法恢复！"
              });
              if (!ok2) return;
              works = works.filter((w) => w.id !== work.id);
              await persistWorks();
              ui.readerWorkId = "";
              reader.hidden = true;
              renderCurrentTab();
              roche.ui.toast("已彻底删除整篇作品");
            };

            reader.querySelector("#rd-sw-prev").onclick = async () => {
              switchChapterSwipe(ch, -1);
              await persistWorks();
              renderReader();
            };
            reader.querySelector("#rd-sw-next").onclick = async () => {
              switchChapterSwipe(ch, 1);
              await persistWorks();
              renderReader();
            };
            if (reader.querySelector("#rd-sw-del")) {
              reader.querySelector("#rd-sw-del").onclick = async () => {
                const ok = await roche.ui.confirm({
                  title: "删除当前这个版本？",
                  message: "只删除第 " + (ch.activeSwipe + 1) + " 版，其他重 roll 版本不受影响。"
                });
                if (!ok) return;
                deleteCurrentSwipe(ch);
                await persistWorks();
                renderReader();
                roche.ui.toast("已删除该版本");
              };
            }
            reader.querySelector("#rd-rr-quick").onclick = () => runReroll(work, ui.readerChIdx, null);
            reader.querySelector("#rd-rr-custom").onclick = () => openRerollModal(work, ui.readerChIdx);

            reader.querySelector("#rd-kudos").onclick = async () => {
              if (work.kudosByMe) { roche.ui.toast("已经留过 Kudos 啦 ♥"); return; }
              work.kudosByMe = true;
              work.kudos = (work.kudos || 0) + 1;
              await persistWorks();
              renderReader();
            };
            reader.querySelector("#rd-follow").onclick = async () => {
              work.following = !work.following;
              await persistWorks();
              renderReader();
              roche.ui.toast(work.following ? "已加入追更" : "已取消追更");
            };

            reader.querySelector("#rd-cmt-post").onclick = async () => {
              const t = reader.querySelector("#rd-cmt-in").value.trim();
              if (!t) return;
              work.comments = work.comments || [];
              work.comments.push({ id: uid("c"), author: "我", role: "user", text: t, at: Date.now() });
              await persistWorks();
              renderReader();
            };

            reader.querySelector("#rd-cmt-ai").onclick = async () => {
              setBusy("正在刷同人圈读者评论…");
              try {
                const res = await roche.ai.chat({
                  messages: [
                    { role: "system", content: '请模拟 3 位 AO3 同人读者给作品写短评，严格返回 JSON 数组：[{"author":"网名","text":"评论内容"}]' },
                    { role: "user", content: "作品：《" + work.title + "》\n本章片段：" + String(ch.content || "").slice(0, 600) }
                  ],
                  temperature: 0.9
                });
                const raw = String((res && res.text) || "").replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
                const m = raw.match(/\[[\s\S]*\]/);
                const list = JSON.parse(m ? m[0] : raw);
                work.comments = work.comments || [];
                (Array.isArray(list) ? list : []).slice(0, 5).forEach((c) => {
                  if (c && c.text) work.comments.push({ id: uid("c"), author: String(c.author || "同人读者"), role: "reader", text: String(c.text), at: Date.now() });
                });
                await persistWorks();
                renderReader();
              } catch (e) {
                roche.ui.toast("刷新评论失败：" + ((e && e.message) || "未知错误"));
              } finally {
                setBusy("");
              }
            };

            if (reader.querySelector("#rd-cmt-char-go")) {
              reader.querySelector("#rd-cmt-char-go").onclick = async () => {
                const cid = reader.querySelector("#rd-cmt-char").value;
                const charObj = characters.find((c) => c.id === cid);
                if (!charObj) return;
                setBusy("正在请「" + (charObj.handle || charObj.name) + "」围观评论…");
                try {
                  const res = await roche.ai.chat({
                    messages: [
                      { role: "system", content: "你现在扮演角色「" + (charObj.name || charObj.handle) + "」。人设：" + (charObj.persona || charObj.bio || "") + "\n你在同人网站刷到了这篇关于自己的同人文，请用完全贴合人设的口吻留一条评论（2-4句）。" },
                      { role: "user", content: "作品《" + work.title + "》片段：\n" + String(ch.content || "").slice(0, 700) }
                    ],
                    temperature: 0.85
                  });
                  if (res && res.text) {
                    work.comments = work.comments || [];
                    work.comments.push({ id: uid("c"), author: charObj.handle || charObj.name, role: "character", text: res.text.trim(), at: Date.now() });
                    await persistWorks();
                    renderReader();
                  }
                } catch (e) {
                  roche.ui.toast("角色评论失败：" + ((e && e.message) || "未知错误"));
                } finally {
                  setBusy("");
                }
              };
            }
          }

          /* ---- 催更续写 / 重 roll / 分享卡片 / 设置 ---- */
          function openContinueModal(work) {
            const styleOpts = styles.map((s) => '<option value="' + escHtml(s.id) + '"' + (s.id === work.styleId ? " selected" : "") + ">" + escHtml(s.name) + "</option>").join("");
            openModal(
              "🚀 催更 / 生成第 " + ((work.chapters || []).length + 1) + " 章",
              '<div class="ao3-field"><label>本章方向 / 点梗（可选）</label><textarea id="ct-dir" class="ao3-textarea" placeholder="顺着当前前台版本自然续写，或写下你想要的剧情走向…"></textarea></div>' +
              '<div style="display:flex;gap:8px;">' +
              '  <div class="ao3-field" style="flex:1;"><label>文风</label><select id="ct-style" class="ao3-select">' + styleOpts + "</select></div>" +
              '  <div class="ao3-field" style="flex:1;"><label>目标字数</label><select id="ct-words" class="ao3-select">' +
              '    <option value="1500">约 1500 字</option><option value="2500">约 2500 字</option><option value="4000" selected>约 4000 字</option><option value="6000">约 6000 字</option><option value="8000">约 8000 字</option><option value="custom">自定义字数…</option>' +
              '  </select><input id="ct-words-custom" class="ao3-input" type="number" min="300" max="20000" step="100" placeholder="300~20000" style="margin-top:6px;" hidden></div>' +
              "</div>" +
              '<label class="ao3-check"><input id="ct-end" type="checkbox"><span>本章作为完结章</span></label>' +
              '<button id="ct-go" class="ao3-btn is-primary" type="button" style="width:100%;">🚀 开始生成下一章</button>',
              (m) => {
                const wSel = m.querySelector("#ct-words");
                const wCus = m.querySelector("#ct-words-custom");
                wSel.onchange = () => {
                  wCus.hidden = wSel.value !== "custom";
                  if (!wCus.hidden && !wCus.value) wCus.value = "4000";
                };
                m.querySelector("#ct-go").onclick = async () => {
                  const targetWords = resolveWordsInput(wSel, wCus, 4000);
                  const style = getStyle(m.querySelector("#ct-style").value);
                  const direction = m.querySelector("#ct-dir").value.trim();
                  const markComplete = m.querySelector("#ct-end").checked;
                  closeModal();
                  setBusy("正在衔接前台版本续写第 " + ((work.chapters || []).length + 1) + " 章…");
                  try {
                    const pickedChars = characters.filter((c) => (work.charIds || []).includes(c.id));
                    const ctx = await collectRocheContext(roche, pickedChars, { includeMe: true, useWb: false, useMem: false });
                    const messages = buildContinueMessages({ work, style, direction, markComplete, targetWords, contextText: ctx.contextText, settings });
                    const res = await roche.ai.chat({ messages, temperature: 0.85 });
                    const nextNum = (work.chapters || []).length + 1;
                    const parsed = parseChapterOutput(res && res.text, nextNum);
                    const cleanedBody = sanitizeProse(parsed.body, settings.antiClicheRegexEnabled !== false).text;
                    const nowMs = Date.now();
                    const newCh = { id: uid("ch"), num: nextNum, title: parsed.title, noteStart: parsed.noteStart, content: cleanedBody, noteEnd: parsed.noteEnd, words: countWords(cleanedBody), at: nowMs };
                    ensureChapterSwipes(newCh);
                    work.chapters.push(newCh);
                    work.updatedAt = nowMs;
                    if (markComplete) work.isComplete = true;
                    await persistWorks();
                    ui.readerChIdx = work.chapters.length - 1;
                    renderReader();
                    roche.ui.toast("第 " + nextNum + " 章已更新！");
                  } catch (e) {
                    roche.ui.toast("续写失败：" + ((e && e.message) || "未知错误"));
                  } finally {
                    setBusy("");
                  }
                };
              }
            );
          }

          function openRerollModal(work, chIdx) {
            const styleOpts = styles.map((s) => '<option value="' + escHtml(s.id) + '"' + (s.id === work.styleId ? " selected" : "") + ">" + escHtml(s.name) + "</option>").join("");
            openModal(
              "⚙ 带要求重 roll 第 " + (chIdx + 1) + " 章",
              '<div class="ao3-field"><label>调整方向（可选，旧版会自动保留）</label><textarea id="rr-dir" class="ao3-textarea" placeholder="例：节奏慢一点，多写两人的心理拉扯与对话…"></textarea></div>' +
              '<div style="display:flex;gap:8px;">' +
              '  <div class="ao3-field" style="flex:1;"><label>文风</label><select id="rr-style" class="ao3-select">' + styleOpts + "</select></div>" +
              '  <div class="ao3-field" style="flex:1;"><label>目标字数</label><select id="rr-words" class="ao3-select">' +
              '    <option value="1500">约 1500 字</option><option value="2500">约 2500 字</option><option value="4000" selected>约 4000 字</option><option value="6000">约 6000 字</option><option value="8000">约 8000 字</option><option value="custom">自定义字数…</option>' +
              '  </select><input id="rr-words-custom" class="ao3-input" type="number" min="300" max="20000" step="100" placeholder="300~20000" style="margin-top:6px;" hidden></div>' +
              "</div>" +
              '<button id="rr-go" class="ao3-btn is-primary" type="button" style="width:100%;">↻ 开始重 roll（保留旧版）</button>',
              (m) => {
                const wSel = m.querySelector("#rr-words");
                const wCus = m.querySelector("#rr-words-custom");
                wSel.onchange = () => {
                  wCus.hidden = wSel.value !== "custom";
                  if (!wCus.hidden && !wCus.value) wCus.value = "4000";
                };
                m.querySelector("#rr-go").onclick = () => {
                  const opts = {
                    direction: m.querySelector("#rr-dir").value.trim(),
                    style: getStyle(m.querySelector("#rr-style").value),
                    targetWords: resolveWordsInput(wSel, wCus, 4000)
                  };
                  closeModal();
                  runReroll(work, chIdx, opts);
                };
              }
            );
          }

          async function runReroll(work, chIdx, customOpts) {
            const ch = work.chapters && work.chapters[chIdx];
            if (!ch) return;
            ensureChapterSwipes(ch);
            const curW = Number(ch.words) || 4000;
            const targetWords = (customOpts && customOpts.targetWords) || Math.max(1500, Math.min(8000, Math.round(curW / 500) * 500 || 4000));
            const style = (customOpts && customOpts.style) || getStyle(work.styleId);
            const direction = (customOpts && customOpts.direction) || "";

            setBusy("正在重 roll 第 " + (chIdx + 1) + " 章（旧版已安全保留）…");
            try {
              const pickedChars = characters.filter((c) => (work.charIds || []).includes(c.id));
              const ctx = await collectRocheContext(roche, pickedChars, { includeMe: true, useWb: false, useMem: false });
              const messages = buildRerollMessages({ work, chIdx, style, direction, targetWords, contextText: ctx.contextText, settings });
              const res = await roche.ai.chat({ messages, temperature: 0.9 });
              const parsed = parseChapterOutput(res && res.text, chIdx + 1);
              const cleanedBody = sanitizeProse(parsed.body, settings.antiClicheRegexEnabled !== false).text;
              const info = appendChapterSwipe(ch, {
                title: parsed.title,
                noteStart: parsed.noteStart,
                content: cleanedBody,
                noteEnd: parsed.noteEnd,
                at: Date.now()
              });
              work.updatedAt = Date.now();
              await persistWorks();
              renderReader();
              roche.ui.toast("已生成第 " + (info.activeIndex + 1) + " / " + info.total + " 版，可随时左右翻页找回旧版");
            } catch (e) {
              roche.ui.toast("重 roll 失败：" + ((e && e.message) || "未知错误"));
            } finally {
              setBusy("");
            }
          }

          function openShareCardModal(work, chIdx) {
            if (!characters.length) { roche.ui.toast("没有可分享的角色会话"); return; }
            const ch = (work.chapters || [])[chIdx] || {};
            ensureChapterSwipes(ch);
            applyActiveSwipe(ch);
            const charOpts = characters.map((c) => '<option value="' + escHtml(c.id) + '">' + escHtml(c.handle || c.name) + "</option>").join("");
            openModal(
              "⤴ 分享 AO3 作品卡片到聊天",
              '<div class="ao3-field"><label>发给哪位角色</label><select id="sh-char" class="ao3-select">' + charOpts + "</select></div>" +
              '<button id="sh-go" class="ao3-btn is-primary" type="button" style="width:100%;">发送卡片到私聊</button>',
              (m) => {
                m.querySelector("#sh-go").onclick = async () => {
                  const charObj = characters.find((c) => c.id === m.querySelector("#sh-char").value);
                  if (!charObj || !charObj.conversationId || !roche.chat || typeof roche.chat.createCard !== "function") {
                    roche.ui.toast("未找到该角色的会话 ID");
                    return;
                  }
                  const snippet = String(ch.content || "").replace(/\s+/g, " ").slice(0, 120);
                  const modelText =
                    "[AO3同人作品] 《" + work.title + "》by " + work.author +
                    "｜第" + (chIdx + 1) + "章《" + (ch.title || "") + "》｜内容节选：" +
                    String(ch.content || "").replace(/\s+/g, " ").slice(0, 420);
                  try {
                    await roche.chat.createCard({
                      conversationId: charObj.conversationId,
                      messageType: CARD_TYPE_ID,
                      isMe: true,
                      cardData: {
                        workId: work.id,
                        chIdx,
                        title: work.title,
                        author: work.author,
                        rating: work.rating,
                        words: workTotalWords(work),
                        snippet: snippet + (String(ch.content || "").length > 120 ? "…" : "")
                      },
                      modelText
                    });
                    closeModal();
                    roche.ui.toast("⤴ 已将 AO3 卡片发送到与 " + (charObj.handle || charObj.name) + " 的聊天");
                  } catch (e) {
                    roche.ui.toast("发送失败：" + ((e && e.message) || "未知错误"));
                  }
                };
              }
            );
          }

          function openSettingsModal() {
            openModal(
              "⚙ AO3 同人馆设置",
              '<label class="ao3-check"><input id="set-acp" type="checkbox"' + (settings.antiClichePromptEnabled !== false ? " checked" : "") + "><span>启用去八股写作禁令（事前约束）</span></label>" +
              '<label class="ao3-check"><input id="set-acr" type="checkbox"' + (settings.antiClicheRegexEnabled !== false ? " checked" : "") + "><span>启用正则自动净化（事后清洗）</span></label>" +
              '<div class="ao3-field"><label>自定义前置系统提示词（可选）</label><textarea id="set-pre" class="ao3-textarea">' + escHtml(settings.customSystemPrefix || "") + "</textarea></div>" +
              '<div class="ao3-field"><label>自定义后置系统提示词（可选）</label><textarea id="set-suf" class="ao3-textarea">' + escHtml(settings.customSystemSuffix || "") + "</textarea></div>" +
              '<button id="set-save" class="ao3-btn is-primary" type="button" style="width:100%;">保存设置</button>',
              (m) => {
                m.querySelector("#set-save").onclick = async () => {
                  settings.antiClichePromptEnabled = m.querySelector("#set-acp").checked;
                  settings.antiClicheRegexEnabled = m.querySelector("#set-acr").checked;
                  settings.customSystemPrefix = m.querySelector("#set-pre").value;
                  settings.customSystemSuffix = m.querySelector("#set-suf").value;
                  await persistSettings();
                  closeModal();
                  roche.ui.toast("设置已保存");
                };
              }
            );
          }

          /* ---- 顶栏与底栏绑定 ---- */
          q("#ao3-close").onclick = () => roche.ui.closeApp();
          q("#ao3-set").onclick = openSettingsModal;
          root.querySelectorAll("#ao3-nav .ao3-nav-btn").forEach((b) => {
            b.onclick = () => {
              ui.tab = b.dataset.tab;
              renderCurrentTab();
            };
          });

          renderCurrentTab();

          /* ---- 如果是从聊天 AO3 卡片点进来的，直接打开对应作品与章节 ---- */
          try {
            let pending = null;
            try { pending = await roche.storage.get(STORAGE_KEYS.PENDING_OPEN); } catch (_) {}
            if (!pending) pending = readShared(STORAGE_KEYS.PENDING_OPEN);
            if (pending && pending.workId) {
              writeShared(STORAGE_KEYS.PENDING_OPEN, null);
              try { await roche.storage.delete(STORAGE_KEYS.PENDING_OPEN); } catch (_) {}
              if (getWork(pending.workId)) {
                openReader(pending.workId, pending.chIdx || 0);
              }
            }
          } catch (_) {}
        },

        async unmount(container) {
          const styleEl = document.getElementById(STYLE_ID);
          if (styleEl) styleEl.remove();
          container.replaceChildren();
        }
      }
    ]
  });
})();