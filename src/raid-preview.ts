// Static layout fixtures, not live encounter rules or score inputs.
export const encounters: Record<string, [string,string,string,string,string,string]> = {
  Binah:['BINAH','神性界之光','公义之火','净化之风','高防御','叠加不同来源的减防，再集中使用单体技能。'],
  Chesed:['CHESED','王座的呼唤','见识一下至高无上的权能吧','王，以慈悲为怀','核心开闭','用范围攻击清理守卫，核心暴露时切换到单体输出。'],
  ShiroKuro:['SHIROKURO','轰隆隆隆隆隆！！（白）','滚动滚动滚动！！（白）','突击！！！（黑）','移动避险','观察炸弹落点，提前给移动技能留出费用。'],
  Hieronymus:['HIERONYMUS','达玛苏的呼唤','武加大经典','狮子的救济','圣遗物','先治疗圣遗物，确认效果生效后再发动攻击。'],
  Kaiten:['KAITENFXMK0','超级虾米机关枪','盖世沙丁鱼导弹','极限锅盖盾牌','多段破盾','保留多段攻击，解除护盾后再集中输出。'],
  Perorodzilla:['PEROROZILLA','炽热光线','清凉水球','召唤佩洛洛小兵','多目标','让范围技能同时覆盖多个小兵，注意前排减防。'],
  HOD:['HOD','破坏 Type I','破坏 Type II','生成侵蚀之柱','控制累积','用控制技能累积控制时间，优先处理侵蚀之柱。'],
  Goz:['GOZ','看到了吗？','三光幻术','魔法硬币帽','分身辨识','确认本体位置，再使用集火技能切换目标。'],
  Gregorius:['EN0005','圣者的呢喃','肃穆的悔悟','格里高利圣咏','弱化计数','观察弱化效果数量，错开技能避免同时失效。'],
  Hovercraft:['WAKAMOSWIMSUIT','翡翠花占','心焦之霰弹','必中之榴弹','命中次数','前段保留控制技能，转场后提高攻击频率。'],
  Kurokage:['EN0006','猫鬼的地鸣','猫鬼的呜咽','呼唤化身的鬼哭','侵蚀累积','关注队伍生命状态，及时使用范围治疗。'],
  Geburah:['EN0010','通向真理之路','火中之水，水中之火','超越合理之勇猛','阶段转换','转场前检查剩余费用，避免增益在转场时失效。'],
  Yesod:['EN0013','净化之臂（红）','净化之臂（蓝）','崭新基础','部位切换','确认左右部位的状态，再决定集火目标。'],
  Drumbarka:['EN0022','异常分泌连锁','右刺击','左刺击','左右刺击','根据攻击方向调整站位，避开连续刺击。'],
  Nightmare:['EN0023','无法醒来的梦','站点便当速配服务','支配乘车区域','区域变化','留意乘车区域变化，优先保护后排。'],
}

const icons = import.meta.glob<string>('../images/skill/raid/*.webp',{eager:true,import:'default'})
export function skillIcon(prefix:string,i:number) {
  const suffix = prefix === 'EN0022' ? ['COMMON_PASSIVESKILL01','1P_EXSKILL01','1P_EXSKILL02'][i]
    : prefix === 'EN0023' ? ['Passive01','EkibenDrone_Passive01','Monkey_Passive01'][i]
    : `EXSKILL0${prefix === 'EN0005' ? 3-i : i+1}`
  return icons[`../images/skill/raid/SKILLICON_${prefix}_${suffix}.webp`]
}

const students: Record<number,[string,string]> = {
  10059:['未花','单体爆发'],10007:['真纪','降低防御'],10006:['伊织','多段输出'],
  10000:['爱露','范围爆发'],10019:['梓','单体爆发'],10020:['小春','范围治疗'],
  10033:['若藻','单体爆发'],10002:['晴奈','直线攻击'],10015:['爱丽丝','蓄力攻击'],
  10081:['紫','范围攻击'],10083:['桔梗','振动增益'],13013:['红叶','范围爆发'],
  13009:['椿','前排承伤'],10050:['心奈','单体治疗'],20008:['亚子','暴击增益'],
  20020:['日鞠','攻击增益'],26003:['芹娜','治疗移位'],26001:['小玉','范围增益'],
}
const cores:Record<string,number[]> = {
  重装甲:[10059,10007,10006],轻装甲:[10000,10019,10020],
  特殊装甲:[10033,10002,10015],弹力装甲:[10081,10083,13013],
}
const portraits = import.meta.glob<string>('../images/student/collection/{10059,10007,10006,10000,10019,10020,10033,10002,10015,10081,10083,13013,13009,10050,20008,20020,26003,26001}.webp',{eager:true,import:'default'})
export function lineup(armor:string,safe:boolean) {
  const [lead,second,third] = cores[armor]
  return [13009,lead,second,...(safe ? [10050,26003,26001] : [third,20008,20020])].map(id=>({
    id,name:students[id][0],role:students[id][1],image:portraits[`../images/student/collection/${id}.webp`],
  }))
}
