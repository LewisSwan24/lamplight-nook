import { HEALTH } from './health';
import type { TemplateId } from './templates';

/**
 * Which kind of commission a wish sounds like (plan-2.1.md K531), by the words people use for the thing itself. The first
 * that fits is the one, so the narrow ones stand before the wide ones. Only a guess: the slip asks, and changes nothing by itself. Pure.
 */
const LIKE: readonly (readonly [TemplateId, RegExp])[] = [
  // Something on paper or on a screen, into a book of one's own (docs/copied.md).
  ['copyin', /(?:抄|记|录|登记|填|放|写)(?:进|入|到).{0,10}(?:本子|账本|日历|月历|作业|预订本|成绩册|菜谱本|存货|备忘板|通讯录|卡片|固定的时间|要买的|要付的)|\b(?:copy|put|enter|log|type|add) .{1,40}\b(?:into|in|to) (?:my|our|the) (?:(?:small )?accounts|calendar|ledger|books?|bookings|stock|contacts|timetable|recipe book|marks|notes|homework|shopping list)\b/i],
  ['tidy', /(?:整理|收拾|归类).{0,8}(?:文件夹|文件|桌面|下载)|\b(?:tidy|sort|clean up|organi[sz]e) .{0,20}(?:folder|files|downloads|desktop)\b/i],
  ['repair', /(?:修|改|解决).{0,8}(?:代码|bug|报错|程序)|\bfix .{0,24}(?:code|bug|error|tests?)\b/i],
  ['resume', /简历|履历|\b(?:résumé|resume|cv|curriculum vitae)\b/i],
  ['allergycard', /忌口|过敏卡|\b(?:allergy|food) card\b/i],
  ['flowercard', /花卡|\bflower card\b/i],
  ['invitation', /请柬|邀请函|请帖|\binvitations?\b/i],
  ['card', /贺卡|生日卡|感谢卡|贺年卡|\b(?:birthday|greeting|thank[- ]you|christmas) cards?\b/i],
  ['certificate', /奖状|证书(?!考)|\bcertificates?\b/i],
  ['mealplan', /一周(?:的)?(?:菜单|吃什么|三餐|食谱)|\b(?:meal plan|week(?:'s|ly) (?:meals|menu))\b/i],
  ['menu', /菜单|酒水单|\bmenu\b/i],
  ['recipe', /食谱|菜谱|做法|\brecipes?\b/i],
  ['pricelist', /价目表|价格表|\bprice list\b/i],
  ['quote', /报价单|报价|\b(?:quotation|quote for|estimate for)\b/i],
  ['costing', /算(?:一算|算|一下)?成本|成本(?:核算|表)|\bwhat (?:it|this) costs\b/i],
  ['stocktake', /盘点|库存表|\b(?:stock ?take|stock list|inventory)\b/i],
  ['minutes', /会议纪要|会议记录|\b(?:meeting )?minutes of\b|\bmeeting (?:minutes|notes)\b/i],
  ['speech', /演讲稿|讲话稿|发言稿|致辞|主持稿|\b(?:speech|toast)\b/i],
  ['interview', /采访提纲|访谈提纲|采访问题|\binterview questions\b/i],
  ['complaint', /投诉|讨个说法|维权|\bcomplaints?\b/i],
  ['replies', /回信|怎么回(?:他|她|复)|\breply to\b/i],
  ['newsletter', /简报|周报|月报|\bnewsletters?\b/i],
  ['notice', /通知|公告|告示|\bnotice\b/i],
  ['programme', /节目单|\bprogramme\b|\bprogram for (?:the|a) (?:concert|show|event)\b/i],
  ['studyplan', /学习计划|复习计划|备考计划|\bstudy (?:plan|schedule)\b/i],
  ['timetable', /课程表|课表|\btimetable\b/i],
  ['travel', /旅行|旅游|攻略|行程|\b(?:trip|travel|itinerary)\b/i],
  ['partyplan', /请客|聚会(?:筹备|准备)|\b(?:dinner party|having people over)\b/i],
  ['moving', /搬家|\bmoving (?:house|home|checklist)\b/i],
  ['errand', /办事(?:清单)?|办.{1,6}(?:要带|带什么|材料)|\bwhat to bring\b/i],
  ['planting', /种植计划|种菜计划|\bplanting plan\b/i], ['plantcare', /养护卡|怎么养|\bplant care\b/i],
  ['floorplan', /房间布置|家具摆|\b(?:room layout|floor ?plan)\b/i],
  ['familytree', /家谱|族谱|\bfamily tree\b/i],
  ['timeline', /年表|时间线|时间轴|\btimeline\b/i],
  ['yearbook', /年度(?:回顾|总结)|\byear in review\b/i],
  ['remembrance', /纪念页|悼念|追思|\bin memory of\b/i],
  ['glossary', /词汇表|术语表|\bglossary\b/i], ['phrases', /会话单|常用(?:外语|日语|英语)句|\bphrase ?(?:book|s for)\b/i],
  ['flashcards', /复习卡|抽认卡|\bflash ?cards?\b/i], ['quizgame', /小测验|测验题|\bquiz\b/i],
  ['booklist', /书单|\b(?:reading|book) list\b/i], ['notes', /读书笔记|读后感|\b(?:reading|book) notes\b/i],
  ['picturebook', /绘本|\bpicture book\b/i], ['bedtime', /睡前故事|\bbedtime stor(?:y|ies)\b/i], ['comic', /漫画|\bcomics?\b/i], ['colouring', /涂色|填色|\bcolou?ring\b/i],
  ['zine', /折页|小册子|\bzine\b/i], ['labels', /标签|\blabels\b/i], ['bookmarks', /书签|\bbookmarks?\b/i],
  ['logo', /标志|图标|\blogo\b/i], ['wallpaper', /壁纸|\bwallpapers?\b/i], ['poster', /海报|传单|宣传单|\b(?:poster|flyer)s?\b/i], ['infographic', /一图看懂|信息图|\binfographics?\b/i],
  ['slides', /PPT|幻灯片|演示文稿|\b(?:slides?|slide deck|powerpoint|presentation)\b/i],
  ['dashboard', /看板|仪表盘|\bdashboard\b/i], ['chart', /图表|柱状图|折线图|饼图|\bcharts?\b/i],
  ['form', /问卷|登记表|报名表|\b(?:survey|questionnaire|sign-?up form|registration form)\b/i],
  ['messagebook', /留言(?:册|簿|本)|\bguest ?book\b/i],
  ['ledgerbook', /家庭账本|\bfamily ledger\b/i], ['minigame', /小游戏|\b(?:mini|small|little|simple) game\b/i],
  ['explainer', /互动讲解|\binteractive explain(?:er|ation)\b/i], ['howto', /说明书|操作步骤|使用说明|\b(?:how-?to guide|instructions for|user guide)\b/i],
  ['album', /相册|\b(?:photo )?album\b/i],
  ['letter', /写(?:一)?封.{0,12}信|求职信|感谢信|推荐信|\b(?:cover|thank-you|recommendation) letter\b|\bwrite (?:a|an) .{0,20}(?:letter|email)\b/i],
  ['sheet', /表格|\bexcel\b|\bspreadsheet\b/i],
  ['page', /网页|网站|\b(?:web ?page|web ?site|landing page)\b/i],
  ['health', HEALTH],
  ['research', /查(?:一查|查|一下)?资料|调研|综述|\bresearch\b/i],
  ['document', /\bword\b|文档|\bdocument\b/i],
  ['plan', /计划|规划|\bplan\b/i],
];
const NOT = /^(?:不要|别)|(?:帮我)?(?:翻译|改|修改|润色|检查).{0,8}(?:这份|这封|这张|这个|我的)|\b(?:translate|proofread|fix|edit) (?:this|my)\b/i;
export function kindLike(want: string): TemplateId | null {
  const said = want.normalize('NFKC').trim();
  if ([...said].length < 3 || (NOT.test(said) && !/代码|bug|报错|程序|\bcode\b/i.test(said))) return null;
  // What stands first is what is wanted; the rest is about it.
  const hits = LIKE.flatMap(([id, re], i) => { const m = re.exec(said); return m ? [{ id, at: m.index, i }] : []; });
  // "做一份旅行计划的 PPT": in Chinese the thing itself comes last in its clause, in English first.
  const clause = said.split(/[。！？!?\n；;，,]/)[0];
  const inFirst = hits.filter((h) => h.at < clause.length);
  if (/[\u4e00-\u9fff]/.test(clause)) {
    const of = inFirst.length > 1 ? /(?:做成|写成|画成|整理成|排成|变成)(.{1,14})$/.exec(clause)?.[1] ?? /.+的([^的]{1,12})$/.exec(clause)?.[1] : undefined;
    const tail = of && LIKE.find(([, re]) => re.test(of));
    if (tail) return tail[0];
    return (inFirst.length ? inFirst : hits).sort((a, b) => a.i - b.i)[0]?.id ?? null;
  }
  // "a website for my cafe with a menu" is a website; "plan" and "document" say little by themselves.
  const wide = (id: TemplateId) => Number(id === 'plan' || id === 'document' || id === 'research' || id === 'health');
  return (inFirst.length ? inFirst : hits).sort((a, b) => wide(a.id) - wide(b.id) || a.at - b.at || a.i - b.i)[0]?.id ?? null;
}
