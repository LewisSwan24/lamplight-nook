import type { TemplateId } from './templates';

/**
 * What is about somebody's health (docs/clinic.md). Such work is kept on the shelf like any other, and goes nowhere else by itself: not
 * into what the staff know about the user, the town's papers, the talk in the shops, or a phone. The kind says so, or the words do.
 * Plain patterns: a work wrongly taken for one is only talked about less. Pure.
 */
const WORDS: readonly RegExp[] = [
  /(?:头|肚子|胃|腰|背|膝盖|关节|嗓子|喉咙|牙|耳朵|眼睛|胸|胸口|小腿|腿|脖子|肩|肩膀|手腕|脚)(?:有点儿?|有些|一直|总是?|经常|老是?|还是|突然)*(?:很|好|特别)?(?:疼|痛|酸痛|发麻|肿)/,
  /发烧|低烧|高烧|咳嗽|拉肚子|腹泻|便秘|失眠|睡不着觉?|头晕|恶心想吐|偏头痛|过敏|皮疹|起疹子|湿疹|血压|血糖|血脂|胆固醇|尿酸|心率|心跳[快慢]|贫血|感冒|流感|炎症|症状|后遗症|副作用|疫苗/,
  /化验单|体检报告|检查报告|诊断书|病历|(?:降压|降糖|退烧|感冒|消炎|止疼|止痛|安眠|处方|抗生素).{0,2}药|(?:吃|停|换|开)了?(?:这种|这个|什么|哪种)?药|看医生|看病|看(?:什么|哪个)科|挂(?:什么|哪个)科/,
  /\b(?:headaches?|migraines?|stomach ?aches?|(?:back|chest|knee|neck|joint|stomach|tooth) ?(?:pain|ache)s?|sore throat|fever|cough(?:s|ing)?|diarrh\w+|constipat\w+|insomnia|can(?:no|['’])?t sleep|dizz(?:y|iness)|nausea\w*|rash(?:es)?|allerg(?:y|ies|ic)|eczema|an[a]?emi[ac]|flu)\b/i,
  /\b(?:blood (?:pressure|sugar|tests?)|cholesterol|heart rate|side effects?|symptoms?|diagnos\w+|antibiotics?|painkillers?|vaccin\w+|medications?|(?:my|his|her|their) medicines?|see a doctor|which doctor|test results from the (?:doctor|hospital|clinic))\b/i,
  /\b(?:my|his|her|their|mum's|mom's|dad's) (?:back|knee|neck|head|stomach|shoulder|foot|leg|throat|ear)s? (?:hurts?|aches?|is sore|is swollen)\b/i,
];
export const HEALTH = new RegExp(WORDS.map((w) => w.source).join('|'), 'i');
export const soundsHealthy = (words: string): boolean => HEALTH.test(words.normalize('NFKC'));

/** A commission about somebody's health, by its slip or by its name. */
export const aboutHealth = (c: { title: string; form?: { want: string; template?: string; demo?: boolean } }): boolean =>
  !c.form?.demo && (c.form?.template === ('health' satisfies TemplateId) || soundsHealthy(c.form?.want || c.title) || soundsHealthy(c.title));
