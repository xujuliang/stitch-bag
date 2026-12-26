// Classic script so the game runs offline without a local server.
const CFG={
 hp:32,thread:4,reserve:2,startCost:2,flaskUses:2,
 recovery:{battle:2,elite:4,pavilion:8,shrine:12},
 boss:{name:'鹿面山君',hp:135,moves:[
  {id:'attack',name:'踏祟',power:22},
  {id:'bell',name:'引魂铃',power:15},
  {id:'charge',name:'蓄势',power:0},
  {id:'heavy',name:'鹿角冲撞',power:31},
  {id:'bell',name:'引魂铃',power:15}
 ]},
 layout:{1:'coin',2:'seal',4:'moth',5:'flint',6:'knife',8:'gourd',9:'robe',10:'bell',13:'doll'},
 gear:{
  coin:{name:'铜钱剑',damage:5,tip:'造成 5 点伤害。'},
  seal:{name:'黄符',damage:2,vsBell:4,tip:'造成 2 点伤害。招魂或引魂铃回合，额外造成 4 点。同线下一件物品免受咒伤。'},
  moth:{name:'白蛾',boost:2,tip:'紧接的下一件物品主效果 +2。放在火石前可增加灼烧。'},
  flint:{name:'火石',ignite:2,tip:'下一件是骨柄刀或铜钱剑时，附加 2 层灼烧。相邻兵器伤害 +1。'},
  knife:{name:'骨柄刀',damage:4,tip:'造成 4 点伤害，敌人已有灼烧时再加 4。'},
  bell:{name:'铜铃',damage:3,guardBell:4,tip:'造成 3 点伤害。招魂或引魂铃回合，额外获得 4 点护甲。'},
  robe:{name:'绣衣',armor:3,tip:'获得 3 点护甲。本回合结束时清空。'},
  doll:{name:'纸人',armor:2,finish:2,tip:'获得 2 点护甲。作为本条线最后一件触发时，额外获得 2 点。'},
  gourd:{name:'葫芦',heal:5,tip:'每场 2 次，每次回复 5 点气血，满血也扣次数。用尽后仍可穿线、触发纹印。'}
 }
}
if(typeof module!=='undefined')module.exports=CFG
