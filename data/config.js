// Classic script so the game runs offline without a local server.
const CFG={
 hp:40,maxChain:4,flaskUses:2,
 boss:{name:'鹿面山君',hp:68,moves:[
  {id:'attack',name:'踏祟',power:12},
  {id:'bell',name:'引魂铃',power:8}
 ]},
 layout:{1:'coin',2:'seal',4:'moth',5:'flint',6:'knife',8:'gourd',9:'robe',10:'bell',13:'doll'},
 gear:{
  coin:{name:'铜钱剑',damage:6,tip:'造成 6 点伤害。'},
  seal:{name:'黄符',damage:3,vsBell:4,tip:'造成 3 点伤害。山君将施放引魂铃时，额外造成 4 点。'},
  moth:{name:'白蛾',boost:2,tip:'紧接的下一件物品主效果 +2。放在火石前可增加灼烧。'},
  flint:{name:'火石',ignite:2,tip:'下一件是骨柄刀或铜钱剑时，附加 2 层灼烧。'},
  knife:{name:'骨柄刀',damage:5,tip:'造成 5 点伤害。紧接火石可以引燃。'},
  bell:{name:'铜铃',damage:3,guardBell:4,tip:'造成 3 点伤害。山君将施放引魂铃时，额外获得 4 点护甲。'},
  robe:{name:'绣衣',armor:5,tip:'获得 5 点护甲。本回合结束时清空。'},
  doll:{name:'纸人',armor:2,finish:5,tip:'获得 2 点护甲。作为最后一件触发时，额外获得 5 点。'},
  gourd:{name:'葫芦',heal:7,tip:'回复 7 点气血，每场最多两次。满血时不消耗。'}
 }
}
if(typeof module!=='undefined')module.exports=CFG
