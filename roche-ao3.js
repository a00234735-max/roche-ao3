/**
 * Roche 全信任插件：AO3 同人馆（完整 1:1 移植版）
 * 作者：温语初
 * 版本：1.0.1
 * 说明：100% 完整保留原版 AO3 同人馆（v1.0.10）全部界面、文风工坊、去八股、阅读器排版主题、
 *       酒馆式单章重Roll与切版本、二次确认删整篇、单篇正文复制、全本 UTF-8 BOM TXT 下载、
 *       评论互动与世界观/角色上下文，并原生接入 Roche 公开 Host API 与聊天同人卡片跳转。
 */
(function () {
  "use strict";

  const PLUGIN_ID = "roche-ao3";
  const APP_ID = "roche-ao3-home";
  const CARD_TYPE_ID = "ao3-work-card";
  const STYLE_ID = "roche-plugin-roche-ao3-style";
  const SHARED_PREFIX = "roche_plugin_roche_ao3_shared_v1_";
  const PENDING_OPEN_KEY = "ao3:pending_open_work";

  const TEMPLATE_HTML = "<div class=\"ao3-app\" id=\"app\">\n  <!-- Main Topbar -->\n  <header class=\"ao3-topbar\" id=\"mainTopbar\">\n    <button class=\"home-pill-btn\" id=\"btnClose\" type=\"button\" aria-label=\"退回桌面\" title=\"一键退回桌面\">⌂ 桌面</button>\n    <div class=\"brand-wrap\">\n      <div class=\"brand-title\">AO3 同人馆</div>\n      <div class=\"brand-sub\" id=\"worldLabel\">正在连接世界设定…</div>\n    </div>\n    <button class=\"icon-btn\" id=\"btnSettings\" type=\"button\" aria-label=\"设置\">⚙</button>\n  </header>\n\n  <!-- Tab Views -->\n  <main class=\"ao3-main\" id=\"mainContainer\">\n    <!-- TAB 1: PLAZA / ARCHIVE -->\n    <section class=\"tab-view\" id=\"view-plaza\">\n      <div class=\"search-bar\">\n        <input class=\"ao3-input\" id=\"searchInput\" type=\"search\" placeholder=\"搜索标题、角色、CP、标签、作者…\">\n        <select class=\"ao3-select sort-select\" id=\"sortSelect\" aria-label=\"排序方式\">\n          <option value=\"updated\">最新更新</option>\n          <option value=\"kudos\">最多 Kudos</option>\n          <option value=\"words\">字数最多</option>\n          <option value=\"comments\">评论最多</option>\n        </select>\n      </div>\n\n      <div class=\"filter-row\" id=\"ratingFilters\">\n        <button class=\"chip is-active\" data-rating=\"ALL\" type=\"button\">全部分级</button>\n        <button class=\"chip chip--g\" data-rating=\"G\" type=\"button\">G 全年龄</button>\n        <button class=\"chip chip--t\" data-rating=\"T\" type=\"button\">T 13+</button>\n        <button class=\"chip chip--m\" data-rating=\"M\" type=\"button\">M 16+</button>\n        <button class=\"chip chip--e\" data-rating=\"E\" type=\"button\">E 18R</button>\n      </div>\n\n      <div class=\"filter-row filter-row--sub\">\n        <div class=\"seg-group\" id=\"scopeFilters\">\n          <button class=\"seg-btn is-active\" data-scope=\"all\" type=\"button\">全部</button>\n          <button class=\"seg-btn\" data-scope=\"wip\" type=\"button\">连载中</button>\n          <button class=\"seg-btn\" data-scope=\"complete\" type=\"button\">已完结</button>\n        </div>\n        <button class=\"btn-outline btn-sm\" id=\"btnGenPlaza\" type=\"button\">✨ 刷广场新文</button>\n      </div>\n\n      <div class=\"active-tag-bar\" id=\"activeTagBar\" hidden>\n        <span>当前标签筛选：<strong id=\"activeTagName\"></strong></span>\n        <button class=\"text-btn\" id=\"btnClearTag\" type=\"button\">清除</button>\n      </div>\n\n      <div class=\"work-list\" id=\"plazaList\"></div>\n    </section>\n\n    <!-- TAB 2: FOLLOWING / SUBSCRIPTIONS -->\n    <section class=\"tab-view\" id=\"view-follow\" hidden>\n      <div class=\"section-head\">\n        <div>\n          <h2>我的追更书架</h2>\n          <p class=\"muted\" id=\"followCount\">共 0 篇追更作品</p>\n        </div>\n        <button class=\"btn-outline btn-sm\" id=\"btnGoCreateFromFollow\" type=\"button\">✍️ 写新文</button>\n      </div>\n      <div class=\"work-list\" id=\"followList\"></div>\n    </section>\n\n    <!-- TAB 3: CREATE FANFIC -->\n    <section class=\"tab-view\" id=\"view-create\" hidden>\n      <div class=\"create-card\">\n        <div class=\"create-card__head\" style=\"display:flex;align-items:flex-start;justify-content:space-between;gap:8px\">\n          <div>\n            <h2>创作 / 生成同人文</h2>\n            <p class=\"muted\">读取当前世界角色设定与你的文风偏好</p>\n          </div>\n          <button class=\"btn-outline btn-sm\" id=\"btnOpenSettingsFromCreate\" type=\"button\">⚙ 提示词</button>\n        </div>\n\n        <div class=\"form-group\">\n          <label class=\"form-label\">选择登场角色（点击多选）</label>\n          <div class=\"char-picker\" id=\"createCharPicker\"></div>\n          <div class=\"inline-checks\">\n            <label class=\"check-pill\">\n              <input type=\"checkbox\" id=\"chkIncludeMe\" checked>\n              <span>包含我（<em id=\"myNameInline\">当前身份</em>）</span>\n            </label>\n            <label class=\"check-pill\">\n              <input type=\"radio\" name=\"relGlue\" value=\"/\" checked>\n              <span>CP 恋爱向 (/)</span>\n            </label>\n            <label class=\"check-pill\">\n              <input type=\"radio\" name=\"relGlue\" value=\"&\">\n              <span>亲情/友情向 (&amp;)</span>\n            </label>\n          </div>\n        </div>\n\n        <div class=\"form-grid-2\">\n          <div class=\"form-group\">\n            <label class=\"form-label\" for=\"createRating\">作品分级</label>\n            <select class=\"ao3-select\" id=\"createRating\">\n              <option value=\"G\">G · 全年龄清水</option>\n              <option value=\"T\" selected>T · 13+ 青少年</option>\n              <option value=\"M\">M · 16+ 成人向</option>\n              <option value=\"E\">E · 18R 限制级</option>\n            </select>\n          </div>\n          <div class=\"form-group\">\n            <label class=\"form-label\" for=\"createCategory\">分类 / 性向</label>\n            <select class=\"ao3-select\" id=\"createCategory\">\n              <option value=\"BG\">BG 言情</option>\n              <option value=\"BL\">BL 纯爱</option>\n              <option value=\"GL\">GL 百合</option>\n              <option value=\"Gen\">Gen 无CP</option>\n              <option value=\"Multi\">Multi 多人</option>\n              <option value=\"Other\">Other 其他</option>\n            </select>\n          </div>\n        </div>\n\n        <div class=\"form-group\">\n          <label class=\"form-label\">档案预警 (Archive Warnings)</label>\n          <div class=\"chip-pool\" id=\"createWarnings\"></div>\n        </div>\n\n        <div class=\"form-group\">\n          <label class=\"form-label\" for=\"createStyle\">文风预设</label>\n          <select class=\"ao3-select\" id=\"createStyle\"></select>\n          <input class=\"ao3-input mt-8\" id=\"createStyleNote\" type=\"text\" placeholder=\"可选：临时补充文风微调（如：多用短句、更克制、加一点冷幽默）\">\n        </div>\n\n        <div class=\"form-grid-2\">\n          <div class=\"form-group\">\n            <label class=\"form-label\" for=\"createPov\">叙事视角</label>\n            <select class=\"ao3-select\" id=\"createPov\">\n              <option value=\"third\">第三人称</option>\n              <option value=\"second\">第二人称（你）</option>\n              <option value=\"first\">第一人称（我）</option>\n            </select>\n          </div>\n          <div class=\"form-group\">\n            <label class=\"form-label\" for=\"createWords\">目标字数</label>\n            <select class=\"ao3-select\" id=\"createWords\">\n              <option value=\"1500\">短篇 (~1500字)</option>\n              <option value=\"2500\">中篇 (~2500字)</option>\n              <option value=\"4000\" selected>长篇单章 (~4000字)</option>\n              <option value=\"6000\">超长单章 (~6000字)</option>\n              <option value=\"8000\">大章 (~8000字)</option>\n              <option value=\"custom\">自定义字数…</option>\n            </select>\n            <input type=\"number\" class=\"ao3-input mt-8\" id=\"createWordsCustom\" min=\"300\" max=\"20000\" step=\"100\" value=\"5000\" placeholder=\"输入目标字数（300~20000）\" hidden>\n          </div>\n        </div>\n\n        <div class=\"form-group\">\n          <label class=\"form-label\">篇幅与设定注入</label>\n          <div class=\"inline-checks\">\n            <label class=\"check-pill\"><input type=\"checkbox\" id=\"chkOneShot\"><span>一发完结 (1/1)</span></label>\n            <label class=\"check-pill\"><input type=\"checkbox\" id=\"chkUseProfile\" checked><span>角色人设</span></label>\n            <label class=\"check-pill\"><input type=\"checkbox\" id=\"chkUseRel\" checked><span>人物关系</span></label>\n            <label class=\"check-pill\"><input type=\"checkbox\" id=\"chkUseWb\" checked><span>世界书</span></label>\n            <label class=\"check-pill\"><input type=\"checkbox\" id=\"chkUseMem\"><span>角色记忆</span></label>\n          </div>\n        </div>\n\n        <div class=\"form-group\">\n          <label class=\"form-label\">常用同人标签（点击添加）</label>\n          <div class=\"chip-pool chip-pool--tags\" id=\"createTagPresets\"></div>\n          <input class=\"ao3-input mt-8\" id=\"createCustomTags\" type=\"text\" placeholder=\"自定义标签，用逗号或空格分隔（如：雨夜, 破镜重圆, HE）\">\n        </div>\n\n        <div class=\"form-group\">\n          <label class=\"form-label\" for=\"createTitleHint\">参考标题（可选）</label>\n          <input class=\"ao3-input\" id=\"createTitleHint\" type=\"text\" placeholder=\"留空则由 AI 自动拟定 AO3 风格标题\">\n        </div>\n\n        <div class=\"form-group\">\n          <label class=\"form-label\" for=\"createPremise\">脑洞 / 梗概 / 剧情指令</label>\n          <textarea class=\"ao3-textarea\" id=\"createPremise\" rows=\"4\" placeholder=\"写下你想看的设定、开场场景、情绪张力或特定桥段…（留空将根据所选角色与标签自由发挥）\"></textarea>\n        </div>\n\n        <div class=\"btn-row\">\n          <button class=\"btn-primary\" id=\"btnStartCreate\" type=\"button\">✨ 生成同人文</button>\n        </div>\n\n        <div class=\"stream-box\" id=\"createStreamBox\" hidden>\n          <div class=\"stream-box__head\">\n            <span>正在执笔创作中（关闭 App 也会在后台继续完成）…</span>\n            <button class=\"text-btn\" id=\"btnStopCreate\" type=\"button\">断开预览</button>\n          </div>\n          <pre class=\"stream-box__text\" id=\"createStreamText\"></pre>\n        </div>\n      </div>\n    </section>\n\n    <!-- TAB 4: WRITING STYLES WORKSHOP -->\n    <section class=\"tab-view\" id=\"view-styles\" hidden>\n      <div class=\"section-head\">\n        <div>\n          <h2>文风工坊</h2>\n          <p class=\"muted\" id=\"styleCountLabel\">共 16 套文风预设，支持粘贴范文 AI 提炼</p>\n        </div>\n        <div class=\"btn-row\">\n          <button class=\"btn-outline btn-sm\" id=\"btnRestoreStyles\" type=\"button\">恢复内置</button>\n          <button class=\"btn-primary btn-sm\" id=\"btnNewStyle\" type=\"button\">+ 新建</button>\n        </div>\n      </div>\n      <div class=\"style-list\" id=\"styleList\"></div>\n    </section>\n  </main>\n\n  <!-- Bottom Tab Bar -->\n  <nav class=\"ao3-tabbar\" id=\"mainTabbar\" aria-label=\"主导航\">\n    <button class=\"tab-btn is-active\" data-tab=\"plaza\" type=\"button\">\n      <span class=\"tab-ico\">📚</span>\n      <span>广场</span>\n    </button>\n    <button class=\"tab-btn\" data-tab=\"follow\" type=\"button\">\n      <span class=\"tab-ico\">🔖</span>\n      <span>追更</span>\n      <span class=\"tab-badge\" id=\"followUnreadBadge\" hidden></span>\n    </button>\n    <button class=\"tab-btn\" data-tab=\"create\" type=\"button\">\n      <span class=\"tab-ico\">✍️</span>\n      <span>创作</span>\n    </button>\n    <button class=\"tab-btn\" data-tab=\"styles\" type=\"button\">\n      <span class=\"tab-ico\">🖋️</span>\n      <span>文风</span>\n    </button>\n  </nav>\n</div>\n\n<!-- READER FULLSCREEN VIEW -->\n<div class=\"reader-screen\" id=\"readerScreen\" hidden>\n  <header class=\"ao3-topbar reader-topbar\">\n    <button class=\"icon-btn\" id=\"btnReaderBack\" type=\"button\" aria-label=\"返回列表\">‹</button>\n    <div class=\"brand-wrap\">\n      <div class=\"brand-title reader-top-title\" id=\"readerTopTitle\">作品阅读</div>\n      <div class=\"brand-sub\" id=\"readerTopSub\">第 1 章</div>\n    </div>\n    <button class=\"icon-btn\" id=\"btnReaderAa\" type=\"button\" aria-label=\"阅读设置\">Aa</button>\n    <button class=\"icon-btn\" id=\"btnReaderShare\" type=\"button\" aria-label=\"分享到聊天\">⤴</button>\n    <button class=\"home-pill-btn\" id=\"btnReaderHome\" type=\"button\" aria-label=\"退回桌面\" title=\"一键退回桌面\">⌂ 桌面</button>\n  </header>\n\n  <!-- Age Gate for M / E Works -->\n  <div class=\"age-gate\" id=\"ageGate\" hidden>\n    <div class=\"age-gate__card\">\n      <div class=\"age-gate__badge\" id=\"ageGateBadge\">18R</div>\n      <h3 id=\"ageGateTitle\">成人向内容提示</h3>\n      <p id=\"ageGateDesc\">本作品标记为限制级/成人向内容，可能包含高浓度亲密或成熟主题描写。请确认你已年满 18 周岁并愿意继续阅读。</p>\n      <div class=\"age-gate__actions\">\n        <button class=\"btn-outline\" id=\"btnAgeCancel\" type=\"button\">返回广场</button>\n        <button class=\"btn-primary\" id=\"btnAgeProceed\" type=\"button\">我已成年，继续阅读</button>\n      </div>\n    </div>\n  </div>\n\n  <div class=\"reader-scroll\" id=\"readerScroll\">\n    <article class=\"reader-container\" id=\"readerContent\"></article>\n  </div>\n</div>\n\n<!-- MODAL: UPDATE / NEXT CHAPTER -->\n<div class=\"modal-backdrop\" id=\"modalUpdate\" hidden>\n  <div class=\"modal-sheet\">\n    <div class=\"modal-head\">\n      <h3>催更 / 更新下一章</h3>\n      <button class=\"icon-btn modal-close\" data-close=\"modalUpdate\" type=\"button\">✕</button>\n    </div>\n    <div class=\"modal-body\">\n      <p class=\"muted\" id=\"updateWorkMeta\"></p>\n      <div class=\"form-group\">\n        <label class=\"form-label\" for=\"updateDirection\">下章走向 / 读者点梗（可选）</label>\n        <textarea class=\"ao3-textarea\" id=\"updateDirection\" rows=\"3\" placeholder=\"例如：雨夜在门廊重逢、误会升级、来一段拉扯感极强的对手戏…\"></textarea>\n      </div>\n      <div class=\"form-grid-2\">\n        <div class=\"form-group\">\n          <label class=\"form-label\" for=\"updateStyle\">本章文风</label>\n          <select class=\"ao3-select\" id=\"updateStyle\"></select>\n        </div>\n        <div class=\"form-group\">\n          <label class=\"form-label\" for=\"updateWords\">目标字数</label>\n          <select class=\"ao3-select\" id=\"updateWords\">\n            <option value=\"1500\">约 1500 字</option>\n            <option value=\"2500\">约 2500 字</option>\n            <option value=\"4000\" selected>约 4000 字</option>\n            <option value=\"6000\">约 6000 字</option>\n            <option value=\"8000\">约 8000 字</option>\n            <option value=\"custom\">自定义字数…</option>\n          </select>\n          <input type=\"number\" class=\"ao3-input mt-8\" id=\"updateWordsCustom\" min=\"300\" max=\"20000\" step=\"100\" value=\"5000\" placeholder=\"输入目标字数（300~20000）\" hidden>\n        </div>\n      </div>\n      <label class=\"check-pill mt-8\">\n        <input type=\"checkbox\" id=\"chkUpdateComplete\">\n        <span>作为最终完结章（写完结局并标记为已完结）</span>\n      </label>\n      <div class=\"btn-row mt-12\">\n        <button class=\"btn-primary\" id=\"btnConfirmUpdate\" type=\"button\">🚀 立即催更生成</button>\n      </div>\n      <div class=\"stream-box\" id=\"updateStreamBox\" hidden>\n        <div class=\"stream-box__head\">\n          <span>太太正在爆肝码字中（关闭 App 也会后台完成）…</span>\n        </div>\n        <pre class=\"stream-box__text\" id=\"updateStreamText\"></pre>\n      </div>\n    </div>\n  </div>\n</div>\n\n<!-- MODAL: STYLE EDITOR -->\n<div class=\"modal-backdrop\" id=\"modalStyle\" hidden>\n  <div class=\"modal-sheet\">\n    <div class=\"modal-head\">\n      <h3 id=\"styleModalTitle\">新建文风</h3>\n      <button class=\"icon-btn modal-close\" data-close=\"modalStyle\" type=\"button\">✕</button>\n    </div>\n    <div class=\"modal-body\">\n      <input type=\"hidden\" id=\"editStyleId\">\n      <div class=\"form-group\">\n        <label class=\"form-label\" for=\"editStyleName\">文风名称</label>\n        <input class=\"ao3-input\" id=\"editStyleName\" type=\"text\" placeholder=\"如：王家卫式港风、清冷克制文学感\">\n      </div>\n      <div class=\"form-group\">\n        <label class=\"form-label\" for=\"editStyleSample\">范文参考片段（可选，可用于 AI 一键提炼）</label>\n        <textarea class=\"ao3-textarea\" id=\"editStyleSample\" rows=\"4\" placeholder=\"粘贴一段你喜欢的文风片段，AI 会学习它的节奏、用词与质感而不照搬剧情…\"></textarea>\n        <button class=\"btn-outline btn-sm mt-8\" id=\"btnExtractStyle\" type=\"button\">✨ AI 从范文提炼文风</button>\n      </div>\n      <div class=\"form-group\">\n        <label class=\"form-label\" for=\"editStyleDesc\">文风写作指令</label>\n        <textarea class=\"ao3-textarea\" id=\"editStyleDesc\" rows=\"4\" placeholder=\"描述句式、节奏、描写重点、情感表达方式或禁忌词…\"></textarea>\n      </div>\n      <div class=\"btn-row\">\n        <button class=\"btn-primary\" id=\"btnSaveStyle\" type=\"button\">保存文风</button>\n      </div>\n    </div>\n  </div>\n</div>\n\n<!-- MODAL: EDIT CHAPTER -->\n<div class=\"modal-backdrop\" id=\"modalEditChapter\" hidden>\n  <div class=\"modal-sheet\">\n    <div class=\"modal-head\">\n      <h3 id=\"editChModalTitle\">编辑章节</h3>\n      <button class=\"icon-btn modal-close\" data-close=\"modalEditChapter\" type=\"button\">✕</button>\n    </div>\n    <div class=\"modal-body\">\n      <div class=\"form-group\">\n        <label class=\"form-label\" for=\"editChTitle\">章节标题</label>\n        <input class=\"ao3-input\" id=\"editChTitle\" type=\"text\">\n      </div>\n      <div class=\"form-group\">\n        <label class=\"form-label\" for=\"editChNoteStart\">章前作者的话</label>\n        <input class=\"ao3-input\" id=\"editChNoteStart\" type=\"text\">\n      </div>\n      <div class=\"form-group\">\n        <label class=\"form-label\" for=\"editChContent\">正文内容</label>\n        <textarea class=\"ao3-textarea\" id=\"editChContent\" rows=\"10\"></textarea>\n      </div>\n      <div class=\"form-group\">\n        <label class=\"form-label\" for=\"editChNoteEnd\">章末作者的话</label>\n        <input class=\"ao3-input\" id=\"editChNoteEnd\" type=\"text\">\n      </div>\n      <div class=\"btn-row\">\n        <button class=\"btn-primary\" id=\"btnSaveChapter\" type=\"button\">保存修改</button>\n      </div>\n    </div>\n  </div>\n</div>\n\n<!-- MODAL: READER APPEARANCE -->\n<div class=\"modal-backdrop\" id=\"modalReaderCfg\" hidden>\n  <div class=\"modal-sheet modal-sheet--compact\">\n    <div class=\"modal-head\">\n      <h3>阅读排版</h3>\n      <button class=\"icon-btn modal-close\" data-close=\"modalReaderCfg\" type=\"button\">✕</button>\n    </div>\n    <div class=\"modal-body\">\n      <div class=\"form-group\">\n        <label class=\"form-label\">背景主题</label>\n        <div class=\"seg-group\" id=\"themePicker\">\n          <button class=\"seg-btn\" data-theme=\"paper\" type=\"button\">米白纸张</button>\n          <button class=\"seg-btn\" data-theme=\"sepia\" type=\"button\">护眼羊皮</button>\n          <button class=\"seg-btn\" data-theme=\"night\" type=\"button\">夜间深色</button>\n        </div>\n      </div>\n      <div class=\"form-group\">\n        <label class=\"form-label\">正文字号：<span id=\"fontSizeVal\">16</span>px</label>\n        <input class=\"ao3-range\" id=\"fontSizeRange\" type=\"range\" min=\"13\" max=\"22\" step=\"1\" value=\"16\">\n      </div>\n      <div class=\"form-group\">\n        <label class=\"form-label\">行距：<span id=\"lineHeightVal\">1.85</span></label>\n        <input class=\"ao3-range\" id=\"lineHeightRange\" type=\"range\" min=\"1.4\" max=\"2.3\" step=\"0.05\" value=\"1.85\">\n      </div>\n    </div>\n  </div>\n</div>\n\n<!-- MODAL: SHARE TO CHAT / CHARACTER -->\n<div class=\"modal-backdrop\" id=\"modalShare\" hidden>\n  <div class=\"modal-sheet\">\n    <div class=\"modal-head\">\n      <h3>发给角色 / 分享到聊天</h3>\n      <button class=\"icon-btn modal-close\" data-close=\"modalShare\" type=\"button\">✕</button>\n    </div>\n    <div class=\"modal-body\">\n      <p class=\"muted\" id=\"shareWorkMeta\"></p>\n      <div class=\"form-group\">\n        <label class=\"form-label\">角色在聊天里能读到的正文方式</label>\n        <div class=\"inline-checks\" style=\"flex-direction:column;align-items:flex-start;gap:8px\">\n          <label class=\"check-pill\">\n            <input type=\"radio\" name=\"shareMode\" value=\"digest\">\n            <span><strong>✨ AI 剧情摘要 + 原文片段</strong>（适合长章，先提炼梗概再附片段）</span>\n          </label>\n          <label class=\"check-pill\">\n            <input type=\"radio\" name=\"shareMode\" value=\"excerpt\">\n            <span><strong>📄 原文首尾节选</strong>（免等待，自动截取约 1400 字）</span>\n          </label>\n          <label class=\"check-pill\">\n            <input type=\"radio\" name=\"shareMode\" value=\"full\" checked>\n            <span><strong>📖 本章完整正文</strong>（整章带给角色读，聊天界面仍显示精致卡片）</span>\n          </label>\n        </div>\n      </div>\n      <div class=\"form-group\">\n        <label class=\"form-label\" for=\"shareHighlight\">想重点让 TA 看到的片段（可选）</label>\n        <textarea class=\"ao3-textarea\" id=\"shareHighlight\" rows=\"2\" placeholder=\"留空则按上方模式自动携带；可粘贴某段名场面或对话，让角色精准吐槽/回应…\"></textarea>\n      </div>\n      <div class=\"setting-divider\"></div>\n      <div class=\"form-group\" id=\"shareDirectBox\" style=\"margin-top:0\">\n        <label class=\"form-label\" for=\"shareCharSelect\">直接发给某位角色看</label>\n        <select class=\"ao3-select\" id=\"shareCharSelect\"></select>\n        <label class=\"check-pill mt-8\">\n          <input type=\"checkbox\" id=\"chkShareAutoReply\" checked>\n          <span>发完后立即让 TA 阅读并回复我</span>\n        </label>\n        <div class=\"btn-row mt-8\">\n          <button class=\"btn-primary\" id=\"btnShareDirect\" type=\"button\">📩 直接发给 TA 看</button>\n        </div>\n      </div>\n      <div class=\"btn-row mt-12\">\n        <button class=\"btn-outline\" id=\"btnSharePicker\" type=\"button\" style=\"flex:1\">⤴ 选择任意会话 / 群聊分享</button>\n      </div>\n    </div>\n  </div>\n</div>\n\n<!-- MODAL: SETTINGS -->\n<div class=\"modal-backdrop\" id=\"modalSettings\" hidden>\n  <div class=\"modal-sheet\">\n    <div class=\"modal-head\">\n      <h3>AO3 同人馆设置</h3>\n      <button class=\"icon-btn modal-close\" data-close=\"modalSettings\" type=\"button\">✕</button>\n    </div>\n    <div class=\"modal-body\">\n      <div class=\"form-group\">\n        <label class=\"form-label\" for=\"setModel\">生成模型配置</label>\n        <select class=\"ao3-select\" id=\"setModel\"></select>\n      </div>\n      <div class=\"form-group\">\n        <label class=\"form-label\" for=\"setDefaultStyle\">默认文风</label>\n        <select class=\"ao3-select\" id=\"setDefaultStyle\"></select>\n      </div>\n      <div class=\"setting-row\">\n        <div>\n          <div class=\"setting-row__title\">显示 E (18R) 限制级作品</div>\n          <div class=\"muted\">关闭后将在广场和搜索中隐藏 18R 分级作品</div>\n        </div>\n        <input class=\"ao3-switch\" type=\"checkbox\" id=\"setShowExplicit\">\n      </div>\n      <div class=\"setting-row\">\n        <div>\n          <div class=\"setting-row__title\">跳过 18R / 成人向阅读确认提示</div>\n          <div class=\"muted\">确认已满 18 周岁后可直接进入 M / E 作品正文</div>\n        </div>\n        <input class=\"ao3-switch\" type=\"checkbox\" id=\"setSkipAgeGate\">\n      </div>\n      <div class=\"setting-divider\"></div>\n      <div class=\"setting-row\" style=\"border-bottom:0;padding-bottom:6px\">\n        <div>\n          <div class=\"setting-row__title\">自定义全局系统提示词</div>\n          <div class=\"muted\">留空不注入；填写后会在生成新文、催更、刷广场时附带发送给你所选的模型</div>\n        </div>\n        <input class=\"ao3-switch\" type=\"checkbox\" id=\"setCustomSysEnabled\">\n      </div>\n      <div class=\"form-group\" style=\"margin-top:6px\">\n        <label class=\"form-label\" for=\"setCustomSysPrefix\">前置系统指令（插入到 System 最前面）</label>\n        <textarea class=\"ao3-textarea\" id=\"setCustomSysPrefix\" rows=\"3\" placeholder=\"留空则不注入，可在此填入你自己的全局写作指令、风格约束或自定义前缀…\"></textarea>\n      </div>\n      <div class=\"form-group\">\n        <label class=\"form-label\" for=\"setCustomSysSuffix\">后置系统指令（追加到 System 最后面）</label>\n        <textarea class=\"ao3-textarea\" id=\"setCustomSysSuffix\" rows=\"3\" placeholder=\"留空则不注入，会追加在系统提示词末尾…\"></textarea>\n      </div>\n      <div class=\"setting-divider\"></div>\n      <div class=\"setting-row\" style=\"border-bottom:0;padding-bottom:6px\">\n        <div>\n          <div class=\"setting-row__title\">内置去八股写作禁令（事前约束）</div>\n          <div class=\"muted\">生成新文/催更/刷广场时自动注入 17 条去八股与自然语感规则</div>\n        </div>\n        <input class=\"ao3-switch\" type=\"checkbox\" id=\"setAntiClichePromptOn\">\n      </div>\n      <div class=\"setting-row\" style=\"border-bottom:0;padding-bottom:6px\">\n        <div>\n          <div class=\"setting-row__title\">内置正则自动净化（事后清洗）</div>\n          <div class=\"muted\">自动替换骨血/石子/涟漪/小兽/垂眸/儿化音等高频 AI 八股词</div>\n        </div>\n        <input class=\"ao3-switch\" type=\"checkbox\" id=\"setAntiClicheRegexOn\">\n      </div>\n      <div class=\"form-group\" style=\"margin-top:6px\">\n        <div style=\"display:flex;align-items:center;justify-content:space-between;margin-bottom:6px\">\n          <label class=\"form-label\" for=\"setCustomRegexText\" style=\"margin:0\">自定义正则替换（每行一条）</label>\n          <button class=\"text-btn\" id=\"btnResetAntiCliche\" type=\"button\">恢复默认禁令</button>\n        </div>\n        <textarea class=\"ao3-textarea\" id=\"setCustomRegexText\" rows=\"3\" placeholder=\"格式：正则或词 => 替换为（留空表示直接删除）&#10;例如：骨血 => &#10;投入一颗石子 => \"></textarea>\n      </div>\n      <div class=\"form-group\">\n        <label class=\"form-label\" for=\"setAntiClichePrompt\">去八股禁令内容（可自由增删）</label>\n        <textarea class=\"ao3-textarea\" id=\"setAntiClichePrompt\" rows=\"4\"></textarea>\n      </div>\n      <div class=\"setting-divider\"></div>\n      <div class=\"btn-row\">\n        <button class=\"btn-outline\" id=\"btnExportJson\" type=\"button\">导出数据备份</button>\n        <button class=\"btn-outline\" id=\"btnImportJson\" type=\"button\">导入数据备份</button>\n        <input type=\"file\" id=\"importFileInput\" accept=\".json,application/json\" hidden>\n      </div>\n    </div>\n  </div>\n</div>\n\n\n<!-- ==================== MODAL: REROLL CHAPTER ==================== -->\n<div class=\"modal-backdrop\" id=\"modalReroll\" hidden>\n  <div class=\"modal-sheet\">\n    <div class=\"modal-sheet__head\">\n      <div class=\"modal-sheet__title\" id=\"rerollModalTitle\">↻ 带要求重 roll 本章</div>\n      <button class=\"icon-btn\" data-close-modal=\"modalReroll\" type=\"button\" aria-label=\"关闭\">✕</button>\n    </div>\n    <div class=\"modal-sheet__body\">\n      <div class=\"muted\" id=\"rerollWorkMeta\" style=\"margin-bottom:10px\"></div>\n      <div class=\"form-group\">\n        <label class=\"form-label\" for=\"rerollDirection\">本次重 roll 调整方向（可选）</label>\n        <textarea class=\"ao3-textarea\" id=\"rerollDirection\" rows=\"3\" placeholder=\"例如：把冲突写得更克制一点 / 换到雨夜车内发生 / 节奏放慢多写些对话细节…\"></textarea>\n      </div>\n      <div class=\"form-row\">\n        <div class=\"form-group\">\n          <label class=\"form-label\" for=\"rerollStyle\">本章文风</label>\n          <select class=\"ao3-select\" id=\"rerollStyle\"></select>\n        </div>\n        <div class=\"form-group\">\n          <label class=\"form-label\" for=\"rerollWords\">目标字数</label>\n          <select class=\"ao3-select\" id=\"rerollWords\">\n            <option value=\"1500\">约 1500 字（短章）</option>\n            <option value=\"2500\">约 2500 字（标准）</option>\n            <option value=\"4000\" selected>约 4000 字（长章）</option>\n            <option value=\"6000\">约 6000 字（大章）</option>\n            <option value=\"8000\">约 8000 字（超长章）</option>\n            <option value=\"custom\">自定义字数…</option>\n          </select>\n          <input class=\"ao3-input mt-8\" id=\"rerollWordsCustom\" type=\"number\" min=\"300\" max=\"20000\" step=\"100\" placeholder=\"输入字数（300~20000）\" hidden>\n        </div>\n      </div>\n      <div class=\"stream-box\" id=\"rerollStreamBox\" hidden>\n        <div class=\"stream-box__head\">正在重新生成本章…</div>\n        <pre class=\"stream-box__text\" id=\"rerollStreamText\"></pre>\n      </div>\n      <div class=\"btn-row mt-8\">\n        <button class=\"btn-primary\" id=\"btnConfirmReroll\" type=\"button\">↻ 开始重 roll（保留旧版）</button>\n      </div>\n    </div>\n  </div>\n</div>";
  const PLUGIN_CSS = "\n.roche-plugin-roche-ao3 {\n  position: relative;\n  width: 100%;\n  height: 100%;\n  overflow: hidden;\n  display: flex;\n  flex-direction: column;\n}\n.roche-plugin-roche-ao3 [hidden] {\n  display: none !important;\n}\n.roche-plugin-roche-ao3-card {\n  border: 1px solid #DDD5CA;\n  border-left: 4px solid #990000;\n  border-radius: 10px;\n  background: #FFFDF9;\n  color: #222222;\n  padding: 10px 12px;\n  font-family: -apple-system, BlinkMacSystemFont, \"PingFang SC\", \"Noto Sans SC\", sans-serif;\n  max-width: 100%;\n  box-sizing: border-box;\n}\n.roche-plugin-roche-ao3-card__kicker {\n  font-size: 11px;\n  color: #990000;\n  font-weight: 700;\n  margin-bottom: 4px;\n}\n.roche-plugin-roche-ao3-card__title {\n  font-size: 14px;\n  font-weight: 700;\n  color: #1F1A17;\n  margin-bottom: 4px;\n  line-height: 1.35;\n}\n.roche-plugin-roche-ao3-card__meta {\n  font-size: 11px;\n  color: #6E655D;\n  margin-bottom: 6px;\n}\n.roche-plugin-roche-ao3-card__snippet {\n  font-size: 12px;\n  color: #3D352E;\n  line-height: 1.5;\n  margin-bottom: 8px;\n  white-space: pre-wrap;\n  word-break: break-word;\n}\n.roche-plugin-roche-ao3-card__btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 100%;\n  padding: 7px 10px;\n  border: 0;\n  border-radius: 7px;\n  background: #990000;\n  color: #FFFFFF;\n  font-size: 12px;\n  font-weight: 600;\n  cursor: pointer;\n}\n.roche-plugin-roche-ao3-card__btn:hover {\n  background: #730000;\n}\n\n.roche-plugin-roche-ao3 {\n  color-scheme: light;\n  --ao3-red: #990000;\n  --ao3-red-dark: #730000;\n  --ao3-red-soft: #FDF2F2;\n  --ao3-bg: #F4F1EC;\n  --ao3-card: #FFFFFF;\n  --ao3-border: #DDD5CA;\n  --ao3-border-light: #ECE6DE;\n  --ao3-ink: #222222;\n  --ao3-muted: #6E655D;\n  --ao3-tag-bg: #F3EFEA;\n  --ao3-rel-bg: #F9EBEB;\n  --ao3-rel-ink: #8A1212;\n  --ao3-radius: 10px;\n  --tabbar-h: 58px;\n}\n.roche-plugin-roche-ao3 [hidden] { display: none !important; }\n.roche-plugin-roche-ao3, .roche-plugin-roche-ao3 * {\n  box-sizing: border-box;\n  -webkit-tap-highlight-color: transparent;\n}\n.roche-plugin-roche-ao3 {\n  margin: 0;\n  padding: 0;\n  height: 100%;\n  background: var(--ao3-bg);\n  color: var(--ao3-ink);\n  font-family: -apple-system, BlinkMacSystemFont, \"PingFang SC\", \"Noto Sans SC\", \"Microsoft YaHei\", sans-serif;\n  font-size: 15px;\n  line-height: 1.5;\n  overflow: hidden;\n}\n.roche-plugin-roche-ao3 .ao3-app {\n  display: flex;\n  flex-direction: column;\n  height: 100%;\n  width: 100%;\n}\n.roche-plugin-roche-ao3 .ao3-topbar {\n  flex: none;\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  padding: calc(var(--sat, 0px) + 8px) 12px 10px;\n  background: linear-gradient(180deg, #A30000 0%, #8C0000 100%);\n  color: #FFFDF9;\n  box-shadow: 0 2px 8px rgba(80, 0, 0, 0.18);\n  z-index: 10;\n}\n.roche-plugin-roche-ao3 .brand-wrap {\n  flex: 1;\n  min-width: 0;\n}\n.roche-plugin-roche-ao3 .brand-title {\n  font-family: Georgia, \"Songti SC\", \"Noto Serif SC\", serif;\n  font-size: 18px;\n  font-weight: 700;\n  letter-spacing: 0.4px;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.roche-plugin-roche-ao3 .brand-sub {\n  font-size: 11px;\n  opacity: 0.86;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.roche-plugin-roche-ao3 .icon-btn {\n  flex: none;\n  width: 34px;\n  height: 34px;\n  border: 0;\n  border-radius: 50%;\n  background: rgba(255, 255, 255, 0.16);\n  color: #FFFDF9;\n  font-size: 19px;\n  line-height: 1;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  cursor: pointer;\n}\n.roche-plugin-roche-ao3 .icon-btn:active {\n  background: rgba(255, 255, 255, 0.28);\n}\n.roche-plugin-roche-ao3 .ao3-main {\n  flex: 1;\n  overflow-y: auto;\n  -webkit-overflow-scrolling: touch;\n  padding: 12px 12px calc(var(--tabbar-h) + var(--sab, 0px) + 18px);\n}\n.roche-plugin-roche-ao3 .tab-view[hidden] {\n  display: none !important;\n}\n.roche-plugin-roche-ao3 .search-bar {\n  display: flex;\n  gap: 8px;\n  margin-bottom: 10px;\n}\n.roche-plugin-roche-ao3 .ao3-input, .roche-plugin-roche-ao3 .ao3-select, .roche-plugin-roche-ao3 .ao3-textarea {\n  width: 100%;\n  border: 1px solid var(--ao3-border);\n  border-radius: 8px;\n  background: #fff;\n  color: var(--ao3-ink);\n  font: inherit;\n  font-size: 14px;\n  padding: 9px 11px;\n  outline: none;\n}\n.roche-plugin-roche-ao3 .ao3-input:focus, .roche-plugin-roche-ao3 .ao3-select:focus, .roche-plugin-roche-ao3 .ao3-textarea:focus {\n  border-color: var(--ao3-red);\n  box-shadow: 0 0 0 2px rgba(153, 0, 0, 0.12);\n}\n.roche-plugin-roche-ao3 .ao3-textarea {\n  resize: vertical;\n  line-height: 1.55;\n}\n.roche-plugin-roche-ao3 .sort-select {\n  width: 112px;\n  flex: none;\n}\n.roche-plugin-roche-ao3 .filter-row {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  overflow-x: auto;\n  padding-bottom: 4px;\n  margin-bottom: 8px;\n  scrollbar-width: none;\n}\n.roche-plugin-roche-ao3 .filter-row::-webkit-scrollbar {\n  display: none;\n}\n.roche-plugin-roche-ao3 .filter-row--sub {\n  justify-content: space-between;\n  margin-bottom: 10px;\n}\n.roche-plugin-roche-ao3 .chip {\n  flex: none;\n  border: 1px solid var(--ao3-border);\n  background: #fff;\n  color: var(--ao3-ink);\n  border-radius: 999px;\n  padding: 5px 11px;\n  font-size: 12px;\n  font-weight: 500;\n  cursor: pointer;\n}\n.roche-plugin-roche-ao3 .chip.is-active {\n  background: var(--ao3-red);\n  border-color: var(--ao3-red);\n  color: #fff;\n}\n.roche-plugin-roche-ao3 .chip--g.is-active { background: #6E9B00; border-color: #6E9B00; }\n.roche-plugin-roche-ao3 .chip--t.is-active { background: #C89600; border-color: #C89600; }\n.roche-plugin-roche-ao3 .chip--m.is-active { background: #D96B00; border-color: #D96B00; }\n.roche-plugin-roche-ao3 .chip--e.is-active { background: #990000; border-color: #990000; }\n.roche-plugin-roche-ao3 .seg-group {\n  display: inline-flex;\n  background: #E8E2D8;\n  border-radius: 8px;\n  padding: 2px;\n}\n.roche-plugin-roche-ao3 .seg-btn {\n  border: 0;\n  background: transparent;\n  color: var(--ao3-muted);\n  font-size: 12px;\n  padding: 5px 10px;\n  border-radius: 6px;\n  cursor: pointer;\n}\n.roche-plugin-roche-ao3 .seg-btn.is-active {\n  background: #fff;\n  color: var(--ao3-red);\n  font-weight: 600;\n  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);\n}\n.roche-plugin-roche-ao3 .active-tag-bar {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  padding: 8px 12px;\n  margin-bottom: 10px;\n  border-radius: 8px;\n  background: var(--ao3-red-soft);\n  border: 1px solid #EBCACA;\n  font-size: 13px;\n  color: var(--ao3-red-dark);\n}\n.roche-plugin-roche-ao3 .btn-primary {\n  border: 0;\n  border-radius: 8px;\n  background: var(--ao3-red);\n  color: #fff;\n  font: inherit;\n  font-size: 14px;\n  font-weight: 600;\n  padding: 10px 16px;\n  cursor: pointer;\n  flex: 1;\n}\n.roche-plugin-roche-ao3 .btn-primary:active { background: var(--ao3-red-dark); }\n.roche-plugin-roche-ao3 .btn-primary:disabled { opacity: 0.55; cursor: not-allowed; }\n.roche-plugin-roche-ao3 .btn-outline {\n  border: 1px solid var(--ao3-border);\n  border-radius: 8px;\n  background: #fff;\n  color: var(--ao3-ink);\n  font: inherit;\n  font-size: 13px;\n  font-weight: 500;\n  padding: 8px 12px;\n  cursor: pointer;\n}\n.roche-plugin-roche-ao3 .btn-outline:active { background: #F5F1EB; }\n.roche-plugin-roche-ao3 .btn-outline.is-active {\n  border-color: var(--ao3-red);\n  color: var(--ao3-red);\n  background: var(--ao3-red-soft);\n}\n.roche-plugin-roche-ao3 .btn-danger {\n  border: 1px solid #E5B4B4;\n  border-radius: 8px;\n  background: #FFF5F5;\n  color: #B91C1C;\n  font: inherit;\n  font-size: 13px;\n  padding: 8px 12px;\n  cursor: pointer;\n}\n.roche-plugin-roche-ao3 .btn-sm {\n  flex: none;\n  padding: 6px 11px;\n  font-size: 12px;\n}\n.roche-plugin-roche-ao3 .text-btn {\n  border: 0;\n  background: none;\n  color: var(--ao3-red);\n  font: inherit;\n  font-size: 13px;\n  font-weight: 600;\n  padding: 2px 4px;\n  cursor: pointer;\n}\n.roche-plugin-roche-ao3 .btn-row {\n  display: flex;\n  gap: 8px;\n  align-items: center;\n}\n.roche-plugin-roche-ao3 .work-list {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n}\n.roche-plugin-roche-ao3 .work-card {\n  background: var(--ao3-card);\n  border: 1px solid var(--ao3-border);\n  border-radius: var(--ao3-radius);\n  padding: 12px 13px;\n  box-shadow: 0 1px 3px rgba(60, 40, 20, 0.04);\n  cursor: pointer;\n}\n.roche-plugin-roche-ao3 .work-card:active {\n  background: #FCFBF9;\n}\n.roche-plugin-roche-ao3 .work-card__head {\n  display: flex;\n  gap: 10px;\n  align-items: flex-start;\n}\n.roche-plugin-roche-ao3 .ao3-grid {\n  flex: none;\n  display: grid;\n  grid-template-columns: 20px 20px;\n  grid-template-rows: 20px 20px;\n  gap: 2px;\n  margin-top: 2px;\n}\n.roche-plugin-roche-ao3 .ao3-sq {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  border-radius: 3px;\n  color: #fff;\n  font-size: 10px;\n  font-weight: 800;\n  letter-spacing: -0.3px;\n  user-select: none;\n}\n.roche-plugin-roche-ao3 .ao3-sq--warn { background: #8E2323; }\n.roche-plugin-roche-ao3 .ao3-sq--nowarn { background: #A3A3A3; }\n.roche-plugin-roche-ao3 .ao3-sq--done { background: #2F855A; }\n.roche-plugin-roche-ao3 .ao3-sq--wip { background: #3182CE; }\n.roche-plugin-roche-ao3 .work-card__titles {\n  flex: 1;\n  min-width: 0;\n}\n.roche-plugin-roche-ao3 .work-card__title-row {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 6px;\n}\n.roche-plugin-roche-ao3 .work-card__title {\n  margin: 0;\n  font-family: Georgia, \"Songti SC\", \"Noto Serif SC\", serif;\n  font-size: 16px;\n  font-weight: 700;\n  color: var(--ao3-red);\n  line-height: 1.35;\n  word-break: break-word;\n}\n.roche-plugin-roche-ao3 .unread-dot {\n  flex: none;\n  font-size: 10px;\n  font-weight: 700;\n  padding: 1px 6px;\n  border-radius: 999px;\n  background: #D96B00;\n  color: #fff;\n}\n.roche-plugin-roche-ao3 .work-card__byline {\n  font-size: 12px;\n  color: var(--ao3-muted);\n  margin-top: 2px;\n}\n.roche-plugin-roche-ao3 .work-card__fandom {\n  font-size: 12px;\n  color: #4A433D;\n  font-weight: 600;\n  margin-top: 2px;\n}\n.roche-plugin-roche-ao3 .work-card__tags {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 4px 5px;\n  margin-top: 8px;\n}\n.roche-plugin-roche-ao3 .tag-pill {\n  font-size: 11px;\n  line-height: 1.35;\n  padding: 2px 7px;\n  border-radius: 4px;\n  background: var(--ao3-tag-bg);\n  color: #4A433D;\n  border: 0;\n  cursor: pointer;\n}\n.roche-plugin-roche-ao3 .tag-pill--warn {\n  background: #FDE8E8;\n  color: #991B1B;\n  font-weight: 600;\n}\n.roche-plugin-roche-ao3 .tag-pill--rel {\n  background: var(--ao3-rel-bg);\n  color: var(--ao3-rel-ink);\n  font-weight: 600;\n  text-decoration: underline;\n  text-decoration-color: rgba(138, 18, 18, 0.35);\n}\n.roche-plugin-roche-ao3 .tag-pill--char {\n  background: #EDF2F7;\n  color: #2D3748;\n}\n.roche-plugin-roche-ao3 .tag-pill--style {\n  background: #FEF3C7;\n  color: #92400E;\n}\n.roche-plugin-roche-ao3 .work-card__summary {\n  margin: 8px 0 0;\n  font-size: 13px;\n  color: #36302B;\n  line-height: 1.55;\n  display: -webkit-box;\n  -webkit-line-clamp: 3;\n  -webkit-box-orient: vertical;\n  overflow: hidden;\n}\n.roche-plugin-roche-ao3 .work-card__stats {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 8px 12px;\n  margin-top: 9px;\n  padding-top: 8px;\n  border-top: 1px solid var(--ao3-border-light);\n  font-size: 11.5px;\n  color: var(--ao3-muted);\n}\n.roche-plugin-roche-ao3 .work-card__actions {\n  display: flex;\n  gap: 8px;\n  margin-top: 9px;\n}\n.roche-plugin-roche-ao3 .section-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  margin-bottom: 12px;\n}\n.roche-plugin-roche-ao3 .section-head h2 {\n  margin: 0;\n  font-size: 18px;\n  font-family: Georgia, \"Songti SC\", serif;\n  color: var(--ao3-red-dark);\n}\n.roche-plugin-roche-ao3 .muted {\n  color: var(--ao3-muted);\n  font-size: 12.5px;\n  margin: 2px 0 0;\n}\n.roche-plugin-roche-ao3 .empty-state {\n  text-align: center;\n  padding: 36px 20px;\n  background: #fff;\n  border: 1px dashed var(--ao3-border);\n  border-radius: var(--ao3-radius);\n}\n.roche-plugin-roche-ao3 .empty-state__ico {\n  font-size: 34px;\n  margin-bottom: 8px;\n}\n.roche-plugin-roche-ao3 .empty-state h3 {\n  margin: 0 0 6px;\n  font-size: 16px;\n  color: var(--ao3-ink);\n}\n.roche-plugin-roche-ao3 .empty-state p {\n  margin: 0 0 14px;\n  font-size: 13px;\n  color: var(--ao3-muted);\n}\n.roche-plugin-roche-ao3 .create-card {\n  background: #fff;\n  border: 1px solid var(--ao3-border);\n  border-radius: var(--ao3-radius);\n  padding: 14px;\n}\n.roche-plugin-roche-ao3 .create-card__head h2 {\n  margin: 0;\n  font-size: 18px;\n  font-family: Georgia, \"Songti SC\", serif;\n  color: var(--ao3-red);\n}\n.roche-plugin-roche-ao3 .form-group {\n  margin-top: 12px;\n}\n.roche-plugin-roche-ao3 .form-label {\n  display: block;\n  font-size: 13px;\n  font-weight: 600;\n  color: #3D3630;\n  margin-bottom: 6px;\n}\n.roche-plugin-roche-ao3 .form-grid-2 {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 10px;\n}\n.roche-plugin-roche-ao3 .char-picker {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 7px;\n}\n.roche-plugin-roche-ao3 .char-chip {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  padding: 5px 10px 5px 6px;\n  border-radius: 999px;\n  border: 1px solid var(--ao3-border);\n  background: #FAF8F5;\n  font-size: 13px;\n  color: var(--ao3-ink);\n  cursor: pointer;\n}\n.roche-plugin-roche-ao3 .char-chip.is-selected {\n  border-color: var(--ao3-red);\n  background: var(--ao3-red-soft);\n  color: var(--ao3-red-dark);\n  font-weight: 600;\n}\n.roche-plugin-roche-ao3 .char-chip__av {\n  width: 22px;\n  height: 22px;\n  border-radius: 50%;\n  object-fit: cover;\n  background: #D8CFC4;\n  color: #fff;\n  font-size: 11px;\n  font-weight: 700;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  overflow: hidden;\n}\n.roche-plugin-roche-ao3 .inline-checks {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px 10px;\n  margin-top: 8px;\n}\n.roche-plugin-roche-ao3 .check-pill {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  font-size: 12.5px;\n  color: #403832;\n  cursor: pointer;\n}\n.roche-plugin-roche-ao3 .check-pill em {\n  font-style: normal;\n  color: var(--ao3-red);\n}\n.roche-plugin-roche-ao3 .chip-pool {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px;\n}\n.roche-plugin-roche-ao3 .chip-pool--tags {\n  max-height: 118px;\n  overflow-y: auto;\n  padding: 2px 0;\n}\n.roche-plugin-roche-ao3 .mt-8 { margin-top: 8px; }\n.roche-plugin-roche-ao3 .mt-12 { margin-top: 12px; }\n.roche-plugin-roche-ao3 .stream-box {\n  margin-top: 14px;\n  border: 1px solid #E2C6C6;\n  border-radius: 8px;\n  background: #FFFDFB;\n  overflow: hidden;\n}\n.roche-plugin-roche-ao3 .stream-box__head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  padding: 8px 11px;\n  background: var(--ao3-red-soft);\n  font-size: 12px;\n  color: var(--ao3-red-dark);\n  font-weight: 600;\n}\n.roche-plugin-roche-ao3 .stream-box__text {\n  margin: 0;\n  padding: 11px;\n  font-family: inherit;\n  font-size: 13px;\n  line-height: 1.65;\n  white-space: pre-wrap;\n  word-break: break-word;\n  max-height: 260px;\n  overflow-y: auto;\n  color: #2B2622;\n}\n.roche-plugin-roche-ao3 .style-list {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n}\n.roche-plugin-roche-ao3 .style-card {\n  background: #fff;\n  border: 1px solid var(--ao3-border);\n  border-radius: var(--ao3-radius);\n  padding: 12px 13px;\n}\n.roche-plugin-roche-ao3 .style-card__head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n}\n.roche-plugin-roche-ao3 .style-card__name {\n  font-size: 15px;\n  font-weight: 700;\n  color: var(--ao3-red-dark);\n}\n.roche-plugin-roche-ao3 .style-card__badge {\n  font-size: 11px;\n  padding: 2px 7px;\n  border-radius: 999px;\n  background: var(--ao3-red-soft);\n  color: var(--ao3-red);\n  font-weight: 600;\n}\n.roche-plugin-roche-ao3 .style-card__desc {\n  margin: 6px 0 0;\n  font-size: 13px;\n  color: #3A342F;\n  line-height: 1.55;\n}\n.roche-plugin-roche-ao3 .style-card__sample {\n  margin: 8px 0 0;\n  padding: 8px 10px;\n  background: #F8F5F0;\n  border-left: 3px solid var(--ao3-red);\n  border-radius: 0 6px 6px 0;\n  font-size: 12.5px;\n  color: #574F48;\n  line-height: 1.55;\n}\n.roche-plugin-roche-ao3 .style-card__actions {\n  display: flex;\n  gap: 8px;\n  margin-top: 10px;\n  flex-wrap: wrap;\n}\n.roche-plugin-roche-ao3 .ao3-tabbar {\n  position: absolute;\n  left: 0;\n  right: 0;\n  bottom: 0;\n  height: calc(var(--tabbar-h) + var(--sab, 0px));\n  padding-bottom: var(--sab, 0px);\n  background: rgba(255, 253, 250, 0.96);\n  backdrop-filter: blur(10px);\n  border-top: 1px solid var(--ao3-border);\n  display: flex;\n  z-index: 20;\n}\n.roche-plugin-roche-ao3 .tab-btn {\n  flex: 1;\n  border: 0;\n  background: none;\n  color: var(--ao3-muted);\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n  gap: 2px;\n  font-size: 11px;\n  position: relative;\n  cursor: pointer;\n}\n.roche-plugin-roche-ao3 .tab-ico {\n  font-size: 19px;\n  line-height: 1;\n}\n.roche-plugin-roche-ao3 .tab-btn.is-active {\n  color: var(--ao3-red);\n  font-weight: 700;\n}\n.roche-plugin-roche-ao3 .tab-badge {\n  position: absolute;\n  top: 6px;\n  right: 22%;\n  min-width: 16px;\n  height: 16px;\n  padding: 0 4px;\n  border-radius: 999px;\n  background: var(--ao3-red);\n  color: #fff;\n  font-size: 10px;\n  font-weight: 700;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n}\n.roche-plugin-roche-ao3 .reader-screen {\n  position: absolute;\n  inset: 0;\n  z-index: 40;\n  display: flex;\n  flex-direction: column;\n  background: #FAF8F4;\n  color: #222;\n}\n.roche-plugin-roche-ao3 .reader-screen[hidden] {\n  display: none !important;\n}\n.roche-plugin-roche-ao3 .reader-screen.theme-sepia {\n  background: #F4ECD8;\n  color: #3B2F22;\n}\n.roche-plugin-roche-ao3 .reader-screen.theme-night {\n  background: #18181B;\n  color: #E2DFDA;\n}\n.roche-plugin-roche-ao3 .reader-scroll {\n  flex: 1;\n  overflow-y: auto;\n  -webkit-overflow-scrolling: touch;\n  padding: 14px 16px calc(var(--sab, 0px) + 34px);\n}\n.roche-plugin-roche-ao3 .reader-container {\n  max-width: 720px;\n  margin: 0 auto;\n}\n.roche-plugin-roche-ao3 .meta-box {\n  background: #FFFFFF;\n  border: 1px solid var(--ao3-border);\n  border-radius: 8px;\n  padding: 12px 13px;\n  font-size: 12.5px;\n  margin-bottom: 16px;\n}\n.roche-plugin-roche-ao3 .theme-sepia .meta-box {\n  background: #FAF3E3;\n  border-color: #DFD1B4;\n}\n.roche-plugin-roche-ao3 .theme-night .meta-box {\n  background: #232328;\n  border-color: #36363F;\n  color: #D2CFC9;\n}\n.roche-plugin-roche-ao3 .meta-row {\n  display: flex;\n  gap: 8px;\n  padding: 3px 0;\n  align-items: baseline;\n}\n.roche-plugin-roche-ao3 .meta-row__k {\n  flex: none;\n  width: 68px;\n  color: var(--ao3-muted);\n  font-weight: 600;\n}\n.roche-plugin-roche-ao3 .theme-night .meta-row__k {\n  color: #9E9B95;\n}\n.roche-plugin-roche-ao3 .meta-row__v {\n  flex: 1;\n  min-width: 0;\n  word-break: break-word;\n}\n.roche-plugin-roche-ao3 .reader-header {\n  text-align: center;\n  margin: 14px 0 18px;\n}\n.roche-plugin-roche-ao3 .reader-header h1 {\n  margin: 0;\n  font-family: Georgia, \"Songti SC\", \"Noto Serif SC\", serif;\n  font-size: 23px;\n  color: var(--ao3-red);\n  line-height: 1.35;\n}\n.roche-plugin-roche-ao3 .theme-night .reader-header h1 {\n  color: #F08080;\n}\n.roche-plugin-roche-ao3 .reader-header__author {\n  margin-top: 6px;\n  font-size: 13.5px;\n  color: var(--ao3-muted);\n}\n.roche-plugin-roche-ao3 .reader-summary {\n  margin: 14px 0;\n  padding: 11px 13px;\n  border-top: 1px solid var(--ao3-border);\n  border-bottom: 1px solid var(--ao3-border);\n  font-size: 13.5px;\n  line-height: 1.6;\n}\n.roche-plugin-roche-ao3 .theme-night .reader-summary {\n  border-color: #36363F;\n}\n.roche-plugin-roche-ao3 .chapter-bar {\n  display: flex;\n  gap: 8px;\n  align-items: center;\n  margin-bottom: 16px;\n  flex-wrap: wrap;\n}\n.roche-plugin-roche-ao3 .chapter-bar select {\n  flex: 1;\n  min-width: 150px;\n}\n.roche-plugin-roche-ao3 .author-note {\n  margin: 14px 0;\n  padding: 10px 12px;\n  border-left: 3px solid var(--ao3-red);\n  background: rgba(153, 0, 0, 0.05);\n  border-radius: 0 6px 6px 0;\n  font-size: 13px;\n  line-height: 1.6;\n}\n.roche-plugin-roche-ao3 .theme-night .author-note {\n  background: rgba(240, 128, 128, 0.1);\n}\n.roche-plugin-roche-ao3 .author-note__label {\n  font-weight: 700;\n  font-size: 12px;\n  color: var(--ao3-red);\n  margin-bottom: 3px;\n}\n.roche-plugin-roche-ao3 .theme-night .author-note__label {\n  color: #F08080;\n}\n.roche-plugin-roche-ao3 .chapter-heading {\n  font-family: Georgia, \"Songti SC\", \"Noto Serif SC\", serif;\n  font-size: 19px;\n  text-align: center;\n  margin: 18px 0 14px;\n}\n.roche-plugin-roche-ao3 .chapter-body {\n  font-size: var(--reader-fs, 16px);\n  line-height: var(--reader-lh, 1.85);\n  word-break: break-word;\n}\n.roche-plugin-roche-ao3 .chapter-body p {\n  margin: 0 0 1em;\n  text-indent: 2em;\n}\n.roche-plugin-roche-ao3 .reader-nav {\n  display: flex;\n  gap: 8px;\n  margin: 22px 0 14px;\n  flex-wrap: wrap;\n}\n.roche-plugin-roche-ao3 .kudos-bar {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 8px;\n  padding: 12px;\n  border-radius: 8px;\n  background: rgba(153, 0, 0, 0.05);\n  border: 1px solid rgba(153, 0, 0, 0.16);\n  margin-bottom: 16px;\n}\n.roche-plugin-roche-ao3 .kudos-msg {\n  width: 100%;\n  font-size: 12.5px;\n  color: var(--ao3-red-dark);\n  margin-top: 2px;\n}\n.roche-plugin-roche-ao3 .theme-night .kudos-msg {\n  color: #F2A2A2;\n}\n.roche-plugin-roche-ao3 .comments-box {\n  margin-top: 18px;\n  padding-top: 16px;\n  border-top: 1px solid var(--ao3-border);\n}\n.roche-plugin-roche-ao3 .theme-night .comments-box {\n  border-color: #36363F;\n}\n.roche-plugin-roche-ao3 .comments-box h3 {\n  margin: 0 0 10px;\n  font-size: 16px;\n}\n.roche-plugin-roche-ao3 .char-comment-bar {\n  display: flex;\n  gap: 6px;\n  margin: 10px 0 12px;\n  flex-wrap: wrap;\n}\n.roche-plugin-roche-ao3 .char-comment-bar select {\n  flex: 1;\n  min-width: 130px;\n}\n.roche-plugin-roche-ao3 .comment-list {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  margin-top: 12px;\n}\n.roche-plugin-roche-ao3 .comment-item {\n  background: #fff;\n  border: 1px solid var(--ao3-border-light);\n  border-radius: 8px;\n  padding: 10px 12px;\n}\n.roche-plugin-roche-ao3 .theme-sepia .comment-item { background: #FAF3E3; }\n.roche-plugin-roche-ao3 .theme-night .comment-item { background: #232328; border-color: #36363F; }\n.roche-plugin-roche-ao3 .comment-item--char {\n  border-left: 3px solid var(--ao3-red);\n}\n.roche-plugin-roche-ao3 .comment-item__head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  font-size: 12px;\n  margin-bottom: 5px;\n}\n.roche-plugin-roche-ao3 .comment-item__author {\n  font-weight: 700;\n  color: var(--ao3-red);\n}\n.roche-plugin-roche-ao3 .theme-night .comment-item__author {\n  color: #F08080;\n}\n.roche-plugin-roche-ao3 .comment-item__badge {\n  font-size: 10px;\n  padding: 1px 6px;\n  border-radius: 999px;\n  background: var(--ao3-red);\n  color: #fff;\n  margin-left: 5px;\n}\n.roche-plugin-roche-ao3 .comment-item__body {\n  font-size: 13.5px;\n  line-height: 1.55;\n  white-space: pre-wrap;\n}\n.roche-plugin-roche-ao3 .age-gate {\n  position: absolute;\n  inset: calc(var(--sat, 0px) + 54px) 0 0 0;\n  background: rgba(24, 18, 16, 0.88);\n  backdrop-filter: blur(6px);\n  z-index: 15;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  padding: 20px;\n}\n.roche-plugin-roche-ao3 .age-gate[hidden] {\n  display: none !important;\n}\n.roche-plugin-roche-ao3 .age-gate__card {\n  width: 100%;\n  max-width: 340px;\n  background: #FFFDF9;\n  color: #222;\n  border-radius: 14px;\n  padding: 22px 18px;\n  text-align: center;\n  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.35);\n}\n.roche-plugin-roche-ao3 .age-gate__badge {\n  display: inline-block;\n  padding: 4px 12px;\n  border-radius: 6px;\n  background: var(--ao3-red);\n  color: #fff;\n  font-weight: 800;\n  font-size: 14px;\n  margin-bottom: 10px;\n}\n.roche-plugin-roche-ao3 .age-gate__card h3 {\n  margin: 0 0 8px;\n  font-size: 17px;\n}\n.roche-plugin-roche-ao3 .age-gate__card p {\n  margin: 0 0 16px;\n  font-size: 13px;\n  color: #555;\n  line-height: 1.6;\n}\n.roche-plugin-roche-ao3 .age-gate__actions {\n  display: flex;\n  gap: 8px;\n}\n.roche-plugin-roche-ao3 .modal-backdrop {\n  position: absolute;\n  inset: 0;\n  z-index: 60;\n  background: rgba(0, 0, 0, 0.48);\n  display: flex;\n  align-items: flex-end;\n  justify-content: center;\n}\n.roche-plugin-roche-ao3 .modal-backdrop[hidden] {\n  display: none !important;\n}\n.roche-plugin-roche-ao3 .modal-sheet {\n  width: 100%;\n  max-width: 560px;\n  max-height: 88%;\n  background: #FAF8F5;\n  border-radius: 16px 16px 0 0;\n  display: flex;\n  flex-direction: column;\n  padding-bottom: var(--sab, 0px);\n  overflow: hidden;\n}\n.roche-plugin-roche-ao3 .modal-sheet--compact {\n  max-height: 60%;\n}\n.roche-plugin-roche-ao3 .modal-head {\n  flex: none;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  padding: 13px 16px;\n  background: #fff;\n  border-bottom: 1px solid var(--ao3-border-light);\n}\n.roche-plugin-roche-ao3 .modal-head h3 {\n  margin: 0;\n  font-size: 16px;\n  color: var(--ao3-red-dark);\n}\n.roche-plugin-roche-ao3 .modal-close {\n  background: #F0EAE2;\n  color: #555;\n  font-size: 15px;\n}\n.roche-plugin-roche-ao3 .modal-body {\n  flex: 1;\n  overflow-y: auto;\n  padding: 14px 16px 20px;\n}\n.roche-plugin-roche-ao3 .setting-row {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  padding: 12px 0;\n  border-bottom: 1px solid var(--ao3-border-light);\n}\n.roche-plugin-roche-ao3 .setting-row__title {\n  font-size: 14px;\n  font-weight: 600;\n}\n.roche-plugin-roche-ao3 .setting-divider {\n  height: 1px;\n  background: var(--ao3-border-light);\n  margin: 14px 0;\n}\n.roche-plugin-roche-ao3 .ao3-switch {\n  width: 42px;\n  height: 24px;\n  accent-color: var(--ao3-red);\n  flex: none;\n}\n.roche-plugin-roche-ao3 .ao3-range {\n  width: 100%;\n  accent-color: var(--ao3-red);\n}\n.roche-plugin-roche-ao3 .theme-night .ao3-input, .roche-plugin-roche-ao3 .theme-night .ao3-select, .roche-plugin-roche-ao3 .theme-night .ao3-textarea, .roche-plugin-roche-ao3 .theme-night .btn-outline {\n  background: #2A2A31;\n  border-color: #42424E;\n  color: #EAE7E1;\n}\n.roche-plugin-roche-ao3 .swipe-bar {\n  margin: 18px 0 12px;\n  padding: 12px 14px;\n  border: 1px solid var(--ao3-border-light);\n  border-radius: 10px;\n  background: rgba(153, 0, 0, 0.03);\n}\n.roche-plugin-roche-ao3 .swipe-bar__row {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  flex-wrap: wrap;\n}\n.roche-plugin-roche-ao3 .swipe-pager {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n}\n.roche-plugin-roche-ao3 .swipe-pager__btn {\n  min-width: 32px;\n  height: 32px;\n  border-radius: 8px;\n  border: 1px solid var(--ao3-border-light);\n  background: #fff;\n  color: inherit;\n  font-size: 16px;\n  font-weight: 600;\n  line-height: 1;\n  cursor: pointer;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n}\n.roche-plugin-roche-ao3 .swipe-pager__btn:disabled {\n  opacity: 0.35;\n  cursor: default;\n}\n.roche-plugin-roche-ao3 .swipe-pager__count {\n  min-width: 48px;\n  text-align: center;\n  font-size: 13px;\n  font-weight: 600;\n  color: #555;\n  font-variant-numeric: tabular-nums;\n}\n.roche-plugin-roche-ao3 .swipe-actions {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  flex-wrap: wrap;\n}\n.roche-plugin-roche-ao3 .swipe-hint {\n  margin-top: 8px;\n  font-size: 12px;\n  color: #777;\n}\n.roche-plugin-roche-ao3 .theme-night .swipe-bar {\n  background: rgba(255, 255, 255, 0.04);\n  border-color: #3A3A46;\n}\n.roche-plugin-roche-ao3 .theme-night .swipe-pager__btn {\n  background: #2A2A31;\n  border-color: #42424E;\n  color: #EAE7E1;\n}\n.roche-plugin-roche-ao3 .theme-night .swipe-pager__count, .roche-plugin-roche-ao3 .theme-night .swipe-hint {\n  color: #AAA8B4;\n}\n.roche-plugin-roche-ao3 .home-pill-btn {\n  height: 32px;\n  padding: 0 10px;\n  border-radius: 16px;\n  border: 1px solid rgba(255, 255, 255, 0.38);\n  background: rgba(255, 255, 255, 0.14);\n  color: #fff;\n  font-size: 12.5px;\n  font-weight: 600;\n  line-height: 1;\n  white-space: nowrap;\n  flex: none;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 3px;\n  cursor: pointer;\n}\n.roche-plugin-roche-ao3 .home-pill-btn:active {\n  background: rgba(255, 255, 255, 0.28);\n}";

  function readShared(key) {
    try {
      const raw = localStorage.getItem(SHARED_PREFIX + key);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function writeShared(key, value) {
    try {
      if (value === null || value === undefined) {
        localStorage.removeItem(SHARED_PREFIX + key);
      } else {
        localStorage.setItem(SHARED_PREFIX + key, JSON.stringify(value));
      }
    } catch (_) {}
  }

  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function ensureStyle() {
    let el = document.getElementById(STYLE_ID);
    if (!el) {
      el = document.createElement("style");
      el.id = STYLE_ID;
      el.textContent = PLUGIN_CSS;
      document.head.appendChild(el);
    }
  }

  function createAO3Logic() {
    const __ao3Global = {};
(function (root) {
  'use strict';

  const RATINGS = {
    G: { code: 'G', label: '全年龄 (G)', short: 'G', color: '#6E9B00', desc: '全年龄清水向，适合所有读者' },
    T: { code: 'T', label: '青少年 (T · 13+)', short: 'T', color: '#D4A000', desc: '含轻度情感拉扯、暧昧或戏剧冲突' },
    M: { code: 'M', label: '成人向 (M · 16+)', short: 'M', color: '#D96B00', desc: '含较深情感张力、暗黑议题或成熟描写' },
    E: { code: 'E', label: '限制级 (E · 18R)', short: 'E', color: '#990000', desc: '18R 成人限定，含高浓度亲密或强烈描写' }
  };

  const CATEGORIES = {
    BG: { code: 'BG', label: 'BG 言情', short: 'BG', color: '#C02C7A' },
    BL: { code: 'BL', label: 'BL 纯爱', short: 'BL', color: '#2B6CB0' },
    GL: { code: 'GL', label: 'GL 百合', short: 'GL', color: '#B83280' },
    Gen: { code: 'Gen', label: 'Gen 无CP', short: 'Gen', color: '#2F855A' },
    Multi: { code: 'Multi', label: 'Multi 多人', short: 'M+', color: '#6B46C1' },
    Other: { code: 'Other', label: 'Other 其他', short: 'OT', color: '#4A5568' }
  };

  const WARNING_OPTIONS = [
    '无档案预警',
    '作者选择不使用档案预警',
    '主要角色死亡',
    '暴力/血腥描写',
    '强制/暗黑要素',
    '虐心/重度刀子'
  ];

  const PRESET_TAGS = [
    '甜饼', '破镜重圆', '双向暗恋', '酸涩拉扯', '极致张力',
    '青春校园', '民国旧梦', '现代AU', '古风', 'ABO', '哨向',
    '强强', '雨夜', '宿敌变情人', '久别重逢', '救赎', '强制爱',
    '慢热', '日常向', '年下', '年上', '梦向',
    'HE', 'BE', 'OE', '一发完', '微恐'
  ];

  const DEFAULT_STYLES = [
    {
      id: 'style_cinematic',
      name: '细腻文学电影感',
      builtin: true,
      desc: '注重光影、温度、气味与细微肢体动作的描写，长短句错落有致，善用留白与潜台词推进情绪，避免空洞的形容词堆砌和说教式总结。',
      sample: '雨点敲在玻璃上，碎成一道道向下滑落的水痕。他没有立刻接话，只是把指尖搭在杯沿上缓慢地转了半圈，陶瓷碰出极轻的一声响，像替两人之间悬而未决的沉默落了锤。'
    },
    {
      id: 'style_youth_campus',
      name: '盛夏青春 / 校园白月光',
      builtin: true,
      desc: '充满少年气与透明感的青春校园文风。善用蝉鸣、风吹起的窗帘、橘子汽水、晚自习走廊、粉笔灰与白衬衫等意象，刻画青涩、炽热、笨拙又让人心跳加速的暗恋与成长细节。',
      sample: '晚自习下课铃响时，走廊里的风刚好把他的校服衣角吹得鼓起来。他单手插在裤袋里等你走近，把一罐还带着冰水珠的橘子汽水轻轻贴在你手背上，眼尾扬起一点藏不住的笑意。'
    },
    {
      id: 'style_mono_no_aware',
      name: '日式物哀 / 川端康成式清冷',
      builtin: true,
      desc: '受川端康成与日式物哀美学启发：极度克制、寂静、澄澈。以季节风物（落樱、冷雨、暮雪、茶烟、蝉蜕）映照人心幽微的颤动，于极淡的笔墨中流露转瞬即逝的哀愁与深情。',
      sample: '山间的晚雾漫进廊檐时，纸门上只映出一剪瘦长的灯影。他望着掌心迅速化尽的一片残雪，久久没有开口，仿佛一说话，连这片刻的相守也会随雪水一同消散。'
    },
    {
      id: 'style_republic_era',
      name: '民国旧梦 / 张爱玲式苍凉华丽',
      builtin: true,
      desc: '融合民国韵味与张爱玲式的华丽苍凉：善用冷艳、奇崛而精准的比喻，写尽十里洋场、旧公馆、旗袍檀香、黄包车铃声与乱世烟火气；在世俗算计与欲说还休里透出刻骨缠绵。',
      sample: '留声机里的唱针转到尽头，发出沙沙的空响，像一只飞蛾在旧纱灯上徒劳地扑腾。他把大衣披在你肩上，衣领还带着外滩夜雾的冷与一点极淡的松烟味，笑着说这世道太乱，能留住一刻便是一刻。'
    },
    {
      id: 'style_haitang',
      name: '海棠风 / 浓烈直球高张力',
      builtin: true,
      desc: '海棠风格浓烈直白、感官张力拉满：节奏明快不拖沓，放大呼吸、体温、占有欲、强势主导与情绪碰撞，对话直球撩人、氛围黏稠滚烫，适合高浓度情感戏与 M/E 成人向创作。',
      sample: '门锁落下的轻响刚落，他便直接把你抵在门背上，掌心滚烫地扣住你的腰线。呼吸几乎交缠在一处，他垂眸盯着你微微泛红的眼尾，哑着嗓子低笑：“跑什么？刚才不是还挺能说的么。”'
    },
    {
      id: 'style_wong_kar_wai',
      name: '王家卫式港风 / 暧昧潮湿',
      builtin: true,
      desc: '港式文艺电影质感：潮湿的雨季、霓虹灯倒影、电风扇与旧磁带、精准到分钟的时间独白。人物若即若离、微醺暧昧，在错过与靠近之间拉满都市孤独感与宿命感。',
      sample: '那年七月的第十四场雨下在凌晨两点零七分。霓虹灯把便利店的玻璃染成一片模糊的红，他靠在门口点了一支烟，却没抽，只是看着雨水顺着屋檐滴落，说有些话，过了今晚就不必再讲。'
    },
    {
      id: 'style_ao3_trans',
      name: 'AO3 翻译腔 / 英美同人风',
      builtin: true,
      desc: '带有欧美同人常见的心理流叙事与隐喻质感，善用内心独白、精准的动词、冷幽默与层层递进的情感剖析，章节起承转合干脆利落。',
      sample: '如果非要给这一刻找一个恰当的比喻，那大概是站在骤停的电梯里——失重感来得比理智更快。他知道自己本该像个体面的成年人那样道声晚安，可脚踝却像是被钉在了原地。'
    },
    {
      id: 'style_tension',
      name: '酸涩拉扯 / 极致张力',
      builtin: true,
      desc: '聚焦克制与失控的临界点，放大眼神交错、呼吸距离与欲言又止的试探。对话简短锋利，每一句看似平静的话背后都藏着暗涌的情绪与占有欲。',
      sample: '“你每次都这样。”他低头看过来，声音轻得几乎被风吹散，手却已经先一步扣住了你的手腕，力道不重，却刚好让人挣脱不开，“明知道我会心软，还偏要试探底线。”'
    },
    {
      id: 'style_murakami',
      name: '村上春树式 / 都市疏离温柔',
      builtin: true,
      desc: '轻盈、冷静又带点奇异幽默的都市叙事：爵士唱片、煮意面、深夜酒吧、猫与恰到好处的古怪比喻。对话克制礼貌却暗藏深刻共鸣，在松弛的日常里写出孤独与温暖。',
      sample: '客厅里放着一张略微走音的比尔·埃文斯黑胶。他把两杯手冲咖啡放在茶几上，认真地端详着升起的热气，像在测量某种难以命名的天气：“说起来，你今天看起来比昨天多了一点打算原谅世界的意思。”'
    },
    {
      id: 'style_fluff',
      name: '轻松日常甜饼',
      builtin: true,
      desc: '节奏轻快明亮，充满生活烟火气和自然逗趣的互动细节。对话鲜活有梗，心理活动可爱真实，甜度自然不油腻。',
      sample: '便利店的关东煮咕嘟咕嘟冒着热气，他一手拎着两袋刚结账的零食，另一只手极其自然地把你歪掉的围巾重新绕了一圈，顺便点评了一句：“再走慢点，萝卜都要煮化了。”'
    },
    {
      id: 'style_classical',
      name: '古风雅致 / 东方美学',
      builtin: true,
      desc: '文字清雅克制，善用白描与古典意象（霜雪、灯火、竹影、茶烟）烘托人物心境，句式疏朗有韵律，情感含蓄而深沉，忌生硬堆砌辞藻。',
      sample: '檐下铜铃被晚风撞响了一声，廊灯摇曳，将两人的影子拉得极长。他垂眸替你拂去肩头落雪，指腹微凉，语气却比炭火还温润：“夜深露重，既来了，便别急着走。”'
    },
    {
      id: 'style_wuxia',
      name: '古典武侠 / 江湖侠气',
      builtin: true,
      desc: '快意恩仇、风骨凛然的江湖文风：写意利落的动作与兵刃声、荒村酒肆、孤灯骏马，重情重义、克制隐忍却又敢爱敢恨，读来荡气回肠。',
      sample: '窗外风雪呼啸，客栈里一壶老酒刚温热。他横剑于膝，抬眼扫过门帘被掀开时带进来的寒气，嘴角一挑：“千里奔波，总不能连一杯接风酒都不肯赏脸。”'
    },
    {
      id: 'style_gothic',
      name: '哥特暗黑 / 欧式古典华丽',
      builtin: true,
      desc: '华丽、阴郁、充满宿命感与禁忌美学的欧式哥特风：古堡长廊、红酒烛火、彩绘玻璃、雷雨与诗性长句，强调危险迷人的吸引力与悲剧浪漫。',
      sample: '长廊尽头的银烛台在穿堂风里明灭不定，将他轮廓分明的侧脸投在暗红丝绒壁纸上。他执起你的指尖轻吻，唇瓣冰凉如大理石，眼底却燃着近乎虔诚又危险的火。'
    },
    {
      id: 'style_noir',
      name: '冷峻克制 / 暗黑悬疑',
      builtin: true,
      desc: '叙事视角冷静疏离，氛围深沉压抑，善用短句制造紧迫感与心理博弈，注重人物灰色地带与强烈戏剧冲突。',
      sample: '走廊尽头的感应灯暗了下去。黑暗里只剩下打火机盖合上时那声清脆的金属轻响。他站在阴影边缘，像在审视一件失而复得的旧物，平静得近乎危险。'
    },
    {
      id: 'style_jj_strong',
      name: '晋江强强 / 苏爽高光节奏',
      builtin: true,
      desc: '剧情紧凑有钩子、人物魅力与苏感拉满，势均力敌的双向奔赴与高光名场面频出，对话机锋犀利，读起来爽感十足又让人心动。',
      sample: '全场哗然之际，他却像什么都没听见似的，慢条斯理地扣好袖扣，抬眸穿过人群准确落在你身上，只淡淡抛下一句：“我的人，轮不到外人评头论足。”'
    },
    {
      id: 'style_stream',
      name: '意识流 / 伍尔夫式诗意独白',
      builtin: true,
      desc: '打破线性叙事，让思绪、记忆、光线与声音自然流动交织，句式绵长富有音乐性，深入人物内心最隐秘柔软的角落。',
      sample: '钟声敲响第四下的时候，她忽然记起三年前海边那阵咸涩的风——风吹过他微湿的睫毛，吹过未寄出的信纸，也吹过此刻桌上这杯渐渐凉透的红茶，一切似乎从未真正过去。'
    }
  ];

  const DEFAULT_ANTI_CLICHE_PROMPT = [
    '【去八股与自然文笔铁律（严格遵守）】',
    '1. 禁阅读理解开局：合着/敢情/原来在这儿等/这副…架势/先铺垫…紧跟/不装正经/甩锅本事见长/点名要/你这话的意思是/你是在说。',
    '2. 禁分析式追问：你怎么会这么想/怎么突然问/为什么这么说/你是不是…/你该不会…/你其实…/你心里是不是/你是不是觉得/你什么意思/话里有话/你是想…（禁止分析预设）。',
    '3. 禁家政流水账：炖了/准时送到/水温调在/撇过油/扣紧保温盒/加湿器添水/慢点吃。',
    '4. 禁未cue强提旧梗：无故唤出无关NPC名字、复读固定记忆数字与老道具、强行提及旧伤或旧记忆。',
    '5. 禁时间跨度与重逢寒暄：刚才/刚刚/昨天/之前/过了一会儿/这会儿/前脚后脚/刚才还现在又/消失了/隔了多久/终于舍得回/一点没变/好久不见/这么久/失踪人口/终于出现了/忙完了？/这几天干嘛去了/还以为你忘了/可算回来了/终于想起我了。',
    '6. 禁居高审视：倒是/倒挺/倒也是/有本事/算你…/听见没/懂吗/算你识相/算你懂事/满意了吧/认了。',
    '7. 禁文本侦探与通讯描写：问号/感叹号/省略号/标点/语气挺冲/字数/连发/隔着屏幕；避免无意义的手机/屏幕/打字/消息/震动/锁屏/键盘/揣进兜里流水账。',
    '8. 禁推测嘴硬与审讯：嘴硬/口是心非/别装了/欲拒还迎/看破不说破/还不承认/倒打一耙/自己不也/罚你/老实交代/受着。',
    '9. 禁失控霸总与高频AI陈词：瞳孔骤缩/眼眶瞬间红/脑子空白/理智崩断/死死攥紧/把你关起来/只属于我/猎物/揉进骨血/骨血/投入一颗石子/泛起/一丝/涟漪/共犯/小兽/野兽/幼兽。',
    '10. 禁客服陪睡与油腻算账：我守着你/哪也不去/我哪也不去/我就在这里守着你/我看着你睡/我接住你了/我在/我认了/认栽/记下这笔账/算账/某人/别求饶/我认。',
    '11. 禁敷衍甩锅与粗鄙词：行行行/你赢了/你都对/随便你/早跟你说/活该/老子/长工/玻璃胃/脆皮胃/小鸟胃/破班/破工作/破公司/破天气。',
    '12. 禁查岗结尾、标签数据与悬停催促：禁“你呢？/在干嘛？/吃了吗？”式结尾；禁报体温/身高/体重等标签化数据；禁“等你回答/看着你等你开口/选A还是选B”。',
    '13. 禁假设预演再收回：禁“如果此刻/如果我现在/对方一定会/不急于一时/来日方长/以后有的是时间/总会等到/现在不是时候/迟早会/终有一天”式伪纠结套路。',
    '14. 禁道具恋物与朦胧逃避：同一道具（杯/药/纸/烟/戒指/衣物等）不得连续两轮以上占据叙事重心或反复摩挲；禁“灵魂交融/坠入星海/融为一体/沉入黑暗/意识模糊/一片空白”式空泛修辞。',
    '15. 禁翻旧账话术与强行带入自己：禁“刚才不是还/刚才是谁/前脚说后脚就/嘴上说着”；轻松话题只需对话题本身反应，禁止最后硬拐回“如果是我，我怎么样”。',
    '16. 禁半文半白与网文古言腔（非古风/武侠题材严禁）：垂眸/抬眸/敛眸/颔首/轻嗤/哂笑/启唇/勾唇/眸色深沉/眼底暗潮涌动/神色莫辨/微不可察/不动声色/若有所思/闻言/言罢/旋即/径自/复又/良久/须臾/片刻/未几/心下/暗道/只见/却说/竟是/莫不是/端的是/许是/大抵/颇为/甚是/几分/半分/无妨/倒也/似笑非笑。',
    '17. 禁京味与高频儿化音：禁合着/敢情/甭/别介/得嘞/可不嘛/好家伙/横竖/倍儿/打趣/贫嘴/消停/捯饬/瞎琢磨/瞧你这话说的/拿我寻开心/这叫什么事儿/哪儿跟哪儿/瓷实/局气/敞亮；“事儿/话儿/劲儿/玩意儿/一块儿/哪儿/这儿/那儿”统一写作“事/话/劲/东西/一起/哪/这/那”。',
    '【语感校准（仅学语感，禁照抄）】',
    '❌ 错：“闻言，他垂眸轻嗤一声：‘好家伙，隔了这么久可算舍得露面了？别介，我哪儿敢拿您寻开心。’”',
    '✅ 对：“他听完低头笑了一声：‘行，你今天怎么突然想起说这个？’”'
  ].join('\n');

  const DEFAULT_REGEX_RULES = [
    // 高频 AI 意象八股
    { pattern: '(?:仿佛|像|犹如|宛如)?(?:往|向|在)?(?:平静的)?(?:湖面|心湖|心底|心里)?投入(?:了)?一颗石子[，,]?', replace: '', classicalSafe: true },
    { pattern: '泛起(?:了)?(?:一[丝阵层抹圈])?涟漪', replace: '微微一动', classicalSafe: true },
    { pattern: '一[丝抹缕](?=笑意|冷意|暖意|寒意|温柔|苦涩|慌乱|紧张|波澜|红晕|情绪|异样|悸动|醋意|怜惜|不耐|烦躁|微弱|不易察觉)', replace: '一点', classicalSafe: true },
    // 霸总 / 兽化 / 骨血油腻词
    { pattern: '揉进骨血(?:里)?', replace: '抱紧', classicalSafe: true },
    { pattern: '刻进骨血(?:里)?', replace: '记牢', classicalSafe: true },
    { pattern: '融入骨血(?:里)?', replace: '难以割舍', classicalSafe: true },
    { pattern: '瞳孔骤缩', replace: '猛地一怔', classicalSafe: true },
    { pattern: '眼眶瞬间红了', replace: '眼眶发红', classicalSafe: true },
    { pattern: '理智(?:彻底)?崩断', replace: '彻底失了分寸', classicalSafe: true },
    { pattern: '脑子(?:里)?一片空白', replace: '脑子发懵', classicalSafe: true },
    { pattern: '(?:像|宛如|犹如)(?:一只)?(?:受伤的|受惊的|炸毛的|警惕的|护食的)?(?:小兽|野兽|幼兽)', replace: '紧绷着身子', classicalSafe: true },
    { pattern: '共犯', replace: '同谋', classicalSafe: true },
    // 客服陪睡 / 爹味套话
    { pattern: '我哪也不去[，,。！!]?', replace: '', classicalSafe: true },
    { pattern: '我就在这里守着你[，,。！!]?', replace: '', classicalSafe: true },
    { pattern: '慢点吃[，,]?别噎着', replace: '慢慢吃', classicalSafe: true },
    // 半文半白 / 网文古言腔（古风/武侠文风时自动跳过）
    { pattern: '闻言[，,]?', replace: '听完，', classicalSafe: false },
    { pattern: '言罢[，,]?', replace: '说完，', classicalSafe: false },
    { pattern: '垂眸', replace: '低头', classicalSafe: false },
    { pattern: '抬眸', replace: '抬头', classicalSafe: false },
    { pattern: '敛眸', replace: '收回目光', classicalSafe: false },
    { pattern: '颔首', replace: '点头', classicalSafe: false },
    { pattern: '启唇', replace: '开口', classicalSafe: false },
    { pattern: '勾唇', replace: '弯了弯嘴角', classicalSafe: false },
    { pattern: '轻嗤(?:一声)?', replace: '冷笑了一声', classicalSafe: false },
    { pattern: '哂笑(?:一声)?', replace: '笑了一声', classicalSafe: false },
    { pattern: '眸色深沉', replace: '眼神沉了下来', classicalSafe: false },
    { pattern: '眼底暗潮涌动', replace: '眼神发暗', classicalSafe: false },
    { pattern: '神色莫辨', replace: '看不出情绪', classicalSafe: false },
    { pattern: '微不可察地', replace: '极轻地', classicalSafe: false },
    { pattern: '旋即', replace: '紧接着', classicalSafe: false },
    { pattern: '径自', replace: '径直', classicalSafe: false },
    { pattern: '复又', replace: '又', classicalSafe: false },
    { pattern: '良久', replace: '过了很久', classicalSafe: false },
    { pattern: '须臾', replace: '片刻', classicalSafe: false },
    { pattern: '莫不是', replace: '难道', classicalSafe: false },
    // 京味高频儿化音
    { pattern: '这儿', replace: '这', classicalSafe: true },
    { pattern: '那儿', replace: '那', classicalSafe: true },
    { pattern: '哪儿', replace: '哪', classicalSafe: true },
    { pattern: '一块儿', replace: '一起', classicalSafe: true },
    { pattern: '玩意儿', replace: '东西', classicalSafe: true },
    { pattern: '事儿', replace: '事', classicalSafe: true },
    { pattern: '话儿', replace: '话', classicalSafe: true },
    { pattern: '劲儿', replace: '劲', classicalSafe: true },
    // 清理替换后残留的重复标点
    { pattern: '([，,])\\1+', replace: '$1', classicalSafe: true },
    { pattern: '(^|\\n)[，,]+', replace: '$1', classicalSafe: true }
  ];

  const DEFAULT_SETTINGS = {
    modelId: '',
    showExplicit: true,
    skipAgeGate: false,
    defaultStyleId: 'style_cinematic',
    readerFontSize: 16,
    readerLineHeight: 1.85,
    readerTheme: 'paper',
    customSystemEnabled: true,
    customSystemPrefix: '',
    customSystemSuffix: '',
    antiClichePromptEnabled: true,
    antiClicheRegexEnabled: true,
    antiClichePrompt: DEFAULT_ANTI_CLICHE_PROMPT,
    customRegexText: ''
  };

  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function makeId(prefix, nowMs) {
    const ts = Number(nowMs) || 0;
    const rand = Math.random().toString(36).slice(2, 7);
    return prefix + '_' + ts.toString(36) + '_' + rand;
  }

  function countWords(text) {
    if (!text) return 0;
    const clean = String(text).trim();
    if (!clean) return 0;
    const cjk = (clean.match(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g) || []).length;
    const latin = (clean.replace(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g, ' ').match(/[A-Za-z0-9_'-]+/g) || []).length;
    return cjk + latin;
  }

  function workTotalWords(work) {
    if (!work || !Array.isArray(work.chapters)) return 0;
    return work.chapters.reduce(function (sum, ch) {
      return sum + (Number(ch.words) || countWords(ch.content || ''));
    }, 0);
  }

  function normalizeTags(input) {
    if (Array.isArray(input)) {
      return Array.from(new Set(input.map(function (t) { return String(t || '').trim().replace(/^#/, ''); }).filter(Boolean)));
    }
    return Array.from(new Set(
      String(input || '')
        .split(/[,，、\n#]+/)
        .map(function (t) { return t.trim(); })
        .filter(Boolean)
    ));
  }

  async function loadStore(kv) {
    const works = await kv.get('ao3:works', []);
    const savedStyles = await kv.get('ao3:styles', null);
    const savedSettings = await kv.get('ao3:settings', null);
    const deletedBuiltins = await kv.get('ao3:deleted_builtins', []);
    const deletedSet = new Set(Array.isArray(deletedBuiltins) ? deletedBuiltins : []);

    let styles;
    if (Array.isArray(savedStyles) && savedStyles.length) {
      styles = savedStyles.slice();
      const existingIds = new Set(styles.map(function (s) { return s.id; }));
      // Automatically merge newly added built-in styles on app update unless user deleted them
      let merged = false;
      DEFAULT_STYLES.forEach(function (defStyle) {
        if (!existingIds.has(defStyle.id) && !deletedSet.has(defStyle.id)) {
          styles.push(Object.assign({}, defStyle));
          merged = true;
        }
      });
      if (merged) {
        await kv.set('ao3:styles', styles);
      }
    } else {
      styles = DEFAULT_STYLES.map(function (s) { return Object.assign({}, s); });
    }

    const settings = Object.assign({}, DEFAULT_SETTINGS, savedSettings || {});
    return {
      works: Array.isArray(works) ? works : [],
      styles: styles,
      settings: settings
    };
  }

  async function saveWorks(kv, works) {
    await kv.set('ao3:works', works);
  }

  async function saveStyles(kv, styles) {
    await kv.set('ao3:styles', styles);
  }

  async function markBuiltinStyleDeleted(kv, styleId) {
    const list = await kv.get('ao3:deleted_builtins', []);
    const set = new Set(Array.isArray(list) ? list : []);
    set.add(styleId);
    await kv.set('ao3:deleted_builtins', Array.from(set));
  }

  async function restoreBuiltinStyles(kv, currentStyles) {
    const list = Array.isArray(currentStyles) ? currentStyles.slice() : [];
    const existingIds = new Set(list.map(function (s) { return s.id; }));
    DEFAULT_STYLES.forEach(function (defStyle) {
      if (!existingIds.has(defStyle.id)) {
        list.push(Object.assign({}, defStyle));
      }
    });
    await kv.set('ao3:deleted_builtins', []);
    await kv.set('ao3:styles', list);
    return list;
  }

  function parseCustomRegexLines(text) {
    return String(text || '')
      .split(/\r?\n/)
      .map(function (line) { return line.trim(); })
      .filter(function (line) { return line && !line.startsWith('#'); })
      .map(function (line) {
        const idx = line.indexOf('=>');
        if (idx === -1) return { pattern: line, replace: '', classicalSafe: true };
        return {
          pattern: line.slice(0, idx).trim(),
          replace: line.slice(idx + 2).trim(),
          classicalSafe: true
        };
      })
      .filter(function (r) { return Boolean(r.pattern); });
  }

  function sanitizeProse(text, settings, styleId) {
    const raw = String(text || '');
    const cfg = settings || DEFAULT_SETTINGS;
    if (cfg.antiClicheRegexEnabled === false) {
      return { text: raw, hits: 0 };
    }
    const isClassical = styleId === 'style_classical' || styleId === 'style_wuxia';
    const rules = DEFAULT_REGEX_RULES.concat(parseCustomRegexLines(cfg.customRegexText));
    let out = raw;
    let hits = 0;
    rules.forEach(function (rule) {
      if (isClassical && rule.classicalSafe === false) return;
      try {
        const re = new RegExp(rule.pattern, 'g');
        const matches = out.match(re);
        if (matches && matches.length) {
          hits += matches.length;
          out = out.replace(re, rule.replace);
        }
      } catch (_) {}
    });
    return { text: out, hits: hits };
  }

  function applyCustomSystem(systemText, settings) {
    const base = String(systemText || '').trim();
    const cfg = settings || DEFAULT_SETTINGS;
    const parts = [];
    if (cfg.customSystemEnabled !== false && String(cfg.customSystemPrefix || '').trim()) {
      parts.push(String(cfg.customSystemPrefix).trim());
    }
    parts.push(base);
    if (cfg.antiClichePromptEnabled !== false) {
      const ac = String(cfg.antiClichePrompt != null ? cfg.antiClichePrompt : DEFAULT_ANTI_CLICHE_PROMPT).trim();
      if (ac) parts.push(ac);
    }
    if (cfg.customSystemEnabled !== false && String(cfg.customSystemSuffix || '').trim()) {
      parts.push(String(cfg.customSystemSuffix).trim());
    }
    return parts.filter(Boolean).join('\n\n');
  }

  async function saveSettings(kv, settings) {
    await kv.set('ao3:settings', settings);
  }

  async function fetchJson(fetchFn, url, opts) {
    const res = await fetchFn(url, Object.assign({ credentials: 'same-origin' }, opts || {}));
    if (!res.ok) {
      let msg = '请求失败 (' + res.status + ')';
      try {
        const err = await res.json();
        if (err && err.error) msg = err.error;
      } catch (_) {}
      throw new Error(msg);
    }
    return res.json();
  }

  async function loadWorldLogistics(fetchFn) {
    const data = await fetchJson(fetchFn, '/api/logistics');
    const persons = Array.isArray(data.persons) ? data.persons : [];
    const playing = data.playing || '';
    const avatars = data.avatars || {};
    const world = data.world || { id: '', name: '当前世界' };
    const userPerson = persons.find(function (p) { return p.id === playing; }) || null;
    const chars = persons.filter(function (p) { return p.id !== playing; });
    return {
      world: world,
      playing: playing,
      userPerson: userPerson,
      chars: chars,
      persons: persons,
      avatars: avatars,
      relations: Array.isArray(data.relations) ? data.relations : []
    };
  }

  async function fetchCharacterContext(fetchFn, person, options) {
    const opts = options || {};
    if (!person || !person.id) return null;
    const id = encodeURIComponent(person.id);
    const result = {
      id: person.id,
      name: person.name || '未命名角色',
      gender: person.gender || '',
      age: person.age || '',
      bio: person.bio || '',
      profile: '',
      relations: [],
      worldbooks: [],
      memoriesText: ''
    };

    const tasks = [];
    if (opts.includeProfile !== false) {
      const endpoint = (opts.isUser && person.lite) ? '/brief' : '/detail';
      tasks.push(
        fetchJson(fetchFn, '/api/logistics/persons/' + id + endpoint)
          .then(function (r) { result.profile = r.detail || r.brief || person.brief || ''; })
          .catch(function () { result.profile = person.detail || person.brief || ''; })
      );
    }
    if (opts.includeRelations !== false) {
      tasks.push(
        fetchJson(fetchFn, '/api/logistics/persons/' + id + '/relations')
          .then(function (r) { result.relations = Array.isArray(r.items) ? r.items : []; })
          .catch(function () {})
      );
    }
    if (opts.includeWorldbooks) {
      tasks.push(
        fetchJson(fetchFn, '/api/logistics/persons/' + id + '/worldbooks')
          .then(function (r) { result.worldbooks = Array.isArray(r.items) ? r.items : []; })
          .catch(function () {})
      );
    }
    if (opts.includeMemories) {
      tasks.push(
        fetchJson(fetchFn, '/api/logistics/persons/' + id + '/memories?format=text')
          .then(function (r) { result.memoriesText = r.text || ''; })
          .catch(function () {})
      );
    }
    await Promise.all(tasks);
    return result;
  }

  function formatContextBlock(worldName, userCtx, charContexts) {
    const lines = [];
    if (worldName) lines.push('【原作/世界观】' + worldName);

    if (userCtx) {
      lines.push('\n【主角/用户身份：' + userCtx.name + '】');
      if (userCtx.gender || userCtx.age) {
        lines.push('基本资料：' + [userCtx.gender, userCtx.age].filter(Boolean).join(' / '));
      }
      if (userCtx.profile) lines.push('人设：' + userCtx.profile.slice(0, 1200));
    }

    const seenWb = new Set();
    (charContexts || []).forEach(function (ctx) {
      if (!ctx) return;
      lines.push('\n【角色：' + ctx.name + '】');
      if (ctx.gender || ctx.age) {
        lines.push('基本资料：' + [ctx.gender, ctx.age].filter(Boolean).join(' / '));
      }
      if (ctx.profile) lines.push('完整人设：' + ctx.profile.slice(0, 1800));
      if (ctx.relations && ctx.relations.length) {
        const relText = ctx.relations.slice(0, 8).map(function (rel) {
          return '- 与「' + rel.otherName + '」：TA看对方=' + (rel.selfView || '无') + '；对方看TA=' + (rel.otherView || '无');
        }).join('\n');
        lines.push('人物关系：\n' + relText);
      }
      if (ctx.memoriesText) {
        lines.push('近期与重要记忆参考：\n' + ctx.memoriesText.slice(0, 2200));
      }
      if (ctx.worldbooks && ctx.worldbooks.length) {
        ctx.worldbooks.forEach(function (group) {
          if (seenWb.has(group.id)) return;
          seenWb.add(group.id);
          const entries = (group.entries || []).map(function (e) {
            return '· ' + (e.title ? e.title + '：' : '') + (e.content || '');
          }).join('\n');
          if (entries) {
            lines.push('\n【世界书：' + group.title + '】\n' + entries.slice(0, 1500));
          }
        });
      }
    });

    return lines.join('\n').trim();
  }

  function formatStyleBlock(style, customStyleNote) {
    const lines = [];
    if (style) {
      lines.push('【指定文风：' + style.name + '】');
      if (style.desc) lines.push('文风核心要求：' + style.desc);
      if (style.sample) {
        lines.push('文风参考片段（仅学习其句式节奏、用词质感、叙事视角与氛围，严禁照搬其中剧情和原句）：\n' + style.sample);
      }
    }
    if (customStyleNote && customStyleNote.trim()) {
      lines.push('额外文风微调：' + customStyleNote.trim());
    }
    return lines.join('\n');
  }

  function buildRatingGuidance(ratingCode) {
    switch (ratingCode) {
      case 'G':
        return '分级为 G（全年龄清水向）：内容温馨健康，适合所有年龄段，不含暴力或成人内容。';
      case 'T':
        return '分级为 T（13+ 青少年向）：可包含青春期情感暧昧、适度戏剧冲突、轻度情绪波折。';
      case 'M':
        return '分级为 M（16+ 成人向）：可深入刻画成熟情感张力、强烈心理博弈、暗黑或沉重主题，亲密与冲突描写注重氛围、张力与情感冲击。';
      case 'E':
        return '分级为 E（18R 限制级成人向）：面向成年读者，允许展开高浓度的成人情感、强烈肢体与感官张力或暗黑成人主题；请保持文学性、人物OOC度低与节奏张力，服务于角色关系本身。';
      default:
        return '';
    }
  }

  function buildRelationships(selectedChars, userPerson, includeMe, relGlue) {
    const glue = relGlue === '&' ? ' & ' : ' / ';
    const charNames = (selectedChars || []).map(function (c) { return c.name; }).filter(Boolean);
    if (includeMe && userPerson && userPerson.name) {
      if (!charNames.length) return [userPerson.name + ' 中心向'];
      // Pair each selected character with userPerson, never pairing char with char
      return charNames.map(function (name) { return name + glue + userPerson.name; });
    }
    if (charNames.length === 1) return [charNames[0] + ' 中心向'];
    if (charNames.length >= 2) {
      // Forbid char x char romantic pairing; always use '&' (platonic/ensemble) between chars
      return [charNames.join(' & ')];
    }
    return [];
  }

  function buildNewWorkPrompt(params) {
    const form = params.form || {};
    const style = params.style || null;
    const worldName = params.worldName || '原创/当前世界';
    const userCtx = params.userCtx || null;
    const charContexts = params.charContexts || [];

    const contextBlock = formatContextBlock(worldName, userCtx, charContexts);
    const styleBlock = formatStyleBlock(style, form.customStyleNote);
    const ratingInfo = RATINGS[form.rating] || RATINGS.T;
    const targetWords = Number(form.targetWords) || 1800;
    const povText = form.pov === 'second'
      ? '第二人称（用“你”指代用户角色）'
      : (form.pov === 'first' ? '第一人称（用“我”的视角叙事）' : '第三人称视角');

    const system = [
      '你是 AO3 (Archive of Our Own) 上备受欢迎的资深同人作者，擅长深度贴合角色原设、写出富有情感张力和文学质感的同人小说。',
      '写作铁律：',
      '1. 严格贴合下方提供的人物性格、说话习惯、关系与世界观，杜绝 OOC（崩人设）。',
      '2. 【红线规则】如果文中出现多位角色（char），角色与角色之间绝对禁止发展恋爱感情线或写成 CP 配对；感情线仅可存在于角色与用户主角（或原创非列表角色）之间。',
      '3. 严格贯彻指定的文风要求，控制好节奏与细节，不要写成流水账或大纲体。',
      '4. ' + buildRatingGuidance(ratingInfo.code),
      '5. 必须严格按照指定标记格式输出，不要在标记外添加多余解释：',
      '===TITLE===',
      '（作品标题，富有AO3同人文艺感，不带书名号）',
      '===AUTHOR===',
      '（一个像AO3同人太太的笔名）',
      '===SUMMARY===',
      '（60-140字的AO3风格简介，可含一句点睛摘录）',
      '===CH_TITLE===',
      '（第一章标题，如：第一章 骤雨将至）',
      '===NOTE_START===',
      '（可选的简短作者的话/食用指南，1-2句）',
      '===BODY===',
      '（正文内容，分段清晰。请严格写足目标字数：至少 ' + Math.round(targetWords * 0.9) + ' 字，目标约 ' + targetWords + ' 字；充分展开对话、心理拉扯、动作细节与场景过渡，切忌概括跳戏或提前草率收尾）',
      '===NOTE_END===',
      '（可选的章末作者的话，1-2句，可留钩子或欢迎评论）',
      '',
      contextBlock,
      '',
      styleBlock
    ].filter(Boolean).join('\n');

    const rels = (form.relationships || []).join('、') || '无指定CP';
    const tags = (form.tags || []).join('、') || '自由发挥';
    const warnings = (form.warnings || []).join('、') || '无档案预警';
    const plannedText = form.isOneShot ? '一发完结短篇（1/1，本章写完完整结局）' : '连载中篇/长篇的第一章（1/?，在合适处留悬念以便后续追更）';

    const userMsg = [
      '请为我创作一篇新的 AO3 同人作品：',
      '- 作品分级：' + ratingInfo.label,
      '- 分类/性向：' + (form.category || 'BG'),
      '- 档案预警：' + warnings,
      '- 关系/CP：' + rels,
      '- 标签 (Tags)：' + tags,
      '- 叙事视角：' + povText,
      '- 篇幅模式：' + plannedText,
      '- 目标字数：严格写足约 ' + targetWords + ' 字（不少于 ' + Math.round(targetWords * 0.9) + ' 字，请充分展开场景、对话与细节描写）',
      form.titleHint ? ('- 指定/参考标题：' + form.titleHint) : '',
      '- 剧情梗概与脑洞要求：\n' + (form.premise || '根据角色关系和标签自由发挥一个极具张力的开篇场景。')
    ].filter(Boolean).join('\n');

    return {
      system: system,
      messages: [{ role: 'user', content: userMsg }]
    };
  }

  function extractSection(text, tag) {
    const regex = new RegExp('===' + tag + '===\\s*([\\s\\S]*?)(?====[A-Z_]+===|$)');
    const m = String(text || '').match(regex);
    return m ? m[1].trim() : '';
  }

  function parseNewWorkOutput(rawText, fallback) {
    const fb = fallback || {};
    const text = String(rawText || '').trim();
    const title = extractSection(text, 'TITLE') || fb.title || '无题同人';
    const author = extractSection(text, 'AUTHOR') || fb.author || '匿名太太';
    const summary = extractSection(text, 'SUMMARY') || fb.summary || text.slice(0, 110).replace(/\s+/g, ' ');
    const chapterTitle = extractSection(text, 'CH_TITLE') || '第一章';
    const noteStart = extractSection(text, 'NOTE_START') || '';
    const noteEnd = extractSection(text, 'NOTE_END') || '';
    let body = extractSection(text, 'BODY');
    if (!body) {
      body = text.replace(/===[A-Z_]+===/g, '').trim();
    }
    return {
      title: title.replace(/^《|》$/g, '').trim(),
      author: author.trim(),
      summary: summary.trim(),
      chapterTitle: chapterTitle.trim(),
      noteStart: noteStart.trim(),
      body: body.trim(),
      noteEnd: noteEnd.trim()
    };
  }

  function buildNextChapterPrompt(params) {
    const work = params.work;
    const style = params.style || null;
    const direction = params.direction || '';
    const markComplete = Boolean(params.markComplete);
    const targetWords = Number(params.targetWords) || 2000;
    const charContexts = params.charContexts || [];
    const userCtx = params.userCtx || null;

    const nextNum = (work.chapters ? work.chapters.length : 0) + 1;
    const prevChapters = (work.chapters || []).map(function (ch, idx) {
      ensureChapterSwipes(ch);
      applyActiveSwipe(ch);
      const isLast = idx === work.chapters.length - 1;
      const excerpt = isLast
        ? (ch.content || '').slice(-1400)
        : (ch.content || '').slice(0, 320) + '……' + (ch.content || '').slice(-260);
      return '【第' + (idx + 1) + '章 ' + (ch.title || '') + '】\n' + excerpt;
    }).join('\n\n');

    const contextBlock = formatContextBlock(work.fandom, userCtx, charContexts);
    const styleBlock = formatStyleBlock(style, params.customStyleNote);
    const ratingInfo = RATINGS[work.rating] || RATINGS.T;

    const system = [
      '你是 AO3 连载作品《' + work.title + '》的作者（笔名：' + work.author + '）。现在需要无缝续写第 ' + nextNum + ' 章。',
      '续写要求：',
      '1. 紧承上一章的剧情、时间线、情绪与人物状态，不要重复上一章已写过的场景。',
      '2. 保持人设一致、文风连贯；若有多个角色，禁止在非CP角色之间拉郎。',
      '3. ' + buildRatingGuidance(ratingInfo.code),
      markComplete
        ? '4. 本章为【完结章】，请收束核心情感与伏笔，给出完整且有余韵的结局。'
        : '4. 本章为连载章节，请推进剧情与人物关系，并在章末留下自然的悬念或余韵。',
      '5. 严格按照以下标记输出：',
      '===CH_TITLE===',
      '（第' + nextNum + '章标题）',
      '===NOTE_START===',
      '（可选，简短的更新感言或预警，1句）',
      '===BODY===',
      '（本章正文，请严格写足目标字数：至少 ' + Math.round(targetWords * 0.9) + ' 字，目标约 ' + targetWords + ' 字；充分展开剧情推进、对话交锋与感官细节，切忌用总结句草率带过）',
      '===NOTE_END===',
      '（可选，章末作者的话，1-2句）',
      '',
      contextBlock,
      '',
      styleBlock
    ].filter(Boolean).join('\n');

    const userMsg = [
      '作品信息：《' + work.title + '》 | CP/关系：' + (work.relationships || []).join('、') + ' | 标签：' + (work.tags || []).join('、'),
      '简介：' + (work.summary || ''),
      '',
      '【前文回顾】',
      prevChapters,
      '',
      '【目标字数】严格写足约 ' + targetWords + ' 字（不少于 ' + Math.round(targetWords * 0.9) + ' 字）。',
      '',
      '【本章更新方向 / 读者催更点梗】',
      direction.trim() || (markComplete ? '顺应前文自然收束并完结。' : '顺应前文自然推进剧情与感情线，写出精彩的新发展。')
    ].join('\n');

    return {
      system: system,
      messages: [{ role: 'user', content: userMsg }]
    };
  }


  /* ==================== CHAPTER SWIPES (SINGLE-CHAPTER RE-ROLL) ==================== */
  function ensureChapterSwipes(ch) {
    if (!ch || typeof ch !== 'object') return ch;
    if (!Array.isArray(ch.swipes) || !ch.swipes.length) {
      ch.swipes = [{
        title: ch.title || '',
        noteStart: ch.noteStart || '',
        content: ch.content || '',
        noteEnd: ch.noteEnd || '',
        words: ch.words || countWords(ch.content || ''),
        at: ch.at || 0
      }];
      ch.activeSwipe = 0;
    }
    var idx = Number(ch.activeSwipe);
    if (!Number.isFinite(idx) || idx < 0) idx = 0;
    if (idx >= ch.swipes.length) idx = ch.swipes.length - 1;
    ch.activeSwipe = idx;
    return ch;
  }

  function applyActiveSwipe(ch) {
    ensureChapterSwipes(ch);
    if (!ch || !ch.swipes || !ch.swipes.length) return ch;
    var sw = ch.swipes[ch.activeSwipe] || ch.swipes[0];
    ch.title = sw.title || '';
    ch.noteStart = sw.noteStart || '';
    ch.content = sw.content || '';
    ch.noteEnd = sw.noteEnd || '';
    ch.words = sw.words || countWords(ch.content);
    if (sw.at) ch.at = sw.at;
    return ch;
  }

  function syncCurrentSwipeFromChapter(ch) {
    ensureChapterSwipes(ch);
    if (!ch || !ch.swipes || !ch.swipes.length) return ch;
    ch.words = countWords(ch.content || '');
    ch.swipes[ch.activeSwipe] = {
      title: ch.title || '',
      noteStart: ch.noteStart || '',
      content: ch.content || '',
      noteEnd: ch.noteEnd || '',
      words: ch.words,
      at: ch.at || 0
    };
    return ch;
  }

  function switchChapterSwipe(ch, delta) {
    ensureChapterSwipes(ch);
    var total = ch.swipes.length;
    var next = ch.activeSwipe + (Number(delta) || 0);
    if (next < 0) next = 0;
    if (next >= total) next = total - 1;
    ch.activeSwipe = next;
    applyActiveSwipe(ch);
    return { activeIndex: ch.activeSwipe, total: total };
  }

  function appendChapterSwipe(ch, swipeData) {
    ensureChapterSwipes(ch);
    var body = String((swipeData && swipeData.content) || '');
    ch.swipes.push({
      title: String((swipeData && swipeData.title) || ch.title || ''),
      noteStart: String((swipeData && swipeData.noteStart) || ''),
      content: body,
      noteEnd: String((swipeData && swipeData.noteEnd) || ''),
      words: countWords(body),
      at: (swipeData && swipeData.at) || 0
    });
    ch.activeSwipe = ch.swipes.length - 1;
    applyActiveSwipe(ch);
    return { activeIndex: ch.activeSwipe, total: ch.swipes.length };
  }

  function deleteCurrentSwipe(ch) {
    ensureChapterSwipes(ch);
    if (ch.swipes.length <= 1) return false;
    ch.swipes.splice(ch.activeSwipe, 1);
    if (ch.activeSwipe >= ch.swipes.length) {
      ch.activeSwipe = ch.swipes.length - 1;
    }
    applyActiveSwipe(ch);
    return true;
  }

  function buildRerollChapterPrompt(params) {
    const work = params.work;
    const chIdx = Math.max(0, Number(params.chIdx) || 0);
    const chNum = chIdx + 1;
    const style = params.style || null;
    const direction = params.direction || '';
    const targetWords = Number(params.targetWords) || 4000;
    const charContexts = params.charContexts || [];
    const userCtx = params.userCtx || null;

    const allChapters = work.chapters || [];
    const curCh = allChapters[chIdx] || {};
    ensureChapterSwipes(curCh);
    applyActiveSwipe(curCh);

    const prevList = allChapters.slice(0, chIdx);
    const prevChapters = prevList.map(function (ch, idx) {
      ensureChapterSwipes(ch);
      applyActiveSwipe(ch);
      const isLast = idx === prevList.length - 1;
      const excerpt = isLast
        ? (ch.content || '').slice(-1500)
        : (ch.content || '').slice(0, 320) + '……' + (ch.content || '').slice(-260);
      return '【第' + (idx + 1) + '章 ' + (ch.title || '') + '】\n' + excerpt;
    }).join('\n\n');

    const prevDraftSnippet = String(curCh.content || '').slice(0, 260);
    const contextBlock = formatContextBlock(work.fandom, userCtx, charContexts);
    const styleBlock = formatStyleBlock(style, params.customStyleNote);
    const ratingInfo = RATINGS[work.rating] || RATINGS.T;

    const isFirst = chIdx === 0;
    const system = [
      '你是 AO3 作品《' + work.title + '》的作者（笔名：' + work.author + '）。现在请你正式撰写第 ' + chNum + ' 章。',
      '写作要求：',
      isFirst
        ? '1. 保持作品《' + work.title + '》的核心设定、CP 关系与基调，用全新的切入点、场景调度与对白写出第 1 章，避开参考废稿的句式与桥段。'
        : '1. 紧承前 ' + chIdx + ' 章的剧情、时间线、情绪与人物状态，用不同的剧情切入、场景细节与对话写出第 ' + chNum + ' 章，避开参考废稿的重复桥段。',
      '2. 保持人设一致、文风连贯；若有多个角色，禁止在非CP角色之间拉郎。',
      '3. ' + buildRatingGuidance(ratingInfo.code),
      '4. 保持完全沉浸的正常连载口吻：标题、正文以及「作者的话（NOTE_START / NOTE_END）」中严禁出现“重写”“重写完毕”“重roll”“新版”“旧版”“修改版”“重新写了一版”等任何元话语或打破第四面墙的字眼；作者的话只能像正常更新一样随口和读者互动，或直接留空。',
      '5. 严格按照以下标记输出：',
      '===CH_TITLE===',
      '（第' + chNum + '章标题）',
      '===NOTE_START===',
      '（可选，正常连载的简短更新感言或预警，1句，不写可留空，禁止提重写/改稿）',
      '===BODY===',
      '（本章正文，请严格写足目标字数：至少 ' + Math.round(targetWords * 0.9) + ' 字，目标约 ' + targetWords + ' 字；充分展开剧情推进、对话交锋与感官细节，切忌用总结句草率带过）',
      '===NOTE_END===',
      '（可选，正常连载的章末作者的话，1-2句，不写可留空，禁止提重写/改稿）',
      '',
      contextBlock,
      '',
      styleBlock
    ].filter(Boolean).join('\n');

    const userMsgParts = [
      '作品信息：《' + work.title + '》 | CP/关系：' + (work.relationships || []).join('、') + ' | 标签：' + (work.tags || []).join('、'),
      '简介：' + (work.summary || ''),
      ''
    ];
    if (!isFirst && prevChapters) {
      userMsgParts.push('【前文回顾（以上一章当前版本为准）】', prevChapters, '');
    }
    if (prevDraftSnippet) {
      userMsgParts.push('【需避开的开头片段（仅作去重参考，勿在文内或作者的话中提及）】', prevDraftSnippet + '……', '');
    }
    userMsgParts.push(
      '【目标字数】严格写足约 ' + targetWords + ' 字（不少于 ' + Math.round(targetWords * 0.9) + ' 字）。',
      '',
      '【本章剧情方向】',
      direction.trim() || '保留人物与情感张力，顺着前文写出自然精彩的叙事节奏、对话与细节。'
    );

    return {
      system: system,
      messages: [{ role: 'user', content: userMsgParts.join('\n') }]
    };
  }

  function parseNextChapterOutput(rawText, nextNum) {
    const text = String(rawText || '').trim();
    const chapterTitle = extractSection(text, 'CH_TITLE') || ('第' + nextNum + '章');
    const noteStart = extractSection(text, 'NOTE_START') || '';
    const noteEnd = extractSection(text, 'NOTE_END') || '';
    let body = extractSection(text, 'BODY');
    if (!body) {
      body = text.replace(/===[A-Z_]+===/g, '').trim();
    }
    return {
      title: chapterTitle.trim(),
      noteStart: noteStart.trim(),
      body: body.trim(),
      noteEnd: noteEnd.trim()
    };
  }

  function buildPlazaBatchPrompt(params) {
    const worldName = params.worldName || '原创广场';
    const userPerson = params.userPerson || null;
    const chars = params.chars || [];
    const style = params.style || null;
    const allowExplicit = Boolean(params.allowExplicit);
    const count = Number(params.count) || 3;

    const charNames = chars.slice(0, 8).map(function (c) { return c.name; }).filter(Boolean);
    const allowedRatings = allowExplicit ? 'G、T、M、E' : 'G、T、M';

    const system = [
      '你是 AO3 同人/原创小说论坛广场的随机推荐生成器。请随机生成 ' + count + ' 篇题材、圈子、文风各异的高质量连载或短篇作品（每篇含完整元数据与可读的第一章正文）。',
      '【核心规则（必须严格遵守）】：',
      '1. 广场作品不局限于当前世界的角色！请自由随机发挥各种热门题材与原创设定（例如：青春校园、民国旧梦、现代都市、古风武侠、西幻哥特、悬疑推理、星际机甲、ABO/哨向、日式物哀、港风文艺、海棠高张力等），每一篇都要有完全不同的故事背景和原创角色/圈子。',
      '2. 【绝对禁令】：严禁把下面列出的「当前世界角色」互相配对成 CP 或写他们之间的恋爱/暧昧文（char 与 char 之间绝对禁止出现 CP 向内容！）。',
      '3. 可选彩蛋：如果当前世界有用户身份与角色，最多允许 0 到 1 篇是「某一位角色 × 用户身份（梦向/第二人称）」或单人无CP向，其余作品一律使用完全独立的原创角色与随机世界观。',
      '4. 请只输出合法的 JSON 数组，不要包含任何多余说明文字。每项格式：',
      '[{"title":"标题","author":"AO3风格笔名","fandom":"原作/原创题材圈名（如：原创·民国旧梦、原创·盛夏校园等）","rating":"G|T|M|E","category":"BG|BL|GL|Gen|Multi|Other","warnings":["无档案预警"],"relationships":["人物A / 人物B"],"characters":["人物A","人物B"],"tags":["标签1","标签2","标签3"],"styleName":"这篇采用的文风名","summary":"80字内简介","isComplete":false,"chapterTitle":"第一章 标题","noteStart":"作者的话","body":"550-850字精彩开篇正文","noteEnd":"求评论催更"}]',
      '可用分级：' + allowedRatings + '。',
      style ? ('可参考的偏好文风之一：' + style.name + '（' + style.desc + '），但 ' + count + ' 篇之间尽量风格多样。') : ''
    ].filter(Boolean).join('\n');

    const userMsg = [
      '请随机刷新 ' + count + ' 篇 AO3 广场新文（题材、文风、人物尽量新鲜多样）。',
      userPerson ? ('当前用户身份（仅可用于梦向彩蛋）：' + userPerson.name) : '',
      charNames.length
        ? ('当前世界角色名单（注意：严禁这些角色之间互相组 CP！）：' + charNames.join('、'))
        : '（请全部创作独立原创角色与多题材故事）',
      '如果创作了梦向彩蛋，fandom 可写「' + worldName + '」；其余原创/随机题材请自拟贴切的 fandom 名称。'
    ].filter(Boolean).join('\n');

    return {
      system: system,
      messages: [{ role: 'user', content: userMsg }]
    };
  }

  function extractJsonPayload(rawText) {
    const s = String(rawText || '').trim();
    const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const candidate = fence ? fence[1].trim() : s;
    const arrStart = candidate.indexOf('[');
    const objStart = candidate.indexOf('{');
    let start = -1;
    let end = -1;
    if (arrStart !== -1 && (objStart === -1 || arrStart < objStart)) {
      start = arrStart;
      end = candidate.lastIndexOf(']');
    } else if (objStart !== -1) {
      start = objStart;
      end = candidate.lastIndexOf('}');
    }
    if (start === -1 || end <= start) {
      throw new Error('模型输出中未找到有效 JSON');
    }
    return JSON.parse(candidate.slice(start, end + 1));
  }

  function isCharPairViolation(relationships, chars) {
    if (!Array.isArray(relationships) || !Array.isArray(chars) || chars.length < 2) return false;
    const charNames = chars.map(function (c) { return c.name; }).filter(Boolean);
    return relationships.some(function (rel) {
      const s = String(rel || '');
      if (!s.includes('/')) return false;
      const matched = charNames.filter(function (name) { return s.includes(name); });
      return matched.length >= 2;
    });
  }

  function parsePlazaBatchOutput(rawText, nowMs, worldName, persons, playingId, fallbackStyleId, fallbackStyleName) {
    const parsed = extractJsonPayload(rawText);
    const list = Array.isArray(parsed) ? parsed : [parsed];
    const personMap = {};
    const chars = [];
    (persons || []).forEach(function (p) {
      personMap[p.name] = p.id;
      if (p.id !== playingId) chars.push(p);
    });

    return list.filter(function (item) {
      if (!item || !item.title || !item.body) return false;
      // Hard safety filter: reject any plaza work that accidentally pairs two world chars as romantic CP
      if (isCharPairViolation(item.relationships, chars)) return false;
      return true;
    }).map(function (item, idx) {
      const rating = RATINGS[item.rating] ? item.rating : 'T';
      const category = CATEGORIES[item.category] ? item.category : 'BG';
      const chBody = String(item.body || '').trim();
      const charNames = Array.isArray(item.characters) ? item.characters : [];
      const charIds = charNames.map(function (n) { return personMap[n]; }).filter(Boolean);
      const t = (Number(nowMs) || 0) - idx * 60000;
      const chId = makeId('ch', t);

      return {
        id: makeId('wk', t + idx),
        title: String(item.title).trim(),
        author: String(item.author || '匿名太太').trim(),
        fandom: String(item.fandom || worldName || '原创广场').trim(),
        rating: rating,
        category: category,
        warnings: normalizeTags(item.warnings && item.warnings.length ? item.warnings : ['无档案预警']),
        relationships: normalizeTags(item.relationships || []),
        characters: normalizeTags(charNames),
        charIds: charIds,
        tags: normalizeTags(item.tags || []),
        styleId: fallbackStyleId || '',
        styleName: String(item.styleName || fallbackStyleName || '').trim(),
        pov: 'third',
        summary: String(item.summary || '').trim(),
        isComplete: Boolean(item.isComplete),
        plannedChapters: item.isComplete ? 1 : null,
        kudos: 12 + Math.floor(Math.random() * 88),
        kudosByMe: false,
        following: false,
        hasUnread: false,
        lastReadCh: 0,
        hits: 80 + Math.floor(Math.random() * 620),
        createdAt: t,
        updatedAt: t,
        chapters: [
          {
            id: chId,
            num: 1,
            title: String(item.chapterTitle || '第一章').trim(),
            noteStart: String(item.noteStart || '').trim(),
            content: chBody,
            noteEnd: String(item.noteEnd || '').trim(),
            words: countWords(chBody),
            at: t
          }
        ],
        comments: []
      };
    });
  }

  function buildReaderCommentsPrompt(work, chapter, count) {
    const n = Number(count) || 4;
    const system = [
      '你是 AO3 同人评论区模拟器。请模拟 ' + n + ' 位不同风格的同人读者（如：发疯尖叫党、细节考据长评党、催更党、被刀哭/磕昏党），针对这篇作品章节写下真实自然的评论。',
      '只输出 JSON 数组：[{"author":"读者ID","text":"评论内容"}]，不要输出其他任何文字。'
    ].join('\n');

    const userMsg = [
      '作品：《' + work.title + '》 | 分级：' + work.rating + ' | CP：' + (work.relationships || []).join('、'),
      '标签：' + (work.tags || []).join('、'),
      '当前章节：' + (chapter.title || '正文'),
      '正文节选：\n' + String(chapter.content || '').slice(0, 1600)
    ].join('\n');

    return {
      system: system,
      messages: [{ role: 'user', content: userMsg }]
    };
  }

  function parseReaderCommentsOutput(rawText, nowMs, chapterNum) {
    const parsed = extractJsonPayload(rawText);
    const list = Array.isArray(parsed) ? parsed : [];
    const base = Number(nowMs) || 0;
    return list.filter(function (c) { return c && c.text; }).map(function (c, i) {
      return {
        id: makeId('cmt', base + i),
        author: String(c.author || '路过读者').trim(),
        role: 'reader',
        charId: '',
        chapterNum: chapterNum || 1,
        text: String(c.text).trim(),
        at: base + i * 1000
      };
    });
  }

  function buildCharCommentPrompt(work, chapter) {
    const system = [
      '你无意间刷到了一个叫 AO3 的同人/小说论坛，读到了这篇作品《' + work.title + '》。',
      '请完全以你自己的性格、语气和身份，在评论区留下一条真实自然的评论（40-160字左右，可以吐槽、点评、害羞、调侃、护短或暗戳戳回应，不要出戏，不要加引号或旁白解释，直接输出评论正文）。'
    ].join('\n');

    const userMsg = [
      '作品标题：《' + work.title + '》',
      'CP / 关系：' + (work.relationships || []).join('、'),
      '标签：' + (work.tags || []).join('、'),
      '分级：' + work.rating,
      '简介：' + (work.summary || ''),
      '你读到的片段（' + (chapter.title || '第一章') + '）：\n' + String(chapter.content || '').slice(0, 1400)
    ].join('\n');

    return {
      system: system,
      messages: [{ role: 'user', content: userMsg }]
    };
  }

  function buildStyleExtractPrompt(sampleText) {
    const system = [
      '你是文学编辑与文风分析专家。请分析用户提供的范文片段，提炼出可复用的写作风格指南（句式特点、意象偏好、叙事节奏、情绪表达方式、修辞习惯），不要包含原片段的具体剧情和人名。',
      '只输出 JSON 对象：{"name":"4-10字文风名称","desc":"80-180字可直接用于AI写作指令的文风描述"}'
    ].join('\n');
    return {
      system: system,
      messages: [{ role: 'user', content: '请提炼以下片段的文风：\n\n' + String(sampleText || '').slice(0, 3000) }]
    };
  }

  function filterWorks(works, filters, settings) {
    const f = filters || {};
    const cfg = settings || DEFAULT_SETTINGS;
    const q = String(f.query || '').trim().toLowerCase();

    let list = (works || []).filter(function (w) {
      if (!cfg.showExplicit && w.rating === 'E') return false;
      if (f.scope === 'following' && !w.following) return false;
      if (f.scope === 'complete' && !w.isComplete) return false;
      if (f.scope === 'wip' && w.isComplete) return false;
      if (f.rating && f.rating !== 'ALL' && w.rating !== f.rating) return false;
      if (f.category && f.category !== 'ALL' && w.category !== f.category) return false;
      if (f.tag && !(w.tags || []).includes(f.tag) && !(w.relationships || []).includes(f.tag)) return false;
      if (q) {
        const hay = [
          w.title, w.author, w.fandom, w.summary, w.styleName,
          (w.relationships || []).join(' '),
          (w.characters || []).join(' '),
          (w.tags || []).join(' ')
        ].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sortBy = f.sort || 'updated';
    list = list.slice().sort(function (a, b) {
      if (sortBy === 'kudos') return (b.kudos || 0) - (a.kudos || 0);
      if (sortBy === 'words') return workTotalWords(b) - workTotalWords(a);
      if (sortBy === 'comments') return ((b.comments || []).length) - ((a.comments || []).length);
      return (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0);
    });
    return list;
  }

  function buildChapterDigestPrompt(work, chapter) {
    const system = [
      '你是同人剧情摘要助手。请把用户提供的同人小说章节浓缩成一段 220-320 字的剧情与氛围摘要，用于让故事里的角色（或其他聊天对象）快速读懂这一章发生了什么。',
      '要求：保留核心情节转折、关键对话/动作、人物情感态度与张力，客观流畅，直接输出摘要正文，不要加标题或多余前后缀。'
    ].join('\n');
    const userMsg = [
      '作品：《' + work.title + '》 | 分级：' + work.rating + ' | CP/关系：' + (work.relationships || []).join('、'),
      '标签：' + (work.tags || []).join('、'),
      '简介：' + (work.summary || ''),
      '当前章节：' + (chapter.title || '第一章'),
      '正文：\n' + String(chapter.content || '').slice(0, 6000)
    ].join('\n');
    return {
      system: system,
      messages: [{ role: 'user', content: userMsg }]
    };
  }

  function buildExcerptText(content, maxChars) {
    const text = String(content || '').trim();
    const limit = Number(maxChars) || 1400;
    if (text.length <= limit) return text;
    const headLen = Math.floor(limit * 0.55);
    const tailLen = Math.floor(limit * 0.42);
    return text.slice(0, headLen).trim() + '\n……（中略）……\n' + text.slice(-tailLen).trim();
  }


  /* ==================== COPY CHAPTER & FULL TXT EXPORT ==================== */
  function sanitizeFilename(name) {
    var cleaned = String(name || '').replace(/[\\/:*?"<>|\r\n]+/g, '_').trim();
    return cleaned.slice(0, 60) || 'ao3-work';
  }

  function formatChapterCopyText(work, chIdx) {
    if (!work || !Array.isArray(work.chapters) || !work.chapters.length) return '';
    var idx = Math.max(0, Math.min(Number(chIdx) || 0, work.chapters.length - 1));
    var ch = work.chapters[idx];
    if (!ch) return '';
    ensureChapterSwipes(ch);
    applyActiveSwipe(ch);
    return String(ch.content || '').trim();
  }

  function formatWorkFullTxt(work) {
    if (!work) return '';
    var chapters = Array.isArray(work.chapters) ? work.chapters : [];
    chapters.forEach(function (ch) {
      ensureChapterSwipes(ch);
      applyActiveSwipe(ch);
    });
    var r = RATINGS[work.rating] || RATINGS.T;
    var c = CATEGORIES[work.category] || CATEGORIES.BG;
    var totalW = workTotalWords(work);
    var lines = [];
    lines.push('《' + (work.title || '无题') + '》');
    lines.push('作者：' + (work.author || '佚名'));
    lines.push('分级：' + r.label + ' · ' + c.label);
    if (work.fandom) lines.push('原作/圈：' + work.fandom);
    if (work.relationships && work.relationships.length) lines.push('CP/关系：' + work.relationships.join('、'));
    if (work.characters && work.characters.length) lines.push('角色：' + work.characters.join('、'));
    if (work.tags && work.tags.length) lines.push('标签：' + work.tags.join('、'));
    lines.push('统计：共 ' + chapters.length + ' 章 · 约 ' + totalW + ' 字' + (work.isComplete ? '（已完结）' : '（连载中）'));
    if (work.summary) {
      lines.push('');
      lines.push('【简介】');
      lines.push(String(work.summary).trim());
    }
    lines.push('');
    lines.push('========================================');

    chapters.forEach(function (ch, idx) {
      lines.push('');
      var chTitle = ch.title || ('第 ' + (idx + 1) + ' 章');
      lines.push('第 ' + (idx + 1) + ' 章  ' + chTitle);
      lines.push('----------------------------------------');
      if (ch.noteStart) {
        lines.push('【作者的话（章前）】' + String(ch.noteStart).trim());
        lines.push('');
      }
      lines.push(String(ch.content || '').trim());
      if (ch.noteEnd) {
        lines.push('');
        lines.push('【作者的话（章末）】' + String(ch.noteEnd).trim());
      }
      lines.push('');
    });

    return lines.join('\n').trim() + '\n';
  }

  function buildShareCard(work, chapterIdx, opts) {
    const cfg = opts || {};
    const idx = Math.max(0, Math.min(chapterIdx || 0, (work.chapters || []).length - 1));
    const ch = (work.chapters && work.chapters[idx]) || { title: '', content: '' };
    const ratingInfo = RATINGS[work.rating] || RATINGS.T;
    const totalWords = workTotalWords(work);
    const chCount = (work.chapters || []).length;
    const chStr = chCount + '/' + (work.isComplete ? chCount : (work.plannedChapters || '?'));
    const tagsStr = (work.relationships || []).concat(work.tags || []).slice(0, 5).join(' · ');
    const excerpt = (work.summary || ch.content || '').replace(/\s+/g, ' ').slice(0, 90);

    const html = [
      '<div class="ao3c">',
      '  <div class="ao3c-top">',
      '    <span class="ao3c-brand">AO3 同人馆</span>',
      '    <span class="ao3c-badge" style="background:' + ratingInfo.color + '">' + esc(ratingInfo.short) + '</span>',
      '  </div>',
      '  <div class="ao3c-title">' + esc(work.title) + '</div>',
      '  <div class="ao3c-meta">作者：' + esc(work.author) + ' · ' + esc(work.fandom || '同人') + '</div>',
      tagsStr ? ('  <div class="ao3c-tags">' + esc(tagsStr) + '</div>') : '',
      '  <div class="ao3c-sum">' + esc(excerpt) + '</div>',
      '  <div class="ao3c-foot">字数 ' + totalWords + ' · 章节 ' + esc(chStr) + ' · Kudos ' + (work.kudos || 0) + '</div>',
      '</div>',
      '<style>',
      '*{box-sizing:border-box;margin:0;padding:0}',
      '.ao3c{height:100%;display:flex;flex-direction:column;justify-content:space-between;padding:12px 14px;background:#FFFDF9;border-top:4px solid #990000;color:#222;font:13px/1.45 -apple-system,"PingFang SC",serif;overflow:hidden}',
      '.ao3c-top{display:flex;align-items:center;justify-content:space-between;gap:8px}',
      '.ao3c-brand{font-size:11px;font-weight:700;color:#990000;letter-spacing:.5px}',
      '.ao3c-badge{padding:1px 6px;border-radius:4px;color:#fff;font-size:11px;font-weight:700}',
      '.ao3c-title{font-size:15px;font-weight:700;color:#990000;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.ao3c-meta{font-size:11px;color:#666;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.ao3c-tags{font-size:11px;color:#555;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.ao3c-sum{font-size:12px;color:#333;margin-top:5px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
      '.ao3c-foot{font-size:11px;color:#888;margin-top:6px;padding-top:5px;border-top:1px solid #ECE6DE}',
      '</style>'
    ].join('');

    const mode = cfg.mode || 'excerpt'; // 'full' | 'digest' | 'excerpt'
    const chContent = String(ch.content || '').trim();
    const highlight = String(cfg.highlight || '').trim();
    const altParts = [
      '[AO3同人馆] 《' + work.title + '》',
      '作者：' + work.author + ' | 分级：' + ratingInfo.label + ' | 分类：' + work.category,
      (work.relationships && work.relationships.length) ? ('CP/关系：' + work.relationships.join('、')) : '',
      (work.tags && work.tags.length) ? ('标签：' + work.tags.join('、')) : '',
      work.summary ? ('简介：' + work.summary) : '',
      '分享章节：第' + (idx + 1) + '章 ' + (ch.title || '')
    ].filter(Boolean);

    if (mode === 'full') {
      altParts.push('【本章正文】\n' + chContent);
    } else if (mode === 'digest') {
      if (cfg.digestText) {
        altParts.push('【剧情摘要】\n' + String(cfg.digestText).trim());
      }
      const snippet = highlight || buildExcerptText(chContent, 850);
      if (snippet) altParts.push('【原文片段】\n' + snippet);
    } else {
      const snippet = highlight || buildExcerptText(chContent, 1400);
      if (snippet) altParts.push('【正文节选】\n' + snippet);
    }
    if (highlight && mode === 'full') {
      altParts.push('【重点标注片段】\n' + highlight);
    }

    return {
      title: '《' + work.title + '》',
      html: html,
      alt: altParts.join('\n'),
      open: 'index.html?work=' + encodeURIComponent(work.id) + '&ch=' + idx,
      height: 196
    };
  }

  const api = {
    RATINGS: RATINGS,
    CATEGORIES: CATEGORIES,
    WARNING_OPTIONS: WARNING_OPTIONS,
    PRESET_TAGS: PRESET_TAGS,
    DEFAULT_STYLES: DEFAULT_STYLES,
    DEFAULT_ANTI_CLICHE_PROMPT: DEFAULT_ANTI_CLICHE_PROMPT,
    DEFAULT_REGEX_RULES: DEFAULT_REGEX_RULES,
    DEFAULT_SETTINGS: DEFAULT_SETTINGS,
    esc: esc,
    makeId: makeId,
    countWords: countWords,
    workTotalWords: workTotalWords,
    normalizeTags: normalizeTags,
    loadStore: loadStore,
    saveWorks: saveWorks,
    saveStyles: saveStyles,
    markBuiltinStyleDeleted: markBuiltinStyleDeleted,
    restoreBuiltinStyles: restoreBuiltinStyles,
    parseCustomRegexLines: parseCustomRegexLines,
    sanitizeProse: sanitizeProse,
    applyCustomSystem: applyCustomSystem,
    saveSettings: saveSettings,
    loadWorldLogistics: loadWorldLogistics,
    fetchCharacterContext: fetchCharacterContext,
    formatContextBlock: formatContextBlock,
    formatStyleBlock: formatStyleBlock,
    buildRelationships: buildRelationships,
    buildNewWorkPrompt: buildNewWorkPrompt,
    parseNewWorkOutput: parseNewWorkOutput,
    ensureChapterSwipes: ensureChapterSwipes,
    applyActiveSwipe: applyActiveSwipe,
    syncCurrentSwipeFromChapter: syncCurrentSwipeFromChapter,
    switchChapterSwipe: switchChapterSwipe,
    appendChapterSwipe: appendChapterSwipe,
    deleteCurrentSwipe: deleteCurrentSwipe,
    buildRerollChapterPrompt: buildRerollChapterPrompt,
    buildNextChapterPrompt: buildNextChapterPrompt,
    parseNextChapterOutput: parseNextChapterOutput,
    buildPlazaBatchPrompt: buildPlazaBatchPrompt,
    isCharPairViolation: isCharPairViolation,
    parsePlazaBatchOutput: parsePlazaBatchOutput,
    buildReaderCommentsPrompt: buildReaderCommentsPrompt,
    parseReaderCommentsOutput: parseReaderCommentsOutput,
    buildCharCommentPrompt: buildCharCommentPrompt,
    buildStyleExtractPrompt: buildStyleExtractPrompt,
    extractJsonPayload: extractJsonPayload,
    filterWorks: filterWorks,
    buildChapterDigestPrompt: buildChapterDigestPrompt,
    buildExcerptText: buildExcerptText,
    sanitizeFilename: sanitizeFilename,
    formatChapterCopyText: formatChapterCopyText,
    formatWorkFullTxt: formatWorkFullTxt,
    buildShareCard: buildShareCard
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.AO3Logic = api;
  }
})(__ao3Global);
    return __ao3Global.AO3Logic;
  }

  const AO3LogicInstance = createAO3Logic();

  function renderWorkCardDom(container, message, roche) {
    const d = (message && message.cardData) || {};
    const title = d.title || "AO3 同人作品";
    const author = d.author || "匿名作者";
    const rating = d.rating || "T";
    const words = Number(d.words || 0);
    const snippet = d.snippet || "";
    const workId = d.workId || "";
    const chIdx = Number(d.chIdx || 0);

    container.innerHTML =
      '<div class="roche-plugin-roche-ao3-card">' +
        '<div class="roche-plugin-roche-ao3-card__kicker">AO3 同人馆 · 作品分享</div>' +
        '<div class="roche-plugin-roche-ao3-card__title">' + escHtml(title) + '</div>' +
        '<div class="roche-plugin-roche-ao3-card__meta">作者：' + escHtml(author) + ' · 分级 ' + escHtml(rating) + (words ? ' · 约 ' + words + ' 字' : '') + '</div>' +
        (snippet ? '<div class="roche-plugin-roche-ao3-card__snippet">' + escHtml(snippet) + '</div>' : '') +
        '<button type="button" class="roche-plugin-roche-ao3-card__btn">去 AO3 同人馆阅读</button>' +
      '</div>';

    const btn = container.querySelector(".roche-plugin-roche-ao3-card__btn");
    if (btn) {
      btn.onclick = () => {
        if (roche && roche.chat && typeof roche.chat.dispatchCardAction === "function") {
          roche.chat.dispatchCardAction(message.id, "open_work", { workId, chIdx });
        } else {
          if (workId) writeShared(PENDING_OPEN_KEY, { workId, chIdx });
          if (roche && roche.ui && typeof roche.ui.openApp === "function") {
            roche.ui.openApp(APP_ID);
          }
        }
      };
    }
  }

  function createRocheAdapter(roche, rootEl) {
    const listeners = [];
    const personCache = new Map();
    let cachedChars = [];

    function pad2(n) { return n < 10 ? "0" + n : String(n); }
    function fmtDate(ms) {
      if (!ms) return "";
      const d = new Date(ms);
      return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
    }
    function fmtClock(ms) {
      if (!ms) return "";
      const d = new Date(ms);
      return pad2(d.getHours()) + ":" + pad2(d.getMinutes());
    }
    function fmtWall(ms, withSec) {
      if (!ms) return "";
      const d = new Date(ms);
      return fmtDate(ms) + " " + fmtClock(ms) + (withSec ? ":" + pad2(d.getSeconds()) : "");
    }

    const scopedDoc = {
      getElementById(id) {
        if (!id) return null;
        try {
          return rootEl.querySelector('[id="' + String(id).replace(/"/g, '\\"') + '"]');
        } catch (_) {
          return null;
        }
      },
      querySelector(sel) { return rootEl.querySelector(sel); },
      querySelectorAll(sel) { return rootEl.querySelectorAll(sel); },
      createElement(tag) { return document.createElement(tag); },
      execCommand(cmd) { return document.execCommand(cmd); },
      get body() { return document.body; },
      addEventListener(type, fn, opts) {
        document.addEventListener(type, fn, opts);
        listeners.push([type, fn, opts]);
      },
      removeEventListener(type, fn, opts) {
        document.removeEventListener(type, fn, opts);
      }
    };

    async function buildLogisticsData() {
      const [activeUser, chars] = await Promise.all([
        (roche.persona && typeof roche.persona.getActiveUserPersona === "function")
          ? roche.persona.getActiveUserPersona().catch(() => null)
          : Promise.resolve(null),
        (roche.character && typeof roche.character.list === "function")
          ? roche.character.list().catch(() => [])
          : Promise.resolve([])
      ]);

      personCache.clear();
      cachedChars = Array.isArray(chars) ? chars : [];
      const persons = [];
      const avatars = {};
      let playing = "";

      if (activeUser && activeUser.id) {
        playing = String(activeUser.id);
        const uObj = {
          id: playing,
          name: activeUser.handle || activeUser.name || "我",
          realName: activeUser.name || activeUser.handle || "我",
          bio: activeUser.bio || "",
          brief: activeUser.bio || "",
          detail: activeUser.persona || activeUser.bio || "",
          lite: false
        };
        persons.push(uObj);
        personCache.set(playing, uObj);
        if (activeUser.avatar) avatars[playing] = activeUser.avatar;
      }

      cachedChars.forEach((c) => {
        if (!c || !c.id) return;
        const cid = String(c.id);
        const pObj = {
          id: cid,
          name: c.handle || c.name || "未命名角色",
          realName: c.name || c.handle || "未命名角色",
          bio: c.bio || "",
          brief: c.bio || "",
          detail: c.persona || c.bio || "",
          conversationId: c.conversationId || cid
        };
        persons.push(pObj);
        personCache.set(cid, pObj);
        if (c.avatar) avatars[cid] = c.avatar;
      });

      return {
        world: { id: "roche", name: "Roche 世界" },
        playing: playing,
        persons: persons,
        avatars: avatars,
        relations: []
      };
    }

    function jsonResponse(obj, ok) {
      return {
        ok: ok !== false,
        status: ok !== false ? 200 : 400,
        async json() { return obj; },
        async text() { return JSON.stringify(obj); }
      };
    }

    async function rocheFetch(url, init) {
      const u = String(url || "");
      if (u === "/api/logistics") {
        return jsonResponse(await buildLogisticsData(), true);
      }
      const mPerson = u.match(/^\/api\/logistics\/persons\/([^/?]+)\/(detail|brief|relations|worldbooks|memories)/);
      if (mPerson) {
        const pid = decodeURIComponent(mPerson[1]);
        const kind = mPerson[2];
        const p = personCache.get(pid);
        if (kind === "detail" || kind === "brief") {
          return jsonResponse({
            detail: (p && p.detail) || "",
            brief: (p && (p.brief || p.detail)) || ""
          }, true);
        }
        if (kind === "relations") {
          return jsonResponse({ items: [] }, true);
        }
        if (kind === "worldbooks") {
          const convId = (p && p.conversationId) || pid;
          let entries = [];
          try {
            if (roche.worldbook && typeof roche.worldbook.getEffectiveEntries === "function") {
              entries = await roche.worldbook.getEffectiveEntries({
                conversationId: convId,
                includeGlobal: true,
                includeMounted: true
              });
            } else if (roche.worldbook && typeof roche.worldbook.getEntries === "function") {
              entries = await roche.worldbook.getEntries({ scope: "global" });
            }
          } catch (_) {}
          const items = (Array.isArray(entries) ? entries : []).slice(0, 12).map((e) => ({
            title: e.title || e.name || e.key || "世界书条目",
            content: e.content || e.text || e.value || ""
          }));
          return jsonResponse({ items }, true);
        }
        if (kind === "memories") {
          const convId = (p && p.conversationId) || pid;
          const parts = [];
          try {
            if (roche.memory && typeof roche.memory.getLongTerm === "function") {
              const lt = await roche.memory.getLongTerm({ conversationId: convId, limit: 30 });
              if (lt && lt.core) {
                const coreText = typeof lt.core === "string" ? lt.core : (lt.core.summaryText || lt.core.text || "");
                if (coreText) parts.push("【核心记忆】" + coreText);
              }
              if (lt && Array.isArray(lt.facts) && lt.facts.length) {
                parts.push("【事实记忆】\n" + lt.facts.slice(0, 15).map((f) => "- " + (f.summaryText || f.action || f.text || "")).filter((x) => x.length > 2).join("\n"));
              }
            }
          } catch (_) {}
          try {
            if (roche.memory && typeof roche.memory.getShortTerm === "function") {
              const msgs = await roche.memory.getShortTerm({ conversationId: convId, limit: 20 });
              if (Array.isArray(msgs) && msgs.length) {
                const lines = msgs.slice(-15).map((m) => {
                  const who = m.senderHandle || m.senderName || m.role || "消息";
                  const txt = String(m.text || m.content || "").trim();
                  return txt ? (who + "：" + txt.slice(0, 120)) : "";
                }).filter(Boolean);
                if (lines.length) parts.push("【近期聊天】\n" + lines.join("\n"));
              }
            }
          } catch (_) {}
          return jsonResponse({ text: parts.join("\n\n") }, true);
        }
      }
      if (u === "/api/im/chats" && init && init.method === "POST") {
        let body = {};
        try { body = JSON.parse(init.body || "{}"); } catch (_) {}
        const p = personCache.get(String(body.target || ""));
        if (!p) return jsonResponse({ error: "未找到该角色" }, false);
        return jsonResponse({ chat: { id: p.conversationId || p.id } }, true);
      }
      if (u.startsWith("/api/im/chats/") && u.endsWith("/reply")) {
        return jsonResponse({ ok: true }, true);
      }
      return jsonResponse({ error: "unsupported_endpoint" }, false);
    }

    function parseOpenParams(openUrl) {
      const mW = String(openUrl || "").match(/[?&]work=([^&]+)/);
      const mC = String(openUrl || "").match(/[?&]ch=([^&]+)/);
      return {
        workId: mW ? decodeURIComponent(mW[1]) : "",
        chIdx: mC ? Number(decodeURIComponent(mC[1])) || 0 : 0
      };
    }

    async function sendCardToConversation(conversationId, opts) {
      const parsed = parseOpenParams(opts.open);
      const work = opts._work || null;
      const chIdx = Number(opts._chIdx != null ? opts._chIdx : parsed.chIdx) || 0;
      const ch = work && Array.isArray(work.chapters) ? (work.chapters[chIdx] || work.chapters[0]) : null;
      const rawSnippet = ch ? String(ch.content || "").replace(/\s+/g, " ").trim() : "";
      const cardData = {
        workId: (work && work.id) || parsed.workId || "",
        chIdx: chIdx,
        title: (work && work.title) || "AO3 同人作品",
        author: (work && work.author) || "匿名作者",
        rating: (work && work.rating) || "T",
        words: work ? AO3LogicInstance.totalWords(work) : 0,
        snippet: rawSnippet ? (rawSnippet.slice(0, 120) + (rawSnippet.length > 120 ? "…" : "")) : String(opts.alt || "").slice(0, 120)
      };
      if (roche.chat && typeof roche.chat.createCard === "function") {
        await roche.chat.createCard({
          conversationId: conversationId,
          type: CARD_TYPE_ID,
          cardData: cardData,
          modelText: String(opts.alt || ("分享了一篇 AO3 同人作品：《" + cardData.title + "》"))
        });
        return true;
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(String(opts.alt || ""));
      }
      roche.ui.toast("当前 Roche 版本不支持直接发卡片，已复制分享文案");
      return true;
    }

    async function rocheAiCall(opts) {
      if (opts && opts.signal && opts.signal.aborted) {
        const err = new Error("已取消生成");
        err.name = "AbortError";
        throw err;
      }
      const msgs = [];
      if (opts && opts.system) {
        msgs.push({ role: "system", content: String(opts.system) });
      }
      if (opts && Array.isArray(opts.messages)) {
        opts.messages.forEach((m) => {
          msgs.push({ role: m.role || "user", content: String(m.content || "") });
        });
      }
      const res = await roche.ai.chat({
        messages: msgs,
        temperature: 0.85
      });
      if (opts && opts.signal && opts.signal.aborted) {
        const err = new Error("已取消生成");
        err.name = "AbortError";
        throw err;
      }
      const text = typeof res === "string" ? res : String((res && (res.text || res.content)) || "");
      if (opts && typeof opts.onText === "function") {
        try { opts.onText(text); } catch (_) {}
      }
      return { text };
    }
    rocheAiCall.kept = null;

    const rocheChiyao = {
      toast(msg) {
        if (roche.ui && typeof roche.ui.toast === "function") roche.ui.toast(String(msg || ""));
      },
      async confirm(opts) {
        if (roche.ui && typeof roche.ui.confirm === "function") {
          const r = await roche.ui.confirm({
            title: (opts && opts.title) || "确认",
            message: (opts && (opts.note || opts.message)) || "",
            confirmText: (opts && opts.ok) || "确定",
            cancelText: (opts && opts.no) || "取消"
          });
          return Boolean(r);
        }
        return true;
      },
      now() { return Date.now(); },
      fmtDate,
      fmtClock,
      fmtWall,
      layer(onClose) {
        return {
          close() { try { if (typeof onClose === "function") onClose(); } catch (_) {} }
        };
      },
      onBack() {},
      x: {
        close() {
          if (roche.ui && typeof roche.ui.closeApp === "function") roche.ui.closeApp();
        },
        kv: {
          async get(key, fallback) {
            try {
              const v = await roche.storage.get(key);
              return (v === undefined || v === null) ? fallback : v;
            } catch (_) {
              return fallback;
            }
          },
          async set(key, value) {
            await roche.storage.set(key, value);
          },
          async del(key) {
            await roche.storage.delete(key);
          }
        },
        ai: rocheAiCall,
        async models() {
          return { items: [{ id: "", name: "跟随 Roche 当前 AI 配置" }], default: "" };
        },
        async card(opts) {
          return await sendCardToConversation(opts.room, opts);
        },
        async share(opts) {
          const sel = scopedDoc.getElementById("shareCharSelect");
          const charId = sel ? sel.value : "";
          const p = charId ? personCache.get(charId) : null;
          if (p && roche.chat && typeof roche.chat.createCard === "function") {
            return await sendCardToConversation(p.conversationId || p.id, opts);
          }
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(String((opts && opts.alt) || ""));
          }
          roche.ui.toast("已复制同人分享文案，可粘贴发送到任意聊天");
          return true;
        }
      }
    };

    const fakeWindow = {
      AO3Logic: AO3LogicInstance,
      chiyao: rocheChiyao
    };

    const fakeParent = {
      postMessage() {
        if (roche.ui && typeof roche.ui.closeApp === "function") roche.ui.closeApp();
      }
    };

    const fakeLocation = {
      search: "",
      origin: (typeof location !== "undefined" && location.origin) ? location.origin : ""
    };

    return {
      scopedDoc,
      rocheChiyao,
      rocheFetch,
      fakeWindow,
      fakeParent,
      fakeLocation,
      cleanup() {
        listeners.forEach(([type, fn, opts]) => {
          try { document.removeEventListener(type, fn, opts); } catch (_) {}
        });
        listeners.length = 0;
      }
    };
  }

  function runOriginalApp(window, document, chiyao, fetch, parent, location, onBootReady) {

  'use strict';

  const L = window.AO3Logic;
  const $ = id => document.getElementById(id);
  function resolveTargetWords(selectId, customId, fallback) {
    const sel = $(selectId);
    if (!sel) return fallback;
    if (sel.value === 'custom') {
      const inp = $(customId);
      const v = inp ? parseInt(inp.value, 10) : 0;
      if (!isNaN(v) && v >= 300) return Math.min(20000, v);
      return fallback;
    }
    return Number(sel.value) || fallback;
  }


  const state = {
    tab: 'plaza',
    works: [],
    styles: [],
    settings: Object.assign({}, L.DEFAULT_SETTINGS),
    models: [],
    logistics: {
      world: { id: '', name: '当前世界' },
      playing: '',
      userPerson: null,
      chars: [],
      persons: [],
      avatars: {},
      relations: []
    },
    filters: {
      query: '',
      rating: 'ALL',
      scope: 'all',
      sort: 'updated',
      tag: ''
    },
    createSelectedChars: new Set(),
    createWarnings: new Set(['无档案预警']),
    createSelectedTags: new Set(),
    createAbort: null,

    readerWorkId: null,
    readerChIdx: 0,
    ageApproved: new Set(),
    updateTargetWorkId: null,
    editChapterTarget: null,

    modalLayers: {}
  };

  async function copyTextToClipboard(text) {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {}
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return Boolean(ok);
    } catch (_) {
      return false;
    }
  }

  function toast(msg, isErr) {
    if (window.chiyao && typeof chiyao.toast === 'function') {
      chiyao.toast(msg, isErr ? { kind: 'err' } : undefined);
    }
  }

  function nowMs() {
    return (window.chiyao && typeof chiyao.now === 'function') ? chiyao.now() : 0;
  }

  function fmtDate(ms) {
    if (!ms) return '';
    return (window.chiyao && typeof chiyao.fmtDate === 'function') ? chiyao.fmtDate(ms) : '';
  }

  function fmtDateTime(ms) {
    if (!ms) return '';
    if (window.chiyao && typeof chiyao.fmtDate === 'function' && typeof chiyao.fmtClock === 'function') {
      return chiyao.fmtDate(ms) + ' ' + chiyao.fmtClock(ms);
    }
    return '';
  }

  function getModelId() {
    const id = state.settings.modelId;
    if (!id) return undefined;
    return state.models.some(m => m.id === id) ? id : undefined;
  }

  function getStyleById(id) {
    return state.styles.find(s => s.id === id) || state.styles[0] || L.DEFAULT_STYLES[0];
  }

  function getWorkById(id) {
    return state.works.find(w => w.id === id) || null;
  }

  /* ==================== MODAL LAYER MANAGEMENT ==================== */
  function openModal(id) {
    const el = $(id);
    if (!el || !el.hidden) return;
    el.hidden = false;
    if (window.chiyao && typeof chiyao.layer === 'function') {
      state.modalLayers[id] = chiyao.layer(() => closeModal(id, true));
    }
  }

  function closeModal(id, fromLayer) {
    const el = $(id);
    if (!el || el.hidden) return;
    el.hidden = true;
    const layer = state.modalLayers[id];
    delete state.modalLayers[id];
    if (layer && !fromLayer) {
      layer.done();
    }
  }

  /* ==================== TAB NAVIGATION ==================== */
  function switchTab(tab) {
    state.tab = tab;
    document.querySelectorAll('.tab-view').forEach(sec => {
      sec.hidden = sec.id !== ('view-' + tab);
    });
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.tab === tab);
    });
    if (tab === 'plaza') renderPlaza();
    if (tab === 'follow') renderFollow();
    if (tab === 'create') renderCreateFormOptions();
    if (tab === 'styles') renderStyles();
  }

  function updateFollowBadge() {
    const unread = state.works.filter(w => w.following && w.hasUnread).length;
    const badge = $('followUnreadBadge');
    if (unread > 0) {
      badge.textContent = String(unread);
      badge.hidden = false;
    } else {
      badge.hidden = true;
    }
  }

  /* ==================== RENDER WORK CARD ==================== */
  function renderWorkCardHtml(work, isFollowView) {
    const r = L.RATINGS[work.rating] || L.RATINGS.T;
    const c = L.CATEGORIES[work.category] || L.CATEGORIES.BG;
    const hasWarn = (work.warnings || []).some(w => w && w !== '无档案预警');
    const chCount = (work.chapters || []).length;
    const chStr = chCount + '/' + (work.isComplete ? chCount : (work.plannedChapters || '?'));
    const words = L.workTotalWords(work);
    const cmtCount = (work.comments || []).length;

    const tagsHtml = [];
    (work.warnings || []).forEach(w => {
      if (w && w !== '无档案预警') {
        tagsHtml.push('<span class="tag-pill tag-pill--warn">' + L.esc(w) + '</span>');
      }
    });
    (work.relationships || []).forEach(rel => {
      tagsHtml.push('<button class="tag-pill tag-pill--rel" data-tag="' + L.esc(rel) + '" type="button">' + L.esc(rel) + '</button>');
    });
    (work.characters || []).forEach(ch => {
      tagsHtml.push('<span class="tag-pill tag-pill--char">' + L.esc(ch) + '</span>');
    });
    (work.tags || []).forEach(t => {
      tagsHtml.push('<button class="tag-pill" data-tag="' + L.esc(t) + '" type="button">' + L.esc(t) + '</button>');
    });
    if (work.styleName) {
      tagsHtml.push('<span class="tag-pill tag-pill--style">🖋 ' + L.esc(work.styleName) + '</span>');
    }

    const followActions = isFollowView
      ? '<div class="work-card__actions">' +
        '<button class="btn-outline btn-sm" data-act="open-last" data-id="' + L.esc(work.id) + '" type="button">继续阅读 (第' + ((work.lastReadCh || 0) + 1) + '章)</button>' +
        (!work.isComplete ? '<button class="btn-primary btn-sm" data-act="quick-update" data-id="' + L.esc(work.id) + '" type="button">🚀 催更下一章</button>' : '') +
        '</div>'
      : '';

    return [
      '<article class="work-card" data-work-id="' + L.esc(work.id) + '">',
      '  <div class="work-card__head">',
      '    <div class="ao3-grid" aria-hidden="true">',
      '      <span class="ao3-sq" style="background:' + r.color + '">' + L.esc(r.short) + '</span>',
      '      <span class="ao3-sq" style="background:' + c.color + '">' + L.esc(c.short) + '</span>',
      '      <span class="ao3-sq ' + (hasWarn ? 'ao3-sq--warn' : 'ao3-sq--nowarn') + '">' + (hasWarn ? '!' : '—') + '</span>',
      '      <span class="ao3-sq ' + (work.isComplete ? 'ao3-sq--done' : 'ao3-sq--wip') + '">' + (work.isComplete ? '完' : '连') + '</span>',
      '    </div>',
      '    <div class="work-card__titles">',
      '      <div class="work-card__title-row">',
      '        <h3 class="work-card__title">' + L.esc(work.title) + '</h3>',
      work.hasUnread ? '        <span class="unread-dot">有更新</span>' : '',
      '      </div>',
      '      <div class="work-card__byline">作者：' + L.esc(work.author) + ' · ' + L.esc(fmtDate(work.updatedAt || work.createdAt)) + '</div>',
      '      <div class="work-card__fandom">' + L.esc(work.fandom || '同人档案') + '</div>',
      '    </div>',
      '  </div>',
      '  <div class="work-card__tags">' + tagsHtml.join('') + '</div>',
      work.summary ? '  <p class="work-card__summary">' + L.esc(work.summary) + '</p>' : '',
      '  <div class="work-card__stats">',
      '    <span>字数 ' + words + '</span>',
      '    <span>章节 ' + L.esc(chStr) + '</span>',
      '    <span>♥ ' + (work.kudos || 0) + '</span>',
      '    <span>💬 ' + cmtCount + '</span>',
      work.following ? '    <span>🔖 已追更</span>' : '',
      '  </div>',
      followActions,
      '</article>'
    ].join('');
  }

  function renderPlaza() {
    const list = L.filterWorks(state.works, state.filters, state.settings);
    const box = $('plazaList');

    if (state.filters.tag) {
      $('activeTagBar').hidden = false;
      $('activeTagName').textContent = state.filters.tag;
    } else {
      $('activeTagBar').hidden = true;
    }

    if (!list.length) {
      box.innerHTML = [
        '<div class="empty-state">',
        '  <div class="empty-state__ico">📖</div>',
        '  <h3>广场里还没有符合条件的作品</h3>',
        '  <p>点击下方一键刷出当前世界的同人广场，或去「创作」页定制一篇专属同人文。</p>',
        '  <div class="btn-row" style="justify-content:center">',
        '    <button class="btn-primary btn-sm" id="emptyGenPlaza" type="button">✨ 刷广场新文</button>',
        '    <button class="btn-outline btn-sm" id="emptyGoCreate" type="button">✍️ 定制新文</button>',
        '  </div>',
        '</div>'
      ].join('');
      const b1 = $('emptyGenPlaza');
      const b2 = $('emptyGoCreate');
      if (b1) b1.onclick = () => generatePlazaWorks();
      if (b2) b2.onclick = () => switchTab('create');
      return;
    }

    box.innerHTML = list.map(w => renderWorkCardHtml(w, false)).join('');
  }

  function renderFollow() {
    const list = L.filterWorks(state.works, { scope: 'following', sort: 'updated' }, state.settings);
    $('followCount').textContent = '共 ' + list.length + ' 篇追更作品';
    const box = $('followList');
    if (!list.length) {
      box.innerHTML = [
        '<div class="empty-state">',
        '  <div class="empty-state__ico">🔖</div>',
        '  <h3>还没有追更的作品</h3>',
        '  <p>在广场或阅读页点「追更」收藏连载文，就能随时催更下一章。</p>',
        '  <button class="btn-outline btn-sm" id="emptyGoPlaza" type="button">去广场逛逛</button>',
        '</div>'
      ].join('');
      const b = $('emptyGoPlaza');
      if (b) b.onclick = () => switchTab('plaza');
      return;
    }
    box.innerHTML = list.map(w => renderWorkCardHtml(w, true)).join('');
  }

  /* ==================== RENDER CREATE FORM ==================== */
  function renderCreateFormOptions() {
    const user = state.logistics.userPerson;
    $('myNameInline').textContent = user ? user.name : '我';

    const picker = $('createCharPicker');
    const chars = state.logistics.chars || [];
    if (!chars.length) {
      picker.innerHTML = '<span class="muted">当前世界暂无其他角色，将按自由设定生成</span>';
    } else {
      picker.innerHTML = chars.map(c => {
        const selected = state.createSelectedChars.has(c.id);
        const avUrl = state.logistics.avatars[c.id] || '';
        const avHtml = avUrl
          ? '<img class="char-chip__av" src="' + L.esc(avUrl) + '" alt="">'
          : '<span class="char-chip__av">' + L.esc((c.name || '?').slice(0, 1)) + '</span>';
        return '<button class="char-chip' + (selected ? ' is-selected' : '') + '" data-char-id="' + L.esc(c.id) + '" type="button">' + avHtml + '<span>' + L.esc(c.name) + '</span></button>';
      }).join('');
    }

    $('createWarnings').innerHTML = L.WARNING_OPTIONS.map(w => {
      const active = state.createWarnings.has(w);
      return '<button class="chip' + (active ? ' is-active' : '') + '" data-warn="' + L.esc(w) + '" type="button">' + L.esc(w) + '</button>';
    }).join('');

    $('createTagPresets').innerHTML = L.PRESET_TAGS.map(t => {
      const active = state.createSelectedTags.has(t);
      return '<button class="chip' + (active ? ' is-active' : '') + '" data-preset-tag="' + L.esc(t) + '" type="button">' + L.esc(t) + '</button>';
    }).join('');

    const styleSel = $('createStyle');
    const prevVal = styleSel.value || state.settings.defaultStyleId;
    styleSel.innerHTML = state.styles.map(s =>
      '<option value="' + L.esc(s.id) + '">' + L.esc(s.name) + '</option>'
    ).join('');
    if (state.styles.some(s => s.id === prevVal)) {
      styleSel.value = prevVal;
    }
  }

  /* ==================== RENDER STYLES WORKSHOP ==================== */
  function renderStyles() {
    const lbl = $('styleCountLabel');
    if (lbl) lbl.textContent = '共 ' + state.styles.length + ' 套文风预设，支持粘贴范文 AI 提炼';
    const box = $('styleList');
    box.innerHTML = state.styles.map(s => {
      const isDef = s.id === state.settings.defaultStyleId;
      return [
        '<div class="style-card">',
        '  <div class="style-card__head">',
        '    <span class="style-card__name">' + L.esc(s.name) + '</span>',
        isDef ? '    <span class="style-card__badge">默认文风</span>' : '',
        '  </div>',
        '  <p class="style-card__desc">' + L.esc(s.desc || '无描述') + '</p>',
        s.sample ? '  <blockquote class="style-card__sample">' + L.esc(s.sample) + '</blockquote>' : '',
        '  <div class="style-card__actions">',
        !isDef ? '    <button class="btn-outline btn-sm" data-style-act="default" data-id="' + L.esc(s.id) + '" type="button">设为默认</button>' : '',
        '    <button class="btn-outline btn-sm" data-style-act="edit" data-id="' + L.esc(s.id) + '" type="button">编辑</button>',
        '    <button class="btn-outline btn-sm" data-style-act="use" data-id="' + L.esc(s.id) + '" type="button">用它写文</button>',
        state.styles.length > 1 ? '    <button class="btn-danger btn-sm" data-style-act="delete" data-id="' + L.esc(s.id) + '" type="button">删除</button>' : '',
        '  </div>',
        '</div>'
      ].join('');
    }).join('');
  }

  /* ==================== READER VIEW ==================== */
  function applyReaderTheme() {
    const screen = $('readerScreen');
    screen.classList.remove('theme-paper', 'theme-sepia', 'theme-night');
    screen.classList.add('theme-' + (state.settings.readerTheme || 'paper'));
    screen.style.setProperty('--reader-fs', (state.settings.readerFontSize || 16) + 'px');
    screen.style.setProperty('--reader-lh', String(state.settings.readerLineHeight || 1.85));
  }

  async function openReader(workId, chIdx) {
    const work = getWorkById(workId);
    if (!work) {
      toast('找不到这篇作品，可能已被删除', true);
      return;
    }
    state.readerWorkId = workId;
    const maxIdx = Math.max(0, (work.chapters || []).length - 1);
    state.readerChIdx = Math.max(0, Math.min(Number(chIdx) || 0, maxIdx));

    work.hits = (work.hits || 0) + 1;
    work.lastReadCh = state.readerChIdx;
    if (work.hasUnread) {
      work.hasUnread = false;
      updateFollowBadge();
    }
    L.saveWorks(chiyao.x.kv, state.works).catch(() => {});

    applyReaderTheme();
    $('readerScreen').hidden = false;

    const needGate = (work.rating === 'E' || work.rating === 'M') &&
      !state.settings.skipAgeGate &&
      !state.ageApproved.has(work.id);

    if (needGate) {
      const rInfo = L.RATINGS[work.rating] || L.RATINGS.E;
      $('ageGateBadge').textContent = work.rating === 'E' ? '18R · Explicit' : '16+ · Mature';
      $('ageGateTitle').textContent = '《' + work.title + '》分级提示';
      $('ageGateDesc').textContent = rInfo.desc + '。请确认你已成年并希望继续阅读本作品。';
      $('ageGate').hidden = false;
    } else {
      $('ageGate').hidden = true;
    }

    renderReader();
    $('readerScroll').scrollTop = 0;
  }

  function closeReader() {
    $('readerScreen').hidden = true;
    $('ageGate').hidden = true;
    state.readerWorkId = null;
    if (state.tab === 'plaza') renderPlaza();
    if (state.tab === 'follow') renderFollow();
  }

  function renderReader() {
    const work = getWorkById(state.readerWorkId);
    if (!work) return;
    const chapters = work.chapters || [];
    const ch = chapters[state.readerChIdx] || chapters[0] || { title: '第一章', content: '', num: 1 };
    L.ensureChapterSwipes(ch);
    L.applyActiveSwipe(ch);
    const swipeCount = (ch.swipes && ch.swipes.length) || 1;
    const swipeIdx = Number(ch.activeSwipe) || 0;
    const r = L.RATINGS[work.rating] || L.RATINGS.T;
    const c = L.CATEGORIES[work.category] || L.CATEGORIES.BG;
    const totalWords = L.workTotalWords(work);
    const chStr = chapters.length + '/' + (work.isComplete ? chapters.length : (work.plannedChapters || '?'));

    $('readerTopTitle').textContent = work.title;
    $('readerTopSub').textContent = ch.title || ('第 ' + (state.readerChIdx + 1) + ' 章');

    const bodyParagraphs = String(ch.content || '')
      .split(/\n+/)
      .map(p => p.trim())
      .filter(Boolean)
      .map(p => '<p>' + L.esc(p) + '</p>')
      .join('');

    const chOptions = chapters.map((item, idx) =>
      '<option value="' + idx + '"' + (idx === state.readerChIdx ? ' selected' : '') + '>' +
      '第' + (idx + 1) + '章：' + L.esc(item.title || ('第' + (idx + 1) + '章')) +
      '</option>'
    ).join('');

    const charOptions = (state.logistics.chars || []).map(p =>
      '<option value="' + L.esc(p.id) + '">' + L.esc(p.name) + '</option>'
    ).join('');

    const comments = (work.comments || []).slice().reverse();
    const commentsHtml = comments.length
      ? comments.map(cmt => {
        const isChar = cmt.role === 'character';
        const isUser = cmt.role === 'user';
        const badge = isChar ? '<span class="comment-item__badge">角色本人</span>' : (isUser ? '<span class="comment-item__badge" style="background:#555">我</span>' : '');
        return [
          '<div class="comment-item' + (isChar ? ' comment-item--char' : '') + '">',
          '  <div class="comment-item__head">',
          '    <div><span class="comment-item__author">' + L.esc(cmt.author) + '</span>' + badge + '</div>',
          '    <span class="muted">第' + (cmt.chapterNum || 1) + '章 · ' + L.esc(fmtDateTime(cmt.at)) + '</span>',
          '  </div>',
          '  <div class="comment-item__body">' + L.esc(cmt.text) + '</div>',
          '</div>'
        ].join('');
      }).join('')
      : '<p class="muted">还没有评论，快来留下第一条长评，或刷新同人圈读者评论吧！</p>';

    $('readerContent').innerHTML = [
      '<section class="meta-box">',
      '  <div class="meta-row"><span class="meta-row__k">分级</span><span class="meta-row__v"><strong style="color:' + r.color + '">' + L.esc(r.label) + '</strong> · ' + L.esc(c.label) + '</span></div>',
      '  <div class="meta-row"><span class="meta-row__k">预警</span><span class="meta-row__v">' + L.esc((work.warnings || ['无档案预警']).join('、')) + '</span></div>',
      '  <div class="meta-row"><span class="meta-row__k">原作/圈</span><span class="meta-row__v">' + L.esc(work.fandom || '同人') + '</span></div>',
      work.relationships && work.relationships.length ? '  <div class="meta-row"><span class="meta-row__k">CP/关系</span><span class="meta-row__v">' + L.esc(work.relationships.join('、')) + '</span></div>' : '',
      work.characters && work.characters.length ? '  <div class="meta-row"><span class="meta-row__k">角色</span><span class="meta-row__v">' + L.esc(work.characters.join('、')) + '</span></div>' : '',
      work.tags && work.tags.length ? '  <div class="meta-row"><span class="meta-row__k">标签</span><span class="meta-row__v">' + L.esc(work.tags.join('、')) + '</span></div>' : '',
      work.styleName ? '  <div class="meta-row"><span class="meta-row__k">文风</span><span class="meta-row__v">' + L.esc(work.styleName) + '</span></div>' : '',
      '  <div class="meta-row"><span class="meta-row__k">统计</span><span class="meta-row__v">字数 ' + totalWords + ' · 章节 ' + L.esc(chStr) + ' · Kudos ' + (work.kudos || 0) + ' · 热度 ' + (work.hits || 0) + ' · 更新于 ' + L.esc(fmtDate(work.updatedAt || work.createdAt)) + '</span></div>',
      '</section>',

      '<div class="reader-header">',
      '  <h1>' + L.esc(work.title) + '</h1>',
      '  <div class="reader-header__author">by ' + L.esc(work.author) + '</div>',
      '</div>',

      work.summary ? '<div class="reader-summary"><strong>简介：</strong>' + L.esc(work.summary) + '</div>' : '',

      '<div class="chapter-bar">',
      '  <select class="ao3-select" id="readerChSelect">' + chOptions + '</select>',
      !work.isComplete ? '  <button class="btn-primary btn-sm" id="btnReaderUpdate" type="button">🚀 催更下章</button>' : '',
      '  <button class="btn-outline btn-sm" id="btnReaderCleanCh" type="button">🧹 去八股</button>',
      '  <button class="btn-outline btn-sm" id="btnReaderCopyCh" type="button">📋 复制正文</button>',
      '  <button class="btn-outline btn-sm" id="btnReaderDownloadTxt" type="button">⬇ 全本TXT</button>',
      '  <button class="btn-outline btn-sm" id="btnReaderEditCh" type="button">编辑</button>',
      '  <button class="btn-danger btn-sm" id="btnReaderDelWork" type="button">删除整篇</button>',
      '</div>',

      ch.noteStart ? '<div class="author-note"><div class="author-note__label">作者的话（章前）</div>' + L.esc(ch.noteStart) + '</div>' : '',
      '<h2 class="chapter-heading">' + L.esc(ch.title || ('第' + (state.readerChIdx + 1) + '章')) + '</h2>',
      '<div class="chapter-body">' + (bodyParagraphs || '<p class="muted">（本章暂无正文）</p>') + '</div>',
      ch.noteEnd ? '<div class="author-note"><div class="author-note__label">作者的话（章末）</div>' + L.esc(ch.noteEnd) + '</div>' : '',

      '<div class="swipe-bar">',
      '  <div class="swipe-bar__row">',
      '    <div class="swipe-pager">',
      '      <button class="swipe-pager__btn" id="btnSwipePrev" type="button" aria-label="上一版"' + (swipeIdx <= 0 ? ' disabled' : '') + '>‹</button>',
      '      <span class="swipe-pager__count">' + (swipeIdx + 1) + ' / ' + swipeCount + '</span>',
      '      <button class="swipe-pager__btn" id="btnSwipeNext" type="button" aria-label="下一版"' + (swipeIdx >= swipeCount - 1 ? ' disabled' : '') + '>›</button>',
      '    </div>',
      '    <div class="swipe-actions">',
      '      <button class="btn-outline btn-sm" id="btnRerollQuick" type="button">↻ 重 roll 本章</button>',
      '      <button class="btn-outline btn-sm" id="btnRerollCustom" type="button">⚙ 带要求重 roll</button>',
      swipeCount > 1 ? '      <button class="btn-danger btn-sm" id="btnSwipeDelete" type="button">删此版</button>' : '',
      '    </div>',
      '  </div>',
      swipeCount > 1 ? '  <div class="swipe-hint">当前前台为第 ' + (swipeIdx + 1) + '/' + swipeCount + ' 版 · 点击下方「催更下章」将直接顺着当前前台版本续写</div>' : '  <div class="swipe-hint">不满意本章可点「↻ 重 roll 本章」，旧版会自动保留并可左右翻页找回</div>',
      '  <div class="stream-box mt-8" id="rerollInlineStreamBox" hidden>',
      '    <div class="stream-box__head">正在重 roll 第 ' + (state.readerChIdx + 1) + ' 章（旧版已保留）…</div>',
      '    <pre class="stream-box__text" id="rerollInlineStreamText"></pre>',
      '  </div>',
      '</div>',

      '<div class="reader-nav">',
      state.readerChIdx > 0 ? '  <button class="btn-outline" id="btnPrevCh" type="button">‹ 上一章</button>' : '',
      state.readerChIdx < chapters.length - 1 ? '  <button class="btn-outline" id="btnNextCh" type="button">下一章 ›</button>' : '',
      !work.isComplete ? '  <button class="btn-primary" id="btnBottomUpdate" type="button">🚀 催更 / 生成第 ' + (chapters.length + 1) + ' 章</button>' : '',
      '</div>',

      '<div class="kudos-bar">',
      '  <button class="btn-outline' + (work.kudosByMe ? ' is-active' : '') + '" id="btnKudos" type="button">♥ ' + (work.kudosByMe ? '已留 Kudos' : '留 Kudos') + ' (' + (work.kudos || 0) + ')</button>',
      '  <button class="btn-outline' + (work.following ? ' is-active' : '') + '" id="btnToggleFollow" type="button">🔖 ' + (work.following ? '已追更' : '加入追更') + '</button>',
      '  <button class="btn-outline" id="btnShareCard" type="button">⤴ 分享卡片到聊天</button>',
      work.kudosByMe ? '  <div class="kudos-msg">你和其他 ' + Math.max(0, (work.kudos || 1) - 1) + ' 位读者为这篇作品留下了 Kudos！</div>' : '',
      '</div>',

      '<section class="comments-box">',
      '  <h3>评论区 (' + comments.length + ')</h3>',
      '  <textarea class="ao3-textarea" id="newCommentInput" rows="2" placeholder="写下你的读后感、催更留言或点梗…"></textarea>',
      '  <div class="btn-row mt-8">',
      '    <button class="btn-primary btn-sm" id="btnPostComment" type="button">发表评论</button>',
      '    <button class="btn-outline btn-sm" id="btnGenComments" type="button">✨ 刷新同人圈评论</button>',
      '  </div>',
      charOptions
        ? '<div class="char-comment-bar"><select class="ao3-select" id="charCommentSelect">' + charOptions + '</select><button class="btn-outline btn-sm" id="btnCharComment" type="button">👀 请角色本人来评论</button></div>'
        : '',
      '  <div class="comment-list">' + commentsHtml + '</div>',
      '</section>'
    ].join('');

    bindReaderEvents(work);
  }

  function bindReaderEvents(work) {
    const sel = $('readerChSelect');
    if (sel) {
      sel.onchange = () => {
        state.readerChIdx = Number(sel.value) || 0;
        work.lastReadCh = state.readerChIdx;
        L.saveWorks(chiyao.x.kv, state.works).catch(() => {});
        renderReader();
        $('readerScroll').scrollTop = 0;
      };
    }
    const swPrev = $('btnSwipePrev');
    if (swPrev) {
      swPrev.onclick = async () => {
        const ch = work.chapters && work.chapters[state.readerChIdx];
        if (!ch) return;
        L.switchChapterSwipe(ch, -1);
        await L.saveWorks(chiyao.x.kv, state.works);
        renderReader();
      };
    }
    const swNext = $('btnSwipeNext');
    if (swNext) {
      swNext.onclick = async () => {
        const ch = work.chapters && work.chapters[state.readerChIdx];
        if (!ch) return;
        L.switchChapterSwipe(ch, 1);
        await L.saveWorks(chiyao.x.kv, state.works);
        renderReader();
      };
    }
    const swDel = $('btnSwipeDelete');
    if (swDel) {
      swDel.onclick = async () => {
        const ch = work.chapters && work.chapters[state.readerChIdx];
        if (!ch || !ch.swipes || ch.swipes.length <= 1) return;
        const ok = await chiyao.confirm({
          title: '删除当前这个版本？',
          note: '只删除第 ' + ((ch.activeSwipe || 0) + 1) + ' 版，其他已保留版本不受影响。',
          ok: '删除此版',
          danger: true
        });
        if (!ok) return;
        L.deleteCurrentSwipe(ch);
        await L.saveWorks(chiyao.x.kv, state.works);
        renderReader();
        toast('已删除该版本');
      };
    }
    const rrQuick = $('btnRerollQuick');
    if (rrQuick) {
      rrQuick.onclick = () => executeRerollChapter(work.id, state.readerChIdx, { inline: true });
    }
    const rrCustom = $('btnRerollCustom');
    if (rrCustom) {
      rrCustom.onclick = () => openRerollModal(work.id, state.readerChIdx);
    }

    const prev = $('btnPrevCh');
    if (prev) prev.onclick = () => { state.readerChIdx -= 1; work.lastReadCh = state.readerChIdx; renderReader(); $('readerScroll').scrollTop = 0; };
    const next = $('btnNextCh');
    if (next) next.onclick = () => { state.readerChIdx += 1; work.lastReadCh = state.readerChIdx; renderReader(); $('readerScroll').scrollTop = 0; };

    const up1 = $('btnReaderUpdate');
    const up2 = $('btnBottomUpdate');
    if (up1) up1.onclick = () => openUpdateModal(work.id);
    if (up2) up2.onclick = () => openUpdateModal(work.id);

    const cleanBtn = $('btnReaderCleanCh');
    if (cleanBtn) {
      cleanBtn.onclick = async () => {
        const ch = work.chapters && work.chapters[state.readerChIdx];
        if (!ch) return;
        const res = L.sanitizeProse(ch.content || '', Object.assign({}, state.settings, { antiClicheRegexEnabled: true }), work.styleId);
        if (res.hits === 0) {
          toast('本章很干净，没有检测到八股词 ✨');
          return;
        }
        ch.content = res.text;
        ch.words = L.countWords(ch.content);
        L.syncCurrentSwipeFromChapter(ch);
        await L.saveWorks(chiyao.x.kv, state.works);
        renderReader();
        toast('已净化本章 ' + res.hits + ' 处八股词 🧹');
      };
    }

    const copyChBtn = $('btnReaderCopyCh');
    if (copyChBtn) {
      copyChBtn.onclick = async () => {
        const text = L.formatChapterCopyText(work, state.readerChIdx);
        if (!text) {
          toast('本章暂无正文可复制');
          return;
        }
        const ok = await copyTextToClipboard(text);
        if (ok) {
          toast('已复制本章正文（约 ' + L.countWords(text) + ' 字）📋');
        } else {
          toast('复制失败，请点「编辑」手动全选复制', true);
        }
      };
    }

    const dlTxtBtn = $('btnReaderDownloadTxt');
    if (dlTxtBtn) {
      dlTxtBtn.onclick = () => {
        const txt = L.formatWorkFullTxt(work);
        if (!txt) {
          toast('作品暂无内容可导出');
          return;
        }
        const blob = new Blob(['\uFEFF' + txt], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = L.sanitizeFilename(work.title || 'ao3-work') + '.txt';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        const chCount = (work.chapters && work.chapters.length) || 0;
        toast('已导出《' + work.title + '》全本 TXT（' + chCount + ' 章）⬇');
      };
    }

    const editBtn = $('btnReaderEditCh');
    if (editBtn) editBtn.onclick = () => openEditChapterModal(work.id, state.readerChIdx);

    const delBtn = $('btnReaderDelWork');
    if (delBtn) {
      delBtn.onclick = async () => {
        const chCount = (work.chapters && work.chapters.length) || 0;
        const totalW = L.workTotalWords(work);
        const ok1 = await chiyao.confirm({
          title: '⚠️ 确定要删除整篇作品吗？',
          note: '注意：这将删除《' + work.title + '》的【全部 ' + chCount + ' 章】及所有评论，【不是只删当前单章】！',
          ok: '继续删除整篇',
          danger: true
        });
        if (!ok1) return;
        const ok2 = await chiyao.confirm({
          title: '再次确认：彻底删除整篇？',
          note: '最后确认一次：将永久清空《' + work.title + '》全部 ' + chCount + ' 章（共 ' + totalW + ' 字）及所有重 roll 版本，删除后无法找回！',
          ok: '确认全部删除',
          danger: true
        });
        if (!ok2) return;
        state.works = state.works.filter(w => w.id !== work.id);
        await L.saveWorks(chiyao.x.kv, state.works);
        updateFollowBadge();
        closeReader();
        toast('已彻底删除整篇作品');
      };
    }

    const kudosBtn = $('btnKudos');
    if (kudosBtn) {
      kudosBtn.onclick = async () => {
        if (work.kudosByMe) {
          toast('你已经留过 Kudos 啦 ♥');
          return;
        }
        work.kudosByMe = true;
        work.kudos = (work.kudos || 0) + 1;
        await L.saveWorks(chiyao.x.kv, state.works);
        renderReader();
        toast('已送上 Kudos ♥');
      };
    }

    const followBtn = $('btnToggleFollow');
    if (followBtn) {
      followBtn.onclick = async () => {
        work.following = !work.following;
        await L.saveWorks(chiyao.x.kv, state.works);
        updateFollowBadge();
        renderReader();
        toast(work.following ? '已加入追更书架 🔖' : '已取消追更');
      };
    }

    const shareBtn = $('btnShareCard');
    if (shareBtn) shareBtn.onclick = () => shareWorkToChat(work, state.readerChIdx);

    const postBtn = $('btnPostComment');
    if (postBtn) {
      postBtn.onclick = async () => {
        const txt = $('newCommentInput').value.trim();
        if (!txt) return;
        const meName = (state.logistics.userPerson && state.logistics.userPerson.name) || '我';
        work.comments = work.comments || [];
        work.comments.push({
          id: L.makeId('cmt', nowMs()),
          author: meName,
          role: 'user',
          charId: state.logistics.playing || '',
          chapterNum: state.readerChIdx + 1,
          text: txt,
          at: nowMs()
        });
        await L.saveWorks(chiyao.x.kv, state.works);
        renderReader();
        toast('评论已发表');
      };
    }

    const genCmtBtn = $('btnGenComments');
    if (genCmtBtn) genCmtBtn.onclick = () => generateReaderComments(work);

    const charCmtBtn = $('btnCharComment');
    if (charCmtBtn) charCmtBtn.onclick = () => generateCharacterComment(work);
  }

  function openShareModal(work, chIdx) {
    if (!work) return;
    const idx = Math.max(0, Math.min(Number(chIdx) || 0, (work.chapters || []).length - 1));
    const ch = (work.chapters && work.chapters[idx]) || { title: '第一章', content: '' };
    const words = L.countWords(ch.content || '');
    state.shareTarget = { workId: work.id, chIdx: idx };
    $('shareWorkMeta').textContent = '《' + work.title + '》 · 第 ' + (idx + 1) + ' 章（约 ' + words + ' 字）';
    $('shareHighlight').value = '';

    // Smart default: full text for <= 2200 words, AI digest + excerpt for longer chapters
    const defaultMode = words <= 2200 ? 'full' : 'digest';
    document.querySelectorAll('input[name="shareMode"]').forEach(r => {
      r.checked = r.value === defaultMode;
    });

    const chars = state.logistics.chars || [];
    if (chars.length) {
      $('shareDirectBox').hidden = false;
      $('shareCharSelect').innerHTML = chars.map(c =>
        '<option value="' + L.esc(c.id) + '">' + L.esc(c.name) + '</option>'
      ).join('');
      // Pre-select the first character featured in this work if present
      const firstFeatured = (work.charIds || []).find(id => chars.some(c => c.id === id));
      if (firstFeatured) $('shareCharSelect').value = firstFeatured;
    } else {
      $('shareDirectBox').hidden = true;
    }
    openModal('modalShare');
  }

  async function buildPreparedShareCard() {
    if (!state.shareTarget) return null;
    const work = getWorkById(state.shareTarget.workId);
    if (!work) return null;
    const idx = state.shareTarget.chIdx;
    const ch = (work.chapters && work.chapters[idx]) || { title: '第一章', content: '' };
    const mode = (document.querySelector('input[name="shareMode"]:checked') || { value: 'excerpt' }).value;
    const highlight = $('shareHighlight').value.trim();

    let digestText = '';
    if (mode === 'digest') {
      const prompt = L.buildChapterDigestPrompt(work, ch);
      const out = await chiyao.x.ai({
        id: getModelId(),
        system: prompt.system,
        messages: prompt.messages
      });
      digestText = String(out.text || '').trim();
    }
    return L.buildShareCard(work, idx, { mode: mode, digestText: digestText, highlight: highlight });
  }

  async function executeSharePicker() {
    const btn = $('btnSharePicker');
    btn.disabled = true;
    const oldText = btn.textContent;
    btn.textContent = '正在准备卡片…';
    try {
      const card = await buildPreparedShareCard();
      if (!card) return;
      closeModal('modalShare');
      const res = await chiyao.x.share(Object.assign({}, card, { enter: false, _work: state.works.find(w => w.id === (state.shareTarget && state.shareTarget.workId)) || null, _chIdx: (state.shareTarget && state.shareTarget.chIdx) || 0 }));
      if (res) toast('已将同人卡片分享到聊天');
    } catch (e) {
      toast('分享失败：' + e.message, true);
    } finally {
      btn.disabled = false;
      btn.textContent = oldText;
    }
  }

  async function executeShareDirect() {
    const charId = $('shareCharSelect').value;
    const person = state.logistics.chars.find(c => c.id === charId);
    if (!person) {
      toast('该角色不在当前世界中', true);
      return;
    }
    const btn = $('btnShareDirect');
    btn.disabled = true;
    const oldText = btn.textContent;
    btn.textContent = '正在发送给 ' + person.name + '…';
    try {
      const card = await buildPreparedShareCard();
      if (!card) return;
      const chatRes = await fetch('/api/im/chats', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: 'single', target: charId })
      });
      if (!chatRes.ok) throw new Error('无法打开与该角色的私聊');
      const chatData = await chatRes.json();
      const chatId = chatData.chat && chatData.chat.id;
      if (!chatId) throw new Error('未获取到会话 ID');

      await chiyao.x.card({
        room: chatId,
        from: 'user',
        html: card.html,
        alt: card.alt,
        open: card.open,
        height: card.height,
        _work: state.works.find(w => w.id === (state.shareTarget && state.shareTarget.workId)) || null,
        _chIdx: (state.shareTarget && state.shareTarget.chIdx) || 0
      });

      if ($('chkShareAutoReply').checked) {
        fetch('/api/im/chats/' + encodeURIComponent(chatId) + '/reply', {
          method: 'POST',
          credentials: 'same-origin'
        }).catch(() => {});
      }

      closeModal('modalShare');
      const goChat = await chiyao.confirm({
        title: '已发给 ' + person.name + ' 看！',
        note: $('chkShareAutoReply').checked
          ? '已通知 ' + person.name + ' 阅读并回复，要现在去聊天页看看 TA 的反应吗？'
          : '作品卡片已发送到私聊中，要去聊天页看看吗？',
        ok: '去聊天看看',
        no: '留在同人馆'
      });
      if (goChat) {
        parent.postMessage({ chiyao: 'open', url: '/chat/' }, location.origin);
      }
    } catch (e) {
      toast('发送失败：' + e.message, true);
    } finally {
      btn.disabled = false;
      btn.textContent = oldText;
    }
  }

  function shareWorkToChat(work, chIdx) {
    openShareModal(work, chIdx);
  }

  /* ==================== AI ACTIONS ==================== */
  async function collectContextsForWork(charIds, opts) {
    const validChars = (charIds || [])
      .map(id => state.logistics.persons.find(p => p.id === id))
      .filter(Boolean);
    const userPerson = opts.includeMe ? state.logistics.userPerson : null;

    const userCtx = userPerson
      ? await L.fetchCharacterContext(fetch, userPerson, {
        isUser: true,
        includeProfile: opts.useProfile,
        includeRelations: false,
        includeWorldbooks: false,
        includeMemories: false
      })
      : null;

    const charContexts = await Promise.all(validChars.map(p =>
      L.fetchCharacterContext(fetch, p, {
        isUser: false,
        includeProfile: opts.useProfile,
        includeRelations: opts.useRel,
        includeWorldbooks: opts.useWb,
        includeMemories: opts.useMem
      })
    ));

    return { userCtx, charContexts, validChars };
  }

  async function finalizeCreatedWork(rawText, jobMeta) {
    const parsed = L.parseNewWorkOutput(rawText, { title: jobMeta.titleHint });
    parsed.body = L.sanitizeProse(parsed.body, state.settings, jobMeta.styleId).text;
    parsed.summary = L.sanitizeProse(parsed.summary, state.settings, jobMeta.styleId).text;
    const t = nowMs();
    const work = {
      id: L.makeId('wk', t),
      title: parsed.title,
      author: parsed.author,
      fandom: jobMeta.fandom,
      rating: jobMeta.rating,
      category: jobMeta.category,
      warnings: jobMeta.warnings,
      relationships: jobMeta.relationships,
      characters: jobMeta.characters,
      charIds: jobMeta.charIds,
      tags: jobMeta.tags,
      styleId: jobMeta.styleId,
      styleName: jobMeta.styleName,
      pov: jobMeta.pov,
      summary: parsed.summary,
      isComplete: jobMeta.isOneShot,
      plannedChapters: jobMeta.isOneShot ? 1 : null,
      kudos: 1 + Math.floor(Math.random() * 18),
      kudosByMe: false,
      following: true,
      hasUnread: false,
      lastReadCh: 0,
      hits: 12 + Math.floor(Math.random() * 60),
      createdAt: t,
      updatedAt: t,
      chapters: [
        {
          id: L.makeId('ch', t),
          num: 1,
          title: parsed.chapterTitle,
          noteStart: parsed.noteStart,
          content: parsed.body,
          noteEnd: parsed.noteEnd,
          words: L.countWords(parsed.body),
          at: t
        }
      ],
      comments: []
    };
    state.works.unshift(work);
    await L.saveWorks(chiyao.x.kv, state.works);
    updateFollowBadge();
    return work;
  }

  async function startCreateFanfic() {
    const btn = $('btnStartCreate');
    const includeMe = $('chkIncludeMe').checked;
    const relGlue = (document.querySelector('input[name="relGlue"]:checked') || { value: '/' }).value;
    const selectedCharIds = Array.from(state.createSelectedChars);
    const selectedChars = selectedCharIds
      .map(id => state.logistics.chars.find(c => c.id === id))
      .filter(Boolean);

    const namesForRel = selectedChars.map(c => c.name);
    if (includeMe && state.logistics.userPerson) {
      namesForRel.push(state.logistics.userPerson.name);
    }
    const relationships = L.buildRelationships(selectedChars, state.logistics.userPerson, includeMe, relGlue);

    const style = getStyleById($('createStyle').value);
    const customTags = L.normalizeTags($('createCustomTags').value);
    const allTags = L.normalizeTags(Array.from(state.createSelectedTags).concat(customTags));
    const warnings = Array.from(state.createWarnings);
    if (!warnings.length) warnings.push('无档案预警');

    const form = {
      rating: $('createRating').value,
      category: $('createCategory').value,
      warnings: warnings,
      relationships: relationships,
      tags: allTags,
      pov: $('createPov').value,
      targetWords: resolveTargetWords('createWords', 'createWordsCustom', 4000),
      isOneShot: $('chkOneShot').checked,
      titleHint: $('createTitleHint').value.trim(),
      premise: $('createPremise').value.trim(),
      customStyleNote: $('createStyleNote').value.trim()
    };

    btn.disabled = true;
    $('createStreamBox').hidden = false;
    $('createStreamText').textContent = '正在读取角色设定并构思开篇…';

    const keepKey = 'job:create:' + nowMs();
    const jobMeta = {
      fandom: state.logistics.world.name || '同人档案',
      rating: form.rating,
      category: form.category,
      warnings: form.warnings,
      relationships: form.relationships,
      characters: namesForRel,
      charIds: selectedCharIds,
      tags: form.tags,
      styleId: style.id,
      styleName: style.name,
      pov: form.pov,
      isOneShot: form.isOneShot,
      titleHint: form.titleHint
    };

    try {
      const { userCtx, charContexts } = await collectContextsForWork(selectedCharIds, {
        includeMe: includeMe,
        useProfile: $('chkUseProfile').checked,
        useRel: $('chkUseRel').checked,
        useWb: $('chkUseWb').checked,
        useMem: $('chkUseMem').checked
      });

      const prompt = L.buildNewWorkPrompt({
        form: form,
        style: style,
        worldName: jobMeta.fandom,
        userCtx: userCtx,
        charContexts: charContexts
      });

      await chiyao.x.kv.set('ao3:pending_job', { keepKey: keepKey, type: 'create', meta: jobMeta });

      state.createAbort = new AbortController();
      const out = await chiyao.x.ai({
        id: getModelId(),
        system: L.applyCustomSystem(prompt.system, state.settings),
        messages: prompt.messages,
        signal: state.createAbort.signal,
        keep: keepKey,
        notice: {
          title: 'AO3 同人馆 · 新文发布',
          done: '你的定制同人文已经写好并加入追更书架啦，点此阅读！',
          fail: '同人文生成未能完成，请打开 App 重试',
          open: 'index.html'
        },
        onText: all => {
          $('createStreamText').textContent = all;
          const el = $('createStreamText');
          el.scrollTop = el.scrollHeight;
        }
      });

      const work = await finalizeCreatedWork(out.text, jobMeta);
      await chiyao.x.kv.del(keepKey);
      await chiyao.x.kv.del('ao3:pending_job');

      $('createStreamBox').hidden = true;
      $('createPremise').value = '';
      $('createTitleHint').value = '';
      toast('新文《' + work.title + '》已发布！');
      openReader(work.id, 0);
    } catch (e) {
      if (e && e.name === 'AbortError') {
        toast('已断开实时预览，后台仍会继续生成');
      } else {
        toast('生成失败：' + e.message, true);
        await chiyao.x.kv.del('ao3:pending_job').catch(() => {});
      }
    } finally {
      state.createAbort = null;
      btn.disabled = false;
    }
  }

  function openUpdateModal(workId) {
    const work = getWorkById(workId);
    if (!work) return;
    state.updateTargetWorkId = workId;
    const nextNum = (work.chapters || []).length + 1;
    $('updateWorkMeta').textContent = '《' + work.title + '》 · 即将生成第 ' + nextNum + ' 章';
    $('updateDirection').value = '';
    $('chkUpdateComplete').checked = false;
    $('updateStreamBox').hidden = true;
    $('updateStreamText').textContent = '';

    const sel = $('updateStyle');
    sel.innerHTML = state.styles.map(s =>
      '<option value="' + L.esc(s.id) + '">' + L.esc(s.name) + '</option>'
    ).join('');
    if (work.styleId && state.styles.some(s => s.id === work.styleId)) {
      sel.value = work.styleId;
    } else if (state.styles.some(s => s.id === state.settings.defaultStyleId)) {
      sel.value = state.settings.defaultStyleId;
    }
    openModal('modalUpdate');
  }

  async function finalizeUpdatedChapter(rawText, jobMeta) {
    const work = getWorkById(jobMeta.workId);
    if (!work) return null;
    const nextNum = (work.chapters || []).length + 1;
    const parsed = L.parseNextChapterOutput(rawText, nextNum);
    parsed.body = L.sanitizeProse(parsed.body, state.settings, work.styleId).text;
    const t = nowMs();
    work.chapters = work.chapters || [];
    work.chapters.push({
      id: L.makeId('ch', t),
      num: nextNum,
      title: parsed.title,
      noteStart: parsed.noteStart,
      content: parsed.body,
      noteEnd: parsed.noteEnd,
      words: L.countWords(parsed.body),
      at: t
    });
    work.updatedAt = t;
    if (jobMeta.markComplete) {
      work.isComplete = true;
      work.plannedChapters = work.chapters.length;
    }
    work.hasUnread = state.readerWorkId !== work.id;
    await L.saveWorks(chiyao.x.kv, state.works);
    updateFollowBadge();
    return { work, chIdx: work.chapters.length - 1 };
  }

  async function confirmUpdateChapter() {
    const work = getWorkById(state.updateTargetWorkId);
    if (!work) return;
    const btn = $('btnConfirmUpdate');
    btn.disabled = true;
    $('updateStreamBox').hidden = false;
    $('updateStreamText').textContent = '正在衔接前文构思新章…';

    const style = getStyleById($('updateStyle').value);
    const direction = $('updateDirection').value.trim();
    const markComplete = $('chkUpdateComplete').checked;
    const targetWords = resolveTargetWords('updateWords', 'updateWordsCustom', 4000);
    const nextNum = (work.chapters || []).length + 1;
    const keepKey = 'job:update:' + work.id + ':' + nextNum;
    const jobMeta = { workId: work.id, markComplete: markComplete };

    try {
      const { userCtx, charContexts } = await collectContextsForWork(work.charIds || [], {
        includeMe: true,
        useProfile: true,
        useRel: true,
        useWb: false,
        useMem: false
      });
      const prompt = L.buildNextChapterPrompt({
        work: work,
        style: style,
        direction: direction,
        markComplete: markComplete,
        targetWords: targetWords,
        userCtx: userCtx,
        charContexts: charContexts
      });

      await chiyao.x.kv.set('ao3:pending_job', { keepKey: keepKey, type: 'update', meta: jobMeta });

      const out = await chiyao.x.ai({
        id: getModelId(),
        system: L.applyCustomSystem(prompt.system, state.settings),
        messages: prompt.messages,
        keep: keepKey,
        notice: {
          title: 'AO3 同人馆 · 追更提醒',
          done: '《' + work.title + '》第 ' + nextNum + ' 章已更新！',
          fail: '《' + work.title + '》更新章节失败',
          open: 'index.html?work=' + encodeURIComponent(work.id) + '&ch=' + (nextNum - 1)
        },
        onText: all => {
          $('updateStreamText').textContent = all;
          const el = $('updateStreamText');
          el.scrollTop = el.scrollHeight;
        }
      });

      const res = await finalizeUpdatedChapter(out.text, jobMeta);
      await chiyao.x.kv.del(keepKey);
      await chiyao.x.kv.del('ao3:pending_job');

      closeModal('modalUpdate');
      if (res) {
        toast('第 ' + (res.chIdx + 1) + ' 章更新完成！');
        openReader(res.work.id, res.chIdx);
      }
    } catch (e) {
      toast('更新失败：' + e.message, true);
      await chiyao.x.kv.del('ao3:pending_job').catch(() => {});
    } finally {
      btn.disabled = false;
    }
  }

  /* ==================== SINGLE-CHAPTER RE-ROLL (SWIPES) ==================== */
  function openRerollModal(workId, chIdx) {
    const work = getWorkById(workId);
    if (!work || !work.chapters || !work.chapters[chIdx]) return;
    state.rerollTarget = { workId: workId, chIdx: chIdx };
    const ch = work.chapters[chIdx];
    L.ensureChapterSwipes(ch);
    $('rerollModalTitle').textContent = '↻ 带要求重 roll 第 ' + (chIdx + 1) + ' 章';
    $('rerollWorkMeta').textContent = '《' + work.title + '》 · 当前共 ' + ch.swipes.length + ' 版（重 roll 后将新增一版，旧版可左右翻页找回）';
    $('rerollDirection').value = '';
    $('rerollStreamBox').hidden = true;
    $('rerollStreamText').textContent = '';

    const sel = $('rerollStyle');
    sel.innerHTML = state.styles.map(s =>
      '<option value="' + L.esc(s.id) + '">' + L.esc(s.name) + '</option>'
    ).join('');
    if (work.styleId && state.styles.some(s => s.id === work.styleId)) {
      sel.value = work.styleId;
    } else if (state.styles.some(s => s.id === state.settings.defaultStyleId)) {
      sel.value = state.settings.defaultStyleId;
    }
    openModal('modalReroll');
  }

  async function finalizeRerolledChapter(rawText, jobMeta) {
    const work = getWorkById(jobMeta.workId);
    if (!work || !work.chapters || !work.chapters[jobMeta.chIdx]) return null;
    const chIdx = jobMeta.chIdx;
    const ch = work.chapters[chIdx];
    const parsed = L.parseNextChapterOutput(rawText, chIdx + 1);
    parsed.body = L.sanitizeProse(parsed.body, state.settings, jobMeta.styleId || work.styleId).text;
    const t = nowMs();
    const info = L.appendChapterSwipe(ch, {
      title: parsed.title,
      noteStart: parsed.noteStart,
      content: parsed.body,
      noteEnd: parsed.noteEnd,
      at: t
    });
    work.updatedAt = t;
    await L.saveWorks(chiyao.x.kv, state.works);
    return { work: work, chIdx: chIdx, swipeInfo: info };
  }

  async function executeRerollChapter(workId, chIdx, opts) {
    const work = getWorkById(workId);
    if (!work || !work.chapters || !work.chapters[chIdx]) return;
    if (state.rerollBusy) {
      toast('正在重 roll 中，请稍等这一版生成完成…');
      return;
    }
    state.rerollBusy = true;
    const isInline = Boolean(opts && opts.inline);
    const ch = work.chapters[chIdx];
    L.ensureChapterSwipes(ch);

    const style = isInline
      ? (getStyleById(work.styleId) || getStyleById(state.settings.defaultStyleId) || state.styles[0] || null)
      : getStyleById($('rerollStyle').value);
    const direction = isInline ? '' : $('rerollDirection').value.trim();
    const curWords = Number(ch.words) || 4000;
    const defaultQuickWords = Math.max(1500, Math.min(8000, Math.round(curWords / 500) * 500 || 4000));
    const targetWords = isInline
      ? defaultQuickWords
      : resolveTargetWords('rerollWords', 'rerollWordsCustom', 4000);

    const btnQuick = $('btnRerollQuick');
    const btnCustom = $('btnRerollCustom');
    const btnConfirm = $('btnConfirmReroll');
    if (btnQuick) btnQuick.disabled = true;
    if (btnCustom) btnCustom.disabled = true;
    if (btnConfirm) btnConfirm.disabled = true;

    const streamBox = isInline ? $('rerollInlineStreamBox') : $('rerollStreamBox');
    const streamText = isInline ? $('rerollInlineStreamText') : $('rerollStreamText');
    if (streamBox) streamBox.hidden = false;
    if (streamText) streamText.textContent = '正在重新构思第 ' + (chIdx + 1) + ' 章（旧版已安全保留）…';

    const keepKey = 'job:reroll:' + work.id + ':' + chIdx + ':' + nowMs();
    const jobMeta = { workId: work.id, chIdx: chIdx, styleId: style ? style.id : work.styleId };

    try {
      const { userCtx, charContexts } = await collectContextsForWork(work.charIds || [], {
        includeMe: true,
        useProfile: true,
        useRel: true,
        useWb: false,
        useMem: false
      });
      const prompt = L.buildRerollChapterPrompt({
        work: work,
        chIdx: chIdx,
        style: style,
        direction: direction,
        targetWords: targetWords,
        userCtx: userCtx,
        charContexts: charContexts
      });

      await chiyao.x.kv.set('ao3:pending_job', { keepKey: keepKey, type: 'reroll', meta: jobMeta });

      const out = await chiyao.x.ai({
        id: getModelId(),
        system: L.applyCustomSystem(prompt.system, state.settings),
        messages: prompt.messages,
        keep: keepKey,
        notice: {
          title: 'AO3 同人馆 · 重 roll 完成',
          done: '《' + work.title + '》第 ' + (chIdx + 1) + ' 章新版本已生成！',
          fail: '《' + work.title + '》第 ' + (chIdx + 1) + ' 章重 roll 失败',
          open: 'index.html?work=' + encodeURIComponent(work.id) + '&ch=' + chIdx
        },
        onText: all => {
          const el = isInline ? $('rerollInlineStreamText') : $('rerollStreamText');
          if (el) {
            el.textContent = all;
            el.scrollTop = el.scrollHeight;
          }
        }
      });

      const res = await finalizeRerolledChapter(out.text, jobMeta);
      await chiyao.x.kv.del(keepKey);
      await chiyao.x.kv.del('ao3:pending_job');

      if (!isInline) closeModal('modalReroll');
      if (res) {
        toast('已生成第 ' + (res.swipeInfo.activeIndex + 1) + ' / ' + res.swipeInfo.total + ' 版（可随时左右翻页切回旧版）');
        if (state.readerWorkId === res.work.id) {
          state.readerChIdx = res.chIdx;
          renderReader();
        }
      }
    } catch (e) {
      toast('重 roll 失败：' + e.message, true);
      await chiyao.x.kv.del('ao3:pending_job').catch(() => {});
      if (streamBox) streamBox.hidden = true;
    } finally {
      state.rerollBusy = false;
      const bq = $('btnRerollQuick');
      const bc = $('btnRerollCustom');
      const bm = $('btnConfirmReroll');
      if (bq) bq.disabled = false;
      if (bc) bc.disabled = false;
      if (bm) bm.disabled = false;
    }
  }

  async function generatePlazaWorks() {
    const btn = $('btnGenPlaza');
    btn.disabled = true;
    const oldText = btn.textContent;
    btn.textContent = '刷文中…';
    try {
      const style = getStyleById(state.settings.defaultStyleId);
      const prompt = L.buildPlazaBatchPrompt({
        worldName: state.logistics.world.name,
        userPerson: state.logistics.userPerson,
        chars: state.logistics.chars,
        style: style,
        allowExplicit: state.settings.showExplicit,
        count: 3
      });
      const out = await chiyao.x.ai({
        id: getModelId(),
        system: L.applyCustomSystem(prompt.system, state.settings),
        messages: prompt.messages
      });
      const newWorks = L.parsePlazaBatchOutput(
        out.text,
        nowMs(),
        state.logistics.world.name,
        state.logistics.persons,
        state.logistics.playing,
        style.id,
        style.name
      );
      if (!newWorks.length) throw new Error('未能解析出有效作品，请重试');
      newWorks.forEach(w => {
        w.summary = L.sanitizeProse(w.summary, state.settings, w.styleId).text;
        (w.chapters || []).forEach(c => {
          c.content = L.sanitizeProse(c.content, state.settings, w.styleId).text;
          c.words = L.countWords(c.content);
        });
      });
      state.works = newWorks.concat(state.works);
      await L.saveWorks(chiyao.x.kv, state.works);
      renderPlaza();
      toast('广场已刷新 ' + newWorks.length + ' 篇同人新文！');
    } catch (e) {
      toast('刷广场失败：' + e.message, true);
    } finally {
      btn.disabled = false;
      btn.textContent = oldText;
    }
  }

  async function generateReaderComments(work) {
    const btn = $('btnGenComments');
    if (!btn) return;
    btn.disabled = true;
    btn.textContent = '加载评论中…';
    try {
      const ch = work.chapters[state.readerChIdx] || work.chapters[0];
      const prompt = L.buildReaderCommentsPrompt(work, ch, 4);
      const out = await chiyao.x.ai({
        id: getModelId(),
        system: L.applyCustomSystem(prompt.system, state.settings),
        messages: prompt.messages
      });
      const added = L.parseReaderCommentsOutput(out.text, nowMs(), state.readerChIdx + 1);
      if (!added.length) throw new Error('没有生成有效评论');
      work.comments = (work.comments || []).concat(added);
      await L.saveWorks(chiyao.x.kv, state.works);
      renderReader();
      toast('收到了 ' + added.length + ' 条新读者评论！');
    } catch (e) {
      toast('刷新评论失败：' + e.message, true);
    } finally {
      if ($('btnGenComments')) {
        $('btnGenComments').disabled = false;
        $('btnGenComments').textContent = '✨ 刷新同人圈评论';
      }
    }
  }

  async function generateCharacterComment(work) {
    const sel = $('charCommentSelect');
    const btn = $('btnCharComment');
    if (!sel || !sel.value || !btn) return;
    const charId = sel.value;
    const person = state.logistics.chars.find(p => p.id === charId);
    if (!person) {
      toast('该角色不在当前世界中', true);
      return;
    }
    btn.disabled = true;
    btn.textContent = person.name + ' 正在看文…';
    try {
      const ch = work.chapters[state.readerChIdx] || work.chapters[0];
      const prompt = L.buildCharCommentPrompt(work, ch);
      const out = await chiyao.x.ai({
        id: getModelId(),
        as: charId,
        system: prompt.system,
        messages: prompt.messages
      });
      work.comments = work.comments || [];
      work.comments.push({
        id: L.makeId('cmt', nowMs()),
        author: person.name,
        role: 'character',
        charId: charId,
        chapterNum: state.readerChIdx + 1,
        text: String(out.text || '').trim(),
        at: nowMs()
      });
      await L.saveWorks(chiyao.x.kv, state.works);
      renderReader();
      toast(person.name + ' 在评论区现身了！');
    } catch (e) {
      toast('角色评论失败：' + e.message, true);
    } finally {
      if ($('btnCharComment')) {
        $('btnCharComment').disabled = false;
        $('btnCharComment').textContent = '👀 请角色本人来评论';
      }
    }
  }

  /* ==================== STYLE EDITOR ==================== */
  function openStyleEditor(styleId) {
    const st = styleId ? state.styles.find(s => s.id === styleId) : null;
    $('styleModalTitle').textContent = st ? '编辑文风' : '新建自定义文风';
    $('editStyleId').value = st ? st.id : '';
    $('editStyleName').value = st ? st.name : '';
    $('editStyleDesc').value = st ? (st.desc || '') : '';
    $('editStyleSample').value = st ? (st.sample || '') : '';
    openModal('modalStyle');
  }

  async function extractStyleFromSample() {
    const sample = $('editStyleSample').value.trim();
    if (!sample) {
      toast('请先在上方粘贴一段范文片段', true);
      return;
    }
    const btn = $('btnExtractStyle');
    btn.disabled = true;
    btn.textContent = '正在分析文风…';
    try {
      const prompt = L.buildStyleExtractPrompt(sample);
      const out = await chiyao.x.ai({
        id: getModelId(),
        system: prompt.system,
        messages: prompt.messages
      });
      const parsed = L.extractJsonPayload(out.text);
      if (parsed.name && !$('editStyleName').value.trim()) {
        $('editStyleName').value = String(parsed.name).trim();
      }
      if (parsed.desc) {
        $('editStyleDesc').value = String(parsed.desc).trim();
      }
      toast('文风特征已提炼！');
    } catch (e) {
      toast('提炼失败：' + e.message, true);
    } finally {
      btn.disabled = false;
      btn.textContent = '✨ AI 从范文提炼文风';
    }
  }

  async function saveStyleFromModal() {
    const id = $('editStyleId').value;
    const name = $('editStyleName').value.trim();
    const desc = $('editStyleDesc').value.trim();
    const sample = $('editStyleSample').value.trim();
    if (!name) {
      toast('请填写文风名称', true);
      return;
    }
    if (!desc && !sample) {
      toast('请填写文风写作指令或范文参考片段', true);
      return;
    }
    if (id) {
      const target = state.styles.find(s => s.id === id);
      if (target) {
        target.name = name;
        target.desc = desc;
        target.sample = sample;
      }
    } else {
      state.styles.unshift({
        id: L.makeId('style', nowMs()),
        name: name,
        builtin: false,
        desc: desc,
        sample: sample
      });
    }
    await L.saveStyles(chiyao.x.kv, state.styles);
    closeModal('modalStyle');
    renderStyles();
    renderCreateFormOptions();
    toast('文风已保存');
  }

  /* ==================== MANUAL CHAPTER EDIT ==================== */
  function openEditChapterModal(workId, chIdx) {
    const work = getWorkById(workId);
    if (!work || !work.chapters[chIdx]) return;
    const ch = work.chapters[chIdx];
    state.editChapterTarget = { workId, chIdx };
    $('editChModalTitle').textContent = '编辑第 ' + (chIdx + 1) + ' 章';
    $('editChTitle').value = ch.title || '';
    $('editChNoteStart').value = ch.noteStart || '';
    $('editChContent').value = ch.content || '';
    $('editChNoteEnd').value = ch.noteEnd || '';
    openModal('modalEditChapter');
  }

  async function saveEditedChapter() {
    if (!state.editChapterTarget) return;
    const work = getWorkById(state.editChapterTarget.workId);
    if (!work) return;
    const ch = work.chapters[state.editChapterTarget.chIdx];
    if (!ch) return;
    ch.title = $('editChTitle').value.trim() || ch.title;
    ch.noteStart = $('editChNoteStart').value.trim();
    ch.content = $('editChContent').value;
    ch.noteEnd = $('editChNoteEnd').value.trim();
    ch.words = L.countWords(ch.content);
    L.syncCurrentSwipeFromChapter(ch);
    work.updatedAt = nowMs();
    await L.saveWorks(chiyao.x.kv, state.works);
    closeModal('modalEditChapter');
    renderReader();
    toast('章节修改已保存');
  }

  /* ==================== SETTINGS & BACKUP ==================== */
  function openSettingsModal() {
    $('setModel').innerHTML = '<option value="">跟随小手机默认设置</option>' +
      state.models.map(m => '<option value="' + L.esc(m.id) + '">' + L.esc(m.name + ' · ' + m.model) + '</option>').join('');
    $('setModel').value = state.models.some(m => m.id === state.settings.modelId) ? state.settings.modelId : '';

    $('setDefaultStyle').innerHTML = state.styles.map(s =>
      '<option value="' + L.esc(s.id) + '">' + L.esc(s.name) + '</option>'
    ).join('');
    $('setDefaultStyle').value = state.styles.some(s => s.id === state.settings.defaultStyleId)
      ? state.settings.defaultStyleId
      : (state.styles[0] ? state.styles[0].id : '');

    $('setShowExplicit').checked = Boolean(state.settings.showExplicit);
    $('setSkipAgeGate').checked = Boolean(state.settings.skipAgeGate);
    $('setCustomSysEnabled').checked = state.settings.customSystemEnabled !== false;
    $('setCustomSysPrefix').value = state.settings.customSystemPrefix || '';
    $('setCustomSysSuffix').value = state.settings.customSystemSuffix || '';
    $('setAntiClichePromptOn').checked = state.settings.antiClichePromptEnabled !== false;
    $('setAntiClicheRegexOn').checked = state.settings.antiClicheRegexEnabled !== false;
    $('setCustomRegexText').value = state.settings.customRegexText || '';
    $('setAntiClichePrompt').value = state.settings.antiClichePrompt != null ? state.settings.antiClichePrompt : L.DEFAULT_ANTI_CLICHE_PROMPT;
    openModal('modalSettings');
  }

  async function saveSettingsChange() {
    state.settings.modelId = $('setModel').value;
    state.settings.defaultStyleId = $('setDefaultStyle').value;
    state.settings.showExplicit = $('setShowExplicit').checked;
    state.settings.skipAgeGate = $('setSkipAgeGate').checked;
    state.settings.customSystemEnabled = $('setCustomSysEnabled').checked;
    state.settings.customSystemPrefix = $('setCustomSysPrefix').value;
    state.settings.customSystemSuffix = $('setCustomSysSuffix').value;
    state.settings.antiClichePromptEnabled = $('setAntiClichePromptOn').checked;
    state.settings.antiClicheRegexEnabled = $('setAntiClicheRegexOn').checked;
    state.settings.customRegexText = $('setCustomRegexText').value;
    state.settings.antiClichePrompt = $('setAntiClichePrompt').value;
    await L.saveSettings(chiyao.x.kv, state.settings);
    renderPlaza();
    renderStyles();
  }

  function exportBackup() {
    const payload = {
      app: 'ao3-archive',
      exportedAt: chiyao.fmtWall ? chiyao.fmtWall(nowMs(), true) : String(nowMs()),
      works: state.works,
      styles: state.styles,
      settings: state.settings
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ao3-archive-backup.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('已导出 JSON 备份');
  }

  async function importBackup(file) {
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (Array.isArray(data.works)) {
        state.works = data.works;
        await L.saveWorks(chiyao.x.kv, state.works);
      }
      if (Array.isArray(data.styles) && data.styles.length) {
        state.styles = data.styles;
        await L.saveStyles(chiyao.x.kv, state.styles);
      }
      if (data.settings && typeof data.settings === 'object') {
        state.settings = Object.assign({}, L.DEFAULT_SETTINGS, data.settings);
        await L.saveSettings(chiyao.x.kv, state.settings);
      }
      updateFollowBadge();
      renderPlaza();
      renderFollow();
      renderStyles();
      closeModal('modalSettings');
      toast('备份数据导入成功');
    } catch (e) {
      toast('导入失败：JSON 格式无效', true);
    }
  }

  /* ==================== RECOVER BACKGROUND KEPT TASK ==================== */
  async function recoverPendingJob() {
    const job = await chiyao.x.kv.get('ao3:pending_job', null);
    if (!job || !job.keepKey || !chiyao.x.ai || typeof chiyao.x.ai.kept !== 'function') return;

    const applyResult = async (res) => {
      if (!res) {
        await chiyao.x.kv.del('ao3:pending_job');
        return;
      }
      if (res.state === 'done') {
        if (job.type === 'create') {
          const w = await finalizeCreatedWork(res.text, job.meta);
          toast('后台生成的《' + w.title + '》已完成！');
          renderPlaza();
          renderFollow();
        } else if (job.type === 'update') {
          const out = await finalizeUpdatedChapter(res.text, job.meta);
          if (out) {
            toast('《' + out.work.title + '》新章已在后台更新！');
            renderPlaza();
            renderFollow();
            if (state.readerWorkId === out.work.id) renderReader();
          }
        } else if (job.type === 'reroll') {
          const out = await finalizeRerolledChapter(res.text, job.meta);
          if (out) {
            toast('《' + out.work.title + '》第 ' + (out.chIdx + 1) + ' 章后台重 roll 已完成！');
            if (state.readerWorkId === out.work.id) renderReader();
          }
        }
      } else if (res.state === 'fail') {
        toast('上次后台生成失败：' + (res.error || '未知错误'), true);
      }
      await chiyao.x.kv.del(job.keepKey).catch(() => {});
      await chiyao.x.kv.del('ao3:pending_job').catch(() => {});
    };

    try {
      const status = await chiyao.x.ai.kept(job.keepKey, { wait: false });
      if (!status) {
        await chiyao.x.kv.del('ao3:pending_job');
        return;
      }
      if (status.state === 'run') {
        chiyao.x.ai.kept(job.keepKey, { wait: true }).then(applyResult).catch(() => {});
      } else {
        await applyResult(status);
      }
    } catch (_) {}
  }

  /* ==================== EVENT BINDING ==================== */
  function bindGlobalEvents() {
    $('btnClose').onclick = () => chiyao.x.close();
    if ($('btnReaderHome')) $('btnReaderHome').onclick = () => chiyao.x.close();
    $('btnSettings').onclick = () => openSettingsModal();
    $('btnReaderBack').onclick = () => closeReader();
    $('btnReaderShare').onclick = () => {
      const w = getWorkById(state.readerWorkId);
      if (w) shareWorkToChat(w, state.readerChIdx);
    };
    $('btnReaderAa').onclick = () => {
      $('fontSizeRange').value = String(state.settings.readerFontSize || 16);
      $('fontSizeVal').textContent = String(state.settings.readerFontSize || 16);
      $('lineHeightRange').value = String(state.settings.readerLineHeight || 1.85);
      $('lineHeightVal').textContent = String(state.settings.readerLineHeight || 1.85);
      document.querySelectorAll('#themePicker .seg-btn').forEach(b => {
        b.classList.toggle('is-active', b.dataset.theme === (state.settings.readerTheme || 'paper'));
      });
      openModal('modalReaderCfg');
    };

    // Age gate
    $('btnAgeCancel').onclick = () => closeReader();
    $('btnAgeProceed').onclick = () => {
      if (state.readerWorkId) state.ageApproved.add(state.readerWorkId);
      $('ageGate').hidden = true;
    };

    // Bottom tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.onclick = () => switchTab(btn.dataset.tab);
    });

    // Plaza filters
    $('searchInput').oninput = e => { state.filters.query = e.target.value; renderPlaza(); };
    $('sortSelect').onchange = e => { state.filters.sort = e.target.value; renderPlaza(); };
    $('ratingFilters').onclick = e => {
      const btn = e.target.closest('[data-rating]');
      if (!btn) return;
      state.filters.rating = btn.dataset.rating;
      document.querySelectorAll('#ratingFilters .chip').forEach(c => c.classList.toggle('is-active', c === btn));
      renderPlaza();
    };
    $('scopeFilters').onclick = e => {
      const btn = e.target.closest('[data-scope]');
      if (!btn) return;
      state.filters.scope = btn.dataset.scope;
      document.querySelectorAll('#scopeFilters .seg-btn').forEach(c => c.classList.toggle('is-active', c === btn));
      renderPlaza();
    };
    $('btnClearTag').onclick = () => { state.filters.tag = ''; renderPlaza(); };
    $('btnGenPlaza').onclick = () => generatePlazaWorks();
    $('btnGoCreateFromFollow').onclick = () => switchTab('create');

    // Work card clicks (delegated for plaza & follow)
    const handleWorkListClick = e => {
      const tagBtn = e.target.closest('[data-tag]');
      if (tagBtn) {
        e.stopPropagation();
        state.filters.tag = tagBtn.dataset.tag;
        switchTab('plaza');
        return;
      }
      const actBtn = e.target.closest('[data-act]');
      if (actBtn) {
        e.stopPropagation();
        const id = actBtn.dataset.id;
        const w = getWorkById(id);
        if (!w) return;
        if (actBtn.dataset.act === 'open-last') openReader(id, w.lastReadCh || 0);
        if (actBtn.dataset.act === 'quick-update') openUpdateModal(id);
        return;
      }
      const card = e.target.closest('[data-work-id]');
      if (card) {
        openReader(card.dataset.workId, 0);
      }
    };
    $('plazaList').onclick = handleWorkListClick;
    $('followList').onclick = handleWorkListClick;

    // Create form delegated clicks
    $('createCharPicker').onclick = e => {
      const btn = e.target.closest('[data-char-id]');
      if (!btn) return;
      const id = btn.dataset.charId;
      if (state.createSelectedChars.has(id)) state.createSelectedChars.delete(id);
      else state.createSelectedChars.add(id);
      btn.classList.toggle('is-selected', state.createSelectedChars.has(id));
    };
    $('createWarnings').onclick = e => {
      const btn = e.target.closest('[data-warn]');
      if (!btn) return;
      const w = btn.dataset.warn;
      if (w === '无档案预警') {
        state.createWarnings.clear();
        state.createWarnings.add(w);
      } else {
        state.createWarnings.delete('无档案预警');
        if (state.createWarnings.has(w)) state.createWarnings.delete(w);
        else state.createWarnings.add(w);
        if (!state.createWarnings.size) state.createWarnings.add('无档案预警');
      }
      renderCreateFormOptions();
    };
    $('createTagPresets').onclick = e => {
      const btn = e.target.closest('[data-preset-tag]');
      if (!btn) return;
      const t = btn.dataset.presetTag;
      if (state.createSelectedTags.has(t)) state.createSelectedTags.delete(t);
      else state.createSelectedTags.add(t);
      btn.classList.toggle('is-active', state.createSelectedTags.has(t));
    };
    $('btnStartCreate').onclick = () => startCreateFanfic();
    $('btnStopCreate').onclick = () => {
      if (state.createAbort) state.createAbort.abort();
    };

    // Styles workshop
    $('btnNewStyle').onclick = () => openStyleEditor(null);
    if ($('btnOpenSettingsFromCreate')) {
      $('btnOpenSettingsFromCreate').onclick = () => openSettingsModal();
    }
    if ($('btnRestoreStyles')) {
      $('btnRestoreStyles').onclick = async () => {
        state.styles = await L.restoreBuiltinStyles(chiyao.x.kv, state.styles);
        renderStyles();
        renderCreateFormOptions();
        toast('已恢复全部 ' + L.DEFAULT_STYLES.length + ' 套内置文风');
      };
    }
    $('styleList').onclick = async e => {
      const btn = e.target.closest('[data-style-act]');
      if (!btn) return;
      const id = btn.dataset.id;
      const act = btn.dataset.styleAct;
      if (act === 'default') {
        state.settings.defaultStyleId = id;
        await L.saveSettings(chiyao.x.kv, state.settings);
        renderStyles();
        toast('已设为默认文风');
      } else if (act === 'edit') {
        openStyleEditor(id);
      } else if (act === 'use') {
        switchTab('create');
        $('createStyle').value = id;
        toast('已选中该文风');
      } else if (act === 'delete') {
        const st = state.styles.find(s => s.id === id);
        const ok = await chiyao.confirm({
          title: '删除文风「' + (st ? st.name : '') + '」？',
          ok: '删除',
          danger: true
        });
        if (!ok) return;
        if (st && st.builtin) {
          await L.markBuiltinStyleDeleted(chiyao.x.kv, id);
        }
        state.styles = state.styles.filter(s => s.id !== id);
        if (state.settings.defaultStyleId === id && state.styles[0]) {
          state.settings.defaultStyleId = state.styles[0].id;
          await L.saveSettings(chiyao.x.kv, state.settings);
        }
        await L.saveStyles(chiyao.x.kv, state.styles);
        renderStyles();
        toast('文风已删除');
      }
    };
    $('btnExtractStyle').onclick = () => extractStyleFromSample();
    $('btnSaveStyle').onclick = () => saveStyleFromModal();

    // Update chapter modal
    $('createWords').onchange = () => {
      const isCustom = $('createWords').value === 'custom';
      $('createWordsCustom').hidden = !isCustom;
      if (isCustom) $('createWordsCustom').focus();
    };
    $('updateWords').onchange = () => {
      const isCustom = $('updateWords').value === 'custom';
      $('updateWordsCustom').hidden = !isCustom;
      if (isCustom) $('updateWordsCustom').focus();
    };
    $('btnConfirmUpdate').onclick = () => confirmUpdateChapter();
    if ($('btnConfirmReroll')) {
      $('btnConfirmReroll').onclick = () => {
        if (state.rerollTarget) {
          executeRerollChapter(state.rerollTarget.workId, state.rerollTarget.chIdx, { inline: false });
        }
      };
    }
    if ($('rerollWords') && $('rerollWordsCustom')) {
      $('rerollWords').onchange = () => {
        const isCustom = $('rerollWords').value === 'custom';
        $('rerollWordsCustom').hidden = !isCustom;
        if (isCustom && !$('rerollWordsCustom').value) $('rerollWordsCustom').value = '4000';
      };
    }

    // Edit chapter modal
    $('btnSaveChapter').onclick = () => saveEditedChapter();

    // Share modal
    $('btnShareDirect').onclick = () => executeShareDirect();
    $('btnSharePicker').onclick = () => executeSharePicker();

    // Reader appearance modal
    $('themePicker').onclick = async e => {
      const btn = e.target.closest('[data-theme]');
      if (!btn) return;
      state.settings.readerTheme = btn.dataset.theme;
      document.querySelectorAll('#themePicker .seg-btn').forEach(b => b.classList.toggle('is-active', b === btn));
      applyReaderTheme();
      await L.saveSettings(chiyao.x.kv, state.settings);
    };
    $('fontSizeRange').oninput = async e => {
      state.settings.readerFontSize = Number(e.target.value);
      $('fontSizeVal').textContent = e.target.value;
      applyReaderTheme();
      await L.saveSettings(chiyao.x.kv, state.settings);
    };
    $('lineHeightRange').oninput = async e => {
      state.settings.readerLineHeight = Number(e.target.value);
      $('lineHeightVal').textContent = e.target.value;
      applyReaderTheme();
      await L.saveSettings(chiyao.x.kv, state.settings);
    };

    // Settings modal
    $('setModel').onchange = () => saveSettingsChange();
    $('setDefaultStyle').onchange = () => saveSettingsChange();
    $('setShowExplicit').onchange = () => saveSettingsChange();
    $('setSkipAgeGate').onchange = () => saveSettingsChange();
    $('setCustomSysEnabled').onchange = () => saveSettingsChange();
    $('setCustomSysPrefix').oninput = () => saveSettingsChange();
    $('setCustomSysSuffix').oninput = () => saveSettingsChange();
    $('setAntiClichePromptOn').onchange = () => saveSettingsChange();
    $('setAntiClicheRegexOn').onchange = () => saveSettingsChange();
    $('setCustomRegexText').oninput = () => saveSettingsChange();
    $('setAntiClichePrompt').oninput = () => saveSettingsChange();
    $('btnResetAntiCliche').onclick = async () => {
      $('setAntiClichePrompt').value = L.DEFAULT_ANTI_CLICHE_PROMPT;
      await saveSettingsChange();
      toast('已恢复默认去八股禁令');
    };
    $('btnExportJson').onclick = () => exportBackup();
    $('btnImportJson').onclick = () => $('importFileInput').click();
    $('importFileInput').onchange = e => {
      if (e.target.files && e.target.files[0]) {
        importBackup(e.target.files[0]);
        e.target.value = '';
      }
    };

    // Modal close buttons & backdrop tap
    document.querySelectorAll('.modal-close').forEach(btn => {
      btn.onclick = () => closeModal(btn.dataset.close);
    });
    document.querySelectorAll('.modal-backdrop').forEach(bg => {
      bg.onclick = e => {
        if (e.target === bg) closeModal(bg.id);
      };
    });

    // Chiyao back gesture
    if (window.chiyao && typeof chiyao.onBack === 'function') {
      chiyao.onBack(() => {
        if (!$('readerScreen').hidden) {
          closeReader();
          return true;
        }
        if (state.tab !== 'plaza') {
          switchTab('plaza');
          return true;
        }
        return false;
      });
    }

    // Re-render dates when timezone or virtual calendar changes
    document.addEventListener('chiyao:zone', () => {
      if (state.tab === 'plaza') renderPlaza();
      if (state.tab === 'follow') renderFollow();
      if (state.readerWorkId) renderReader();
    });
  }

  /* ==================== BOOT ==================== */
  async function boot() {
    bindGlobalEvents();

    const [store, modelsRes, logistics] = await Promise.all([
      L.loadStore(chiyao.x.kv),
      chiyao.x.models().catch(() => ({ items: [], default: null })),
      L.loadWorldLogistics(fetch).catch(() => state.logistics)
    ]);

    state.works = store.works;
    state.styles = store.styles;
    state.settings = store.settings;
    state.models = Array.isArray(modelsRes.items) ? modelsRes.items : [];
    state.logistics = logistics;

    const worldName = (logistics.world && logistics.world.name) || '当前世界';
    const charCount = (logistics.chars || []).length;
    $('worldLabel').textContent = worldName + ' · ' + charCount + ' 位角色';

    updateFollowBadge();
    renderPlaza();
    renderCreateFormOptions();
    renderStyles();

    // Check URL params (when opened from chat card or notification)
    const params = new URLSearchParams(location.search);
    const openWorkId = params.get('work');
    const openCh = Number(params.get('ch')) || 0;
    if (openWorkId) {
      openReader(openWorkId, openCh);
    }

    // Check pending work jump from Roche chat card
    if (typeof onBootReady === 'function') {
      try {
        const pending = await onBootReady();
        if (pending && pending.workId) {
          openReader(pending.workId, Number(pending.chIdx) || 0);
        }
      } catch (_) {}
    }

    // Recover any background kept generation
    recoverPendingJob();
  }

  boot().catch(e => {
    toast('初始化失败：' + e.message, true);
  });

  }

  let activeCleanup = null;

  window.RochePlugin.register({
    id: PLUGIN_ID,
    name: "AO3 同人馆",
    version: "1.0.1",

    chat: {
      messageTypes: [
        {
          id: CARD_TYPE_ID,
          name: "AO3 同人卡片",
          scope: { conversationTypes: ["direct", "group"] },
          mount(container, message, roche) {
            ensureStyle();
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
                workId: (payload && payload.workId) || (message && message.cardData && message.cardData.workId) || "",
                chIdx: Number((payload && payload.chIdx) || (message && message.cardData && message.cardData.chIdx) || 0)
              };
              if (target.workId) {
                writeShared(PENDING_OPEN_KEY, target);
                if (roche && roche.storage && typeof roche.storage.set === "function") {
                  try { await roche.storage.set(PENDING_OPEN_KEY, target); } catch (_) {}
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
          ensureStyle();
          if (activeCleanup) {
            try { activeCleanup(); } catch (_) {}
            activeCleanup = null;
          }

          container.innerHTML = '<div class="roche-plugin-roche-ao3">' + TEMPLATE_HTML + '</div>';
          const rootEl = container.querySelector(".roche-plugin-roche-ao3");
          const adapter = createRocheAdapter(roche, rootEl);
          activeCleanup = adapter.cleanup;

          const onBootReady = async () => {
            let pending = null;
            try {
              if (roche.storage && typeof roche.storage.get === "function") {
                pending = await roche.storage.get(PENDING_OPEN_KEY);
              }
            } catch (_) {}
            if (!pending) pending = readShared(PENDING_OPEN_KEY);
            if (pending && pending.workId) {
              writeShared(PENDING_OPEN_KEY, null);
              try {
                if (roche.storage && typeof roche.storage.delete === "function") {
                  await roche.storage.delete(PENDING_OPEN_KEY);
                }
              } catch (_) {}
              return pending;
            }
            return null;
          };

          runOriginalApp(
            adapter.fakeWindow,
            adapter.scopedDoc,
            adapter.rocheChiyao,
            adapter.rocheFetch,
            adapter.fakeParent,
            adapter.fakeLocation,
            onBootReady
          );
        },

        async unmount(container) {
          if (activeCleanup) {
            try { activeCleanup(); } catch (_) {}
            activeCleanup = null;
          }
          const styleEl = document.getElementById(STYLE_ID);
          if (styleEl) styleEl.remove();
          container.replaceChildren();
        }
      }
    ]
  });
})();