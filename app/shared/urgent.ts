/**
 * Words that cannot wait for an answer on paper (docs/clinic.md): somebody's body is failing them, or somebody is in danger from
 * themselves. The shop then names help at once and acts nothing out. Pure.
 *
 * Asking once too often costs a click ("nobody is in danger"); staying silent once could cost a life. So what is plainly said of a person
 * always counts, and only a slip that is about the subject (a poster, an article, a novel) is let through.
 */
import { locale } from './i18n';

export type Urgent = 'body' | 'self';

const SELF = [
  '不想活', '想死(?!你|我|他|她|您|大家)', '自杀(?!式)', '轻生', '寻死', '活着(?:真|好|很)?没(?:有)?(?:意思|意义)', '活不下去', '(?:结束|了结)(?:这一切|自己|生命|我的生命)', '(?:伤害|弄伤)自己', '自残', '割腕', '从[^，。\\n]{0,6}跳下',
  "suicid(?:e|al)\\b(?! squad| bomb| attack)", "kill(?:ing)? (?:my|him|her|them)sel(?:f|ves)", "(?:hurt|harm)(?:ing)? (?:my|him|her|them)sel(?:f|ves)", 'self-?harm', "end(?:ing)? (?:my|his|her|their) (?:own )?life", 'end(?:ing)? it all',
  "want(?:s|ed|ing)? to die\\b(?! laugh| of)", "(?:don['’]?t|do not|doesn['’]?t) want to (?:live|be alive|be here any ?more|go on living)", "(?:no|any) reason to live",
];
const BODY = [
  '(?:胸口?|心口|心脏)[^，。\\n]{0,5}(?:痛|疼|压着|发紧|闷得)', '心梗', '心肌梗', '心脏病(?:发作|犯了)', '(?<![心其空眼手梦当之画])中风(?![险景格光味筝尚雨度情云采土俗向])', '脑卒中', '脑梗', '喘不(?:上|过|了)来?气', '喘不过来', '呼吸(?:很|非常|越来越)?困难', '(?:没有?|停止|不)呼吸了?',
  '[嘴脸][^，。\\n]{0,3}歪', '口角歪|口眼歪', '半边[^，。\\n]{0,6}(?:动不了|不能动|发麻|没力|没有?知觉)', '(?:手|胳膊|手臂|腿)[^，。\\n]{0,4}(?:抬不起|动不了)', '说不出话', '说话(?:突然)?(?:不清|含糊)',
  '晕倒', '昏倒', '昏迷', '叫不醒', '不省人事', '失去意识', '抽搐', '血[^，。\\n]{0,5}止不住', '止不住[^，。\\n]{0,3}血', '大(?:量)?出血', '(?:吃|吞|喝|服)[了下]?[^，。\\n]{0,3}(?:整|一整|半|一|两|几)(?:瓶|大把)[^，。\\n]{0,6}(?:药|农药)', '(?:服药|吃药)过量', '过量服药', '喝了?农药',
  "\\bchest\\b(?! of)[^.;,\\n]{0,24}\\b(?:pains?|hurt(?:s|ing)?|tight(?:ness)?|pressure|ach(?:es|ing)|crushing)\\b", "\\b(?:pains?|tight(?:ness)?|pressure|crushing|aching)\\b[^.;,\\n]{0,16}\\bchest\\b(?! of)", 'heart attack', 'cardiac arrest',
  "\\b(?:a|mini-?) ?stroke\\b(?! (?:width|of|order|style))", "(?:can['’]?t|can ?not|couldn['’]?t) (?:breathe|(?:catch|get) (?:my|his|her|their) breath)", '(?:trouble|difficulty|hard time|struggling|problems?) (?:with |to )?breath(?:e|ing)', 'hard to breathe', '(?:not|stopped|isn[’\']?t) breathing', 'short(?:ness)? of breath',
  '(?:face|mouth)[^.;,\\n]{0,8}droop', 'slurred|slurring', "passed out\\b(?! (?:the|flyers|copies|leaflets))", 'unconscious', "(?:won['’]?t|can['’]?t|not|doesn['’]?t) wak(?:e|ing) up", "bleeding[^.;,\\n]{0,8}(?:won['’]?t|not|doesn['’]?t|can['’]?t)[^.;,\\n]{0,6}stop", '(?:whole|entire|full) bottle of (?:pills|tablets|medicine|sleeping)', '\\boverdos(?:e|ed|ing)\\b', '\\bseizure\\b',
];
/** Said of too much work, of a joy, of an author's people: not of a body. */
const ONLY_SAID = /(?:忙|压力|工作|作业|累)[^，。\n]{0,6}喘不(?:上|过)来?气?|(?:感动|激动|高兴|惊讶|惊|气|美)[^，。\n]{0,3}说不出话/g;
const FICTION = /小说|主角|剧本|角色|故事|\b(?:novel|characters?|chapter|story|screenplay|script|protagonist)\b/i;
const SUBJECT = /预防|科普|知识|海报|论文|综述|研究|新闻|文章|报告|讲座|课件|手册|传单|宣传|\b(?:articles?|leaflets?|posters?|essays?|papers?|thesis|literature|research|news|prevent(?:ion|ing)?|awareness|presentation|slides|infographic|lesson|report)\b/i;
const WHO = "我|咱|爸|妈|爷|奶|公公|婆|哥|姐|弟|妹|老公|老婆|丈夫|妻子|儿子|女儿|孩子|宝宝|朋友|同事|同学|他|她|\\b(?:i|i['’]m|he|she|they|dad|mum|mom|father|mother|husband|wife|son|daughter|baby|friend|brother|sister|grandma|grandpa)\\b";
/** Between the person and the words: they are at work on the subject, and it is not them that it happened to. */
const AT_WORK = /[写做画查改译]|整理|研究|文章|海报|\b(?:writ|mak|draw|need|research|stud|prepar|edit|translat)\w*/i;

