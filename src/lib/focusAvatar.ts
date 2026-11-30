export const AVATAR_SKINS = [0xe9b38d,0xc08b65,0x875b43,0xf1c6a3];
export const AVATAR_HAIR = [0x49362d,0x292d31,0xb68a50,0xb6aba0];
export const AVATAR_PANTS = [0x39484d,0x294b70,0x776550,0x60645c];
export const AVATAR_SHIRTS = [0x589f95,0xcd8975,0xc6a15c,0x839c68,0xa49bbf,0x7b9ebf,0x9aa96b,0xcc9baa];
export const avatarHex = (color:number) => '#' + color.toString(16).padStart(6,'0');

export const FLAG_REGIONS = ('AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW').split(' ');
const regionSet = new Set(FLAG_REGIONS);
export const normalizeAvatarFlag = (value:unknown):string => typeof value==='string' && regionSet.has(value) ? value : '';
export function avatarFlagGlyph(value:unknown) {
  const code=normalizeAvatarFlag(value);
  return code ? String.fromCodePoint(...Array.from(code,c=>0x1f1e6 + c.charCodeAt(0)-65)) : '';
}
export const avatarExtrasCopy = {
  he:['דגל ליד השם בחדר','ללא דגל','צבע החולצה','מבט מהחלון'],
  en:['Flag beside your name in the room','No flag','Shirt colour','Window view'],
  ar:['علم بجوار اسمك في الغرفة','بلا علم','لون القميص','منظر من النافذة'],
  ru:['Флаг рядом с именем в комнате','Без флага','Цвет рубашки','Вид из окна'],
  es:['Bandera junto a tu nombre en la sala','Sin bandera','Color de la camisa','Vista desde la ventana'],
  zh:['房间内名字旁的旗帜','不显示旗帜','上衣颜色','窗外视角'],
} as const;
export type AvatarDesign = {shirt:number;skin:number;hair:number;cut:number;accessory:number;pants:number};
export function normalizeAvatarStyle(value:unknown):number {
  return typeof value==='number'&&Number.isInteger(value)&&value>=0&&value<4616?value:0;
}
export function decodeAvatar(value:unknown):AvatarDesign {
  const style=normalizeAvatarStyle(value);
  if(style<8)return {shirt:style,skin:style%4,hair:style%3?0:1,cut:0,accessory:0,pants:0};
  let bits=style-8;
  const take=(base:number)=>{const digit=bits%base;bits=Math.floor(bits/base);return digit;};
  return {shirt:take(8),skin:take(4),hair:take(4),cut:take(3),accessory:take(3),pants:take(4)};
}
export function encodeAvatar(design:AvatarDesign):number {
  const fields:[number,number][]=[[design.pants,4],[design.accessory,3],[design.cut,3],[design.hair,4],[design.skin,4],[design.shirt,8]];
  return 8+fields.reduce((value,[digit,base])=>value*base+Math.max(0,Math.min(base-1,Math.trunc(digit)||0)),0);
}
export const avatarEditorCopy={
  he:['עיצוב אישי','גוון עור','צבע שיער','תסרוקת','אביזר','מכנסיים','קצר','ארוך','ללא שיער','אוזניות','משקפיים','ללא אביזר'],
  en:['Customize','Skin tone','Hair color','Hairstyle','Accessory','Trousers','Short','Long','No hair','Headphones','Glasses','No accessory'],
  es:['Personalizar','Piel','Color de pelo','Peinado','Accesorio','Pantalones','Corto','Largo','Sin pelo','Auriculares','Gafas','Sin accesorio'],
  zh:['自定义','肤色','发色','发型','配饰','裤子','短发','长发','无发','耳机','眼镜','无配饰'],
  ar:['تخصيص','لون البشرة','لون الشعر','تسريحة','إكسسوار','بنطال','قصير','طويل','بدون شعر','سماعات','نظارات','بدون إكسسوار'],
  ru:['Настройка','Тон кожи','Цвет волос','Причёска','Аксессуар','Брюки','Короткие','Длинные','Без волос','Наушники','Очки','Без аксессуара'],
};
