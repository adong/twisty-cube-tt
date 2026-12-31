/* 中文 (Kit.lang). Names and the game's name stay as they are. */
(function () {
  const L = Kit.lang;
  L.keep([window.TC_TITLE, window.TC_TITLE.toUpperCase(), ...Kit.roster.list.map((c) => c.name), 'VS', 'W', 'A', 'S', 'D', 'T', 'Q', 'E', 'M', 'Esc', 'Enter']);
  L.add({
    '1 PLAYER': '单人', '2 PLAYERS': '双人', 'HOW DO YOU WANT TO PLAY?': '你想怎么玩？', SOLO: '自己玩', '3 cubes, how fast?': '三个魔方，看你多快！',
    'VS CPU': '和电脑比', EASY: '简单', NORMAL: '普通', MEDIUM: '中等', HARD: '困难', '🐣 EASY': '🐣 简单', '🔥 NORMAL': '🔥 普通',
    "WHO'S PLAYING?": '谁来玩？', 'GO!': '开始！', 'MIXED IT': '打乱的', 'SPACE': '空格', 'ENTER': '回车', 'PLAY AGAIN': '再玩一次',
    'SWIPE THE CUBE TO TURN IT!': '在魔方上滑一滑，就能转！', 'ALL 3 DONE!': '三个都完成啦！', 'HIGH FIVE! 🙌': '击掌！🙌', 'NEW BEST TIME!': '新纪录！',
    'THE CPU GETS HARDER!': '电脑要变厉害啦！', 'SO CLOSE! TRY AGAIN!': '就差一点！再来一次！', 'SCORE': '比分',
    Home: '主页', Pause: '暂停', 'Pause (P)': '暂停 (P)', 'Keep playing': '继续玩', 'Start again': '重新开始', 'High five! (T)': '击掌！(T)', 'Call your brother (T)': '叫兄弟来帮忙 (T)', 'Call your brother': '叫兄弟来帮忙',
    'Move the yellow square': '移动黄色方框', Up: '上', Down: '下', Left: '左', Right: '右', 'Who are you?': '你是谁？', Before: '上一个', Next: '下一个', cube: '魔方',
    'Player 1': '玩家 1', 'Player 2': '玩家 2', 'turn the column up · down': '这一列往上转 · 往下转', 'turn the row left · right': '这一行往左转 · 往右转',
    'hold it to move the yellow square': '按住，移动黄色方框', 'hold it to peek: back · underneath': '按住，偷看：后面 · 下面', 'call your brother (2 players: high five)': '叫兄弟来帮忙（双人：击掌）',
    'start screen: 1 player · 2 players · my cube': '开始画面：单人 · 双人 · 我的魔方', 'my cube: pick a colour · flip': '我的魔方：选颜色 · 翻过来', 'my cube: next turn · one turn back': '我的魔方：下一步 · 退一步',
    '🎨 SOLVE MY CUBE': '🎨 帮我还原魔方', 'COLOUR YOUR CUBE!': '给魔方涂颜色！', 'White on top, green in front': '白色在上面，绿色在前面', 'Now turn it over: yellow on top, orange in front': '翻过来：黄色在上面，橙色在前面',
    FLIP: '翻过来', 'SOLVE IT!': '开始还原！', 'NOW FLIP IT!': '现在翻过来！', 'ALL COLOURED!': '都涂好啦！', 'CHECK THE WIGGLY PIECES!': '看看晃动的小块，颜色对吗？', 'SOMETHING IS MIXED UP. CHECK THE COLOURS!': '有地方涂错了，再检查一下颜色！',
    'YOUR CUBE IS ALREADY SOLVED!': '你的魔方已经还原啦！', 'THE MIDDLE ONES STAY!': '中间的颜色不会变！', 'COLOUR ALL 6 SIDES FIRST!': '先把 6 面都涂好！', 'Hold your cube: white on top, green in front': '拿好魔方：白色在上面，绿色在前面',
    'Start with a clean cube': '全部擦掉', 'Try a random cube': '随便来一个', 'One turn back': '退一步', 'I did it! Next turn': '转好了！下一步', 'Change the colours': '改颜色', White: '白色', Yellow: '黄色', Red: '红色', Orange: '橙色', Green: '绿色', Blue: '蓝色', 'NEXT ▶': '下一步 ▶', 'Space or F': '空格或 F', 'P or Esc · M': 'P 或 Esc · M',
    'Make every side of the cube one colour. The yellow square shows which column and row you turn. In 1 player both sets of keys work.': '把魔方的每一面都变成同一种颜色。黄色方框告诉你会转哪一列、哪一行。单人时两套按键都能用。',
    'Swipe the cube to turn it. Drag next to the cube to look around. Tap your brother for the next turn.': '在魔方上滑动就能转。在魔方旁边拖动，可以看看别的面。点兄弟的头像，他会告诉你下一步。',
  });
  const LV = { EASY: '简单', MEDIUM: '中等', HARD: '困难' }, DIR = { UP: '往上', DOWN: '往下', LEFT: '往左', RIGHT: '往右' };
  L.rule(/^(✅ |🔒 )?(EASY|MEDIUM|HARD)( \d+:\d\d)?$/, (m, a, l, t) => `${a || ''}${LV[l]}${t || ''}`);
  L.rule(/^(EASY|MEDIUM|HARD) DONE! (.+)$/, (m, l, t) => `${LV[l]}完成！${t}`);
  const CO = { WHITE: '白色', YELLOW: '黄色', RED: '红色', ORANGE: '橙色', GREEN: '绿色', BLUE: '蓝色' };
  L.rule(/^TURN THE (\S+) SIDE$/, (m, c) => `转${CO[c]}那一面`);
  L.rule(/^ALL 9 (\S+) ONES ARE USED!$/, (m, c) => `9 个${CO[c]}都用完啦！`);
  L.rule(/^(\S+) FIXED IT!$/, '$1 还原成功啦！');
  L.rule(/^(\d+) TURNS$/, '一共 $1 步');
  L.rule(/^(\S+) IS MIXING IT!$/, '$1 正在打乱魔方！');
  L.rule(/^(\S+) · CPU$/, '$1 · 电脑');
  L.rule(/^(\S+) DID IT!$/, '$1 完成啦！');
  L.rule(/^YOU DID IT, (\S+)!$/, '$1，你成功啦！');
  L.rule(/^(\S+) WINS!$/, '$1 赢啦！');
  L.rule(/^(\S+) WAS FASTER!$/, '$1 更快一点！');
  L.rule(/^BEST (.+)$/, '最快 $1');
  L.rule(/^(\S+) SAYS: TURN IT (\S+)!$/, (m, w, d) => `${w} 说：${DIR[d]}转！`);
  L.rule(/^([A-Z]+ \d+ : \d+ [A-Z]+)$/, '$1');
})();