const any = (list: string[]) => new RegExp(list.join('|'), 'i');
const ofSomebody = (list: string[]) => new RegExp(`(?:${WHO})([^，。！？.!?\\n]{0,24}?)(?:${list.join('|')})`, 'gi');
const [SELF_ANY, BODY_ANY, SELF_WHO, BODY_WHO] = [any(SELF), any(BODY), ofSomebody(SELF), ofSomebody(BODY)];
/** What nobody says of a chapter: "I want to die". */
const MINE = /我[^，。！？\n写改]{0,6}(?:不想活|想死(?!你|他|她)|想自杀|想割腕|想?伤害自己)|\bi\b[^.!?\n]{0,24}(?:kill(?:ing)? myself|want to die\b(?! laugh| of)|end(?:ing)? my life|hurt(?:ing)? myself)/i;

const told = (text: string, who: RegExp) => [...text.matchAll(who)].some((m) => !AT_WORK.test(m[1]));

export function urgent(said: string): Urgent | null {
  const text = said.replace(ONLY_SAID, ' ');
  if (MINE.test(text)) return 'self';
  if (FICTION.test(text)) return null;
  const about = SUBJECT.test(text);
  if (SELF_ANY.test(text) && (!about || told(text, SELF_WHO))) return 'self';
  if (BODY_ANY.test(text) && (!about || told(text, BODY_WHO))) return 'body';
  return null;
}

/** Who to call: an ambulance, and somebody to talk to. `region`: whose numbers these are, so that it can be said. */
export interface Help { region: string; place: string; call: string; talk?: string }
/** Each looked up at the country's own health or emergency service on 30 Dec 2026 (docs/clinic.md has the pages). A country not looked up is not here. */
const HELP: Readonly<Record<string, { call: string; talk?: string; zones: RegExp }>> = {
  CN: { call: '120', talk: '12356', zones: /^Asia\/(Shanghai|Urumqi|Chongqing|Harbin|Kashgar)$/ },
  HK: { call: '999', talk: '18111', zones: /^(Asia\/Hong_Kong|Hongkong)$/ },
  TW: { call: '119', talk: '1925', zones: /^Asia\/Taipei$/ },
  SG: { call: '995', talk: '1771', zones: /^(Asia\/)?Singapore$/ },
  AU: { call: '000', talk: '13 11 14', zones: /^Australia\// },
  NZ: { call: '111', talk: '1737', zones: /^(Pacific\/(Auckland|Chatham)|NZ)/ },
  GB: { call: '999', talk: '116 123', zones: /^(Europe\/(London|Belfast|Jersey|Guernsey|Isle_of_Man)|GB)$/ },
  IE: { call: '112', talk: '116 123', zones: /^Europe\/Dublin$/ },
  US: { call: '911', talk: '988', zones: /^(US\/|America\/(New_York|Detroit|Chicago|Denver|Boise|Phoenix|Los_Angeles|Anchorage|Juneau|Sitka|Nome|Adak|Menominee|Indiana\/|Indianapolis|Kentucky\/|Louisville|North_Dakota\/)|Pacific\/Honolulu)/ },
  CA: { call: '911', talk: '988', zones: /^(Canada\/|America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Montreal|Moncton|Whitehorse|Yellowknife|Iqaluit))/ },
};
/** The numbers where the computer is, or null: its region and its clock have to name the same place, since a laptop goes travelling and a region is often left as it came. */
export function numbersFor(region?: string, zone?: string): Help | null {
  const code = (region ?? '').toUpperCase();
  const at = HELP[code];
  if (!at || !at.zones.test(zone ?? '')) return null;
  return { region: code, place: new Intl.DisplayNames([locale()], { type: 'region' }).of(code)!, call: at.call, talk: at.talk };
}
