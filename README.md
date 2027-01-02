# Instant Creative Lab ｜ 用文本和本地计算做创作实验

**研究问题**　当 ChatGPT 共享额度耗尽，只有 Instant 文本对话可用时，一个人能在多短时间内，靠模型写出的代码和普通电脑做出愿意保留的作品？

第一轮研究五种作品。用同一片黄昏海岸做静态插画、循环动画、航道小游戏、声音驱动的海面和三维灯塔。共用题材便于观察同一个创意换一种表现方式后，哪些部分可以复用，哪些必须重做。

> 当前进度 · 2027-01-02<br>
> 本文附有一份只依赖 Python 标准库的基线脚本，已在 Python 3.12.16 下运行。它验证了五项技术步骤。**尚未在共享额度归零的 Instant 会话中完成独立试验**，暂时无法判断 Instant 的首轮成功率、修改成本和作品质量。

## 海岸作品集

[下载仓库](https://github.com/Resker666/instant-creative-lab/archive/refs/heads/main.zip) 并解压，双击 [index.html](index.html) 可离线体验四十五轮作品。第四十五轮《两位船长》里，小满和阿墨会自己出海、让航、结伴或拒绝。选同一张潮表，只切换船间电台，看看谁能在天亮前到家。[看 78 秒样片](studies/45-skippers/sample.mp4) 或下载 [skippers.html](studies/45-skippers/skippers.html) 从岸上给他们建议。

[第一轮 · 五项基线](REVIEW.md)　[第二轮 · 三秒潮汐](studies/02-tide/README.md)　[第三轮 · 雾港引航](studies/03-fog-port/README.md)　[第四轮 · 归航灯塔](studies/04-beacon/README.md)　[第五轮 · 海风来信](studies/05-red-scarf/README.md)　[第六轮 · 雾中回信](studies/06-reply/README.md)　[第七轮 · 候潮岛](studies/07-watch/README.md)　[第八轮 · 群岛夜邮](studies/08-passage/README.md)　[第九轮 · 潮汐商会](studies/09-trade/README.md)　[第十轮 · 灯下之约](studies/10-pact/README.md)　[第十一轮 · 群岛回声](studies/11-echo/README.md)　[第十二轮 · 群岛春秋](studies/12-seasons/README.md)　[第十三轮 · 潮汐学堂](studies/13-academy/README.md)　[第十四轮 · 灯塔传书](studies/14-legacy/README.md)　[第十五轮 · 海风工坊](studies/15-works/README.md)　[第十六轮 · 潮纹译馆](studies/16-glyph/README.md)　[第十七轮 · 白贝集市](studies/17-market/README.md)　[第十八轮 · 白帆钱庄](studies/18-bank/README.md)　[第十九轮 · 四岛清算所](studies/19-links/README.md)　[第二十轮 · 群岛互保社](studies/20-mutual/README.md)　[第二十一轮 · 四岛续保夜](studies/21-renew/README.md)　[第二十二轮 · 雾港旧船行](studies/22-hulls/README.md)　[第二十三轮 · 深蓝拍卖行](studies/23-wreck/README.md)　[第二十四轮 · 双灯海峡](studies/24-strait/README.md)　[第二十五轮 · 回声电报局](studies/25-relay/README.md)　[第二十六轮 · 逐潮预报台](studies/26-forecast/README.md)　[第二十七轮 · 双湾捷径](studies/27-shortcut/README.md)　[第二十八轮 · 白贝收费站](studies/28-toll/README.md)　[第二十九轮 · 双湾通行证](studies/29-priority/README.md)　[第三十轮 · 红印验货所](studies/30-customs/README.md)　[第三十一轮 · 蓝印申诉庭](studies/31-appeal/README.md)　[第三十二轮 · 潮痕档案馆](studies/32-records/README.md)　[第三十三轮 · 雾灯巡查队](studies/33-foglight/README.md)　[第三十四轮 · 换潮钟楼](studies/34-memory/README.md)　[第三十五轮 · 双湾议事厅](studies/35-council/README.md)　[第三十六轮 · 十灯寻舟](studies/36-signals/README.md)　[第三十七轮 · 雾角听潮站](studies/37-soundings/README.md)　[第三十八轮 · 阿橘观雾记](studies/38-journal/README.md)　[第三十九轮 · 阿橘的复听亭](studies/39-replay/README.md)　[第四十轮 · 阿橘的千分夜](studies/40-target/README.md)　[第四十一轮 · 阿橘的十二夜](studies/41-cinema/README.md)　[第四十二轮 · 隔海的灯](studies/42-duet/README.md)　[第四十三轮 · 如果那夜](studies/43-fork/README.md)　[第四十四轮 · 你又回来了](studies/44-keepsake/README.md)　[第四十五轮 · 两位船长](studies/45-skippers/README.md)

[![两位船长，小满和阿墨在日落时出航](studies/45-skippers/poster.png)](studies/45-skippers/README.md)

[第四十五轮玩法与自主行动实验](studies/45-skippers/README.md) · [78 秒样片](studies/45-skippers/sample.mp4) · [决策依据](studies/45-skippers/explained.png) · [开关电台的对照](studies/45-skippers/compare.png) · [核算摘要](studies/45-skippers/checks.json) · [第四十五轮独立试验单](studies/45-skippers/TRIAL.md)

[第四十四轮玩法与角色记忆实验](studies/44-keepsake/README.md) · [对照样片](studies/44-keepsake/sample.mp4) · [领航画面](studies/44-keepsake/memory.png) · [手机画面](studies/44-keepsake/mobile.png) · [核算摘要](studies/44-keepsake/checks.json) · [第四十四轮独立试验单](studies/44-keepsake/TRIAL.md)

[第四十三轮玩法与互动电影实验](studies/43-fork/README.md) · [单线样片](studies/43-fork/single.mp4) · [平行样片](studies/43-fork/pair.mp4) · [手机画面](studies/43-fork/mobile.png) · [核算摘要](studies/43-fork/checks.json) · [第四十三轮独立试验单](studies/43-fork/TRIAL.md)

[第四十二轮玩法与双视角实验](studies/42-duet/README.md) · [双屏样片](studies/42-duet/sample.mp4) · [第一夜](studies/42-duet/first.png) · [手机画面](studies/42-duet/mobile.png) · [核算摘要](studies/42-duet/checks.json) · [第四十二轮独立试验单](studies/42-duet/TRIAL.md)

[第四十一轮玩法与自动剪辑实验](studies/41-cinema/README.md) · [示范短片](studies/41-cinema/sample.mp4) · [复听特写](studies/41-cinema/replay.png) · [手机画面](studies/41-cinema/mobile.png) · [核算摘要](studies/41-cinema/checks.json) · [第四十一轮独立试验单](studies/41-cinema/TRIAL.md)

[第四十轮玩法与达标概率实验](studies/40-target/README.md) · [达标率曲线](studies/40-target/curve.png) · [同局对照](studies/40-target/paired.png) · [搜救海报](studies/40-target/card.png) · [核算摘要](studies/40-target/checks.json) · [第四十轮独立试验单](studies/40-target/TRIAL.md)

[第三十九轮玩法与信息价值实验](studies/39-replay/README.md) · [复听分支](studies/39-replay/ledger.png) · [同局胜负](studies/39-replay/duel.png) · [搜救海报](studies/39-replay/card.png) · [核算摘要](studies/39-replay/checks.json) · [第三十九轮独立试验单](studies/39-replay/TRIAL.md)

[第三十八轮玩法与贝叶斯学习实验](studies/38-journal/README.md) · [信任曲线](studies/38-journal/curve.png) · [搜救海报](studies/38-journal/card.png) · [核算摘要](studies/38-journal/checks.json) · [第三十八轮独立试验单](studies/38-journal/TRIAL.md)

[第三十七轮玩法与共同误差实验](studies/37-soundings/README.md) · [听潮站海报](studies/37-soundings/card.png) · [雾况与搜救数据](studies/37-soundings/checks.json) · [第三十七轮独立试验单](studies/37-soundings/TRIAL.md)

[第三十六轮玩法与重复投票实验](studies/36-signals/README.md) · [搜救海报](studies/36-signals/card.png) · [转报与误合并数据](studies/36-signals/checks.json) · [第三十六轮独立试验单](studies/36-signals/TRIAL.md)

[第三十五轮玩法与专家投票实验](studies/35-council/README.md) · [议事厅战报海报](studies/35-council/card.png) · [票权与分差数据](studies/35-council/checks.json) · [第三十五轮独立试验单](studies/35-council/TRIAL.md)

[第三十四轮玩法与记忆衰减实验](studies/34-memory/README.md) · [钟楼战报海报](studies/34-memory/card.png) · [换向与误报数据](studies/34-memory/checks.json) · [第三十四轮独立试验单](studies/34-memory/TRIAL.md)

[第三十三轮玩法与选择性标签实验](studies/33-foglight/README.md) · [巡查海报](studies/33-foglight/card.png) · [策略对照数据](studies/33-foglight/checks.json) · [第三十三轮独立试验单](studies/33-foglight/TRIAL.md)

[第三十二轮玩法与历史记录实验](studies/32-records/README.md) · [双档案海报](studies/32-records/card.png) · [抽查与误罚数据](studies/32-records/checks.json) · [第三十二轮独立试验单](studies/32-records/TRIAL.md)

[第三十一轮玩法与误判实验](studies/31-appeal/README.md) · [复检对照海报](studies/31-appeal/card.png) · [申诉与赔偿数据](studies/31-appeal/checks.json) · [第三十一轮独立试验单](studies/31-appeal/TRIAL.md)

[第三十轮玩法与申报激励实验](studies/30-customs/README.md) · [开局对照海报](studies/30-customs/card.png) · [抽签与排班数据](studies/30-customs/checks.json) · [第三十轮独立试验单](studies/30-customs/TRIAL.md)

[第二十九轮玩法与效率公平实验](studies/29-priority/README.md) · [同价对照海报](studies/29-priority/card.png) · [发证与调度数据](studies/29-priority/checks.json) · [第二十九轮独立试验单](studies/29-priority/TRIAL.md)

[第二十八轮玩法与拥堵收费实验](studies/28-toll/README.md) · [收费对照海报](studies/28-toll/card.png) · [定价与返还数据](studies/28-toll/checks.json) · [第二十八轮独立试验单](studies/28-toll/TRIAL.md)

[第二十七轮玩法与布雷斯悖论实验](studies/27-shortcut/README.md) · [捷径对照海报](studies/27-shortcut/card.png) · [航线与限流数据](studies/27-shortcut/checks.json) · [第二十七轮独立试验单](studies/27-shortcut/TRIAL.md)

[第二十六轮玩法与预报反馈实验](studies/26-forecast/README.md) · [六潮结算海报](studies/26-forecast/card.png) · [预报与分流对照数据](studies/26-forecast/checks.json) · [第二十六轮独立试验单](studies/26-forecast/TRIAL.md)

[第二十五轮玩法与信息同源实验](studies/25-relay/README.md) · [六航收支海报](studies/25-relay/card.png) · [查证与选航对照数据](studies/25-relay/checks.json) · [第二十五轮独立试验单](studies/25-relay/TRIAL.md)

[第二十四轮玩法与信息瀑布实验](studies/24-strait/README.md) · [九船航迹海报](studies/24-strait/card.png) · [五种走法对照数据](studies/24-strait/checks.json) · [第二十四轮独立试验单](studies/24-strait/TRIAL.md)

[第二十三轮玩法与赢家诅咒实验](studies/23-wreck/README.md) · [八场打捞日志](studies/23-wreck/card.png) · [三种拍卖对照数据](studies/23-wreck/checks.json) · [第二十三轮独立试验单](studies/23-wreck/TRIAL.md)

[第二十二轮玩法与柠檬市场实验](studies/22-hulls/README.md) · [六日收船海报](studies/22-hulls/card.png) · [验船、信誉与保修对照数据](studies/22-hulls/checks.json) · [第二十二轮独立试验单](studies/22-hulls/TRIAL.md)

[第二十一轮玩法与逆向选择实验](studies/21-renew/README.md) · [六季续保海报](studies/21-renew/card.png) · [报价与补贴对照数据](studies/21-renew/checks.json) · [第二十一轮独立试验单](studies/21-renew/TRIAL.md)

[第二十轮玩法与道德风险实验](studies/20-mutual/README.md) · [十季赔付海报](studies/20-mutual/card.png) · [保单与航线对照数据](studies/20-mutual/checks.json) · [第二十轮独立试验单](studies/20-mutual/TRIAL.md)

[第十九轮玩法与债务传染实验](studies/19-links/README.md) · [救助后的结算图](studies/19-links/card.png) · [航线与拨款对照数据](studies/19-links/checks.json) · [第十九轮独立试验单](studies/19-links/TRIAL.md)

[第十八轮玩法与挤兑实验](studies/18-bank/README.md) · [十二日清算单](studies/18-bank/card.png) · [经营与传闻对照数据](studies/18-bank/checks.json) · [第十八轮独立试验单](studies/18-bank/TRIAL.md)

[第十七轮玩法与货币实验](studies/17-market/README.md) · [一枚白贝的旅程](studies/17-market/card.png) · [六种交易方式的对照结果](studies/17-market/checks.json) · [第十七轮独立试验单](studies/17-market/TRIAL.md)

[第十六轮玩法与字义实验](studies/16-glyph/README.md) · [六种通信方式的对照结果](studies/16-glyph/checks.json) · [第十六轮独立试验单](studies/16-glyph/TRIAL.md)

[第十五轮玩法与发明实验](studies/15-works/README.md) · [五种安排的对照结果](studies/15-works/checks.json) · [第十五轮独立试验单](studies/15-works/TRIAL.md)

[第十四轮玩法与传承实验](studies/14-legacy/README.md) · [128 份日历的传法对照](studies/14-legacy/checks.json) · [第十四轮独立试验单](studies/14-legacy/TRIAL.md)

[第十三轮玩法与学习实验](studies/13-academy/README.md) · [四种学习方式的对照结果](studies/13-academy/checks.json) · [第十三轮独立试验单](studies/13-academy/TRIAL.md)

[第十二轮玩法与自治实验](studies/12-seasons/README.md) · [128 份天气日历的对照结果](studies/12-seasons/checks.json) · [第十二轮独立试验单](studies/12-seasons/TRIAL.md)

[第十一轮玩法与传话实验](studies/11-echo/README.md) · [1,408 种组合的对照结果](studies/11-echo/checks.json) · [第十一轮独立试验单](studies/11-echo/TRIAL.md)

[第十轮玩法与记忆实验](studies/10-pact/README.md) · [记忆对照与路线测试](studies/10-pact/checks.json) · [第十轮独立试验单](studies/10-pact/TRIAL.md)

[第九轮玩法与供给实验](studies/09-trade/README.md) · [三组模拟数据](studies/09-trade/checks.json) · [第九轮独立试验单](studies/09-trade/TRIAL.md)

[第八轮玩法与领航实验](studies/08-passage/README.md) · [四组航行数据](studies/08-passage/checks.json) · [第八轮独立试验单](studies/08-passage/TRIAL.md)

[第七轮游戏与玩法](studies/07-watch/README.md) · [路线和结局测试](studies/07-watch/checks.json) · [第七轮独立试验单](studies/07-watch/TRIAL.md)

[30 秒分镜短片](studies/06-reply/reply.mp4) · [连续跟拍版](studies/06-reply/follow.mp4) · [切换机位与逐帧检查](studies/06-reply/reply.html) · [第六轮独立试验单](studies/06-reply/TRIAL.md)

[观看八秒短片](studies/05-red-scarf/walk.mp4) · [下载角色动画 GLB](studies/05-red-scarf/traveller.glb) · [第五轮独立试验单](studies/05-red-scarf/TRIAL.md)

## 1. 实验边界

按 OpenAI 当前[共享用量说明](https://help.openai.com/en/articles/20001733-bringing-chat-and-work-together-in-chatgpt)，Instant 文本聊天不占共享额度，仍受防滥用措施约束。即便从 Instant 开始，切换到更高推理级别或调用 [ChatGPT Images](https://help.openai.com/en/articles/11084440-images-in-chatgpt) 仍可能消耗共享额度。Plus 分批启用共享用量，以账户的「设置 → 用量」和实际限制提示为准。

把每次实验归入一组，避免把不同来源的计算混在一起。

| 组别 | 模型交付什么 | 在哪里执行 | 可以回答的问题 |
|---|---|---|---|
| A · 主实验 | 纯文本源码 | 本机浏览器或 Python | 只有文本时能做到什么？ |
| B · 工具辅助 | 源码、执行结果或文件 | 对话中实际可用的 Python 工具 | 省了几次手动调试？ |
| C · 素材辅助 | 处理自有素材的代码 | 本机 | 已有原画、声音或模型能提升多少完成度？ |

官方说明也提到 Instant 文本对话使用 Python 时的用量规则，但具体工具可用性和文件限制另计。A 组不依赖云端执行。若启用了高级推理、图像模型、外部生成服务或本地生成模型，就另记为扩展实验。仅凭用量百分比没变化，不能推断后台没有消耗。

## 2. 第一轮实验清单

以下数值是便于起步的验收目标，后续根据设备和观感修订。每项先做一个可独立运行的小作品，限时 60 分钟，最多两轮修复。到点保存当前版本和失败原因。

### 01　程序绘图 ｜ 海边的红围巾

固定竖屏 9∶16、脚底坐标、地平线和配色。只改变人物从头顶到脚底的高度，占画高 18%、30%、42%。打乱顺序后用手机看缩略图，先选最想保留的一张，再看参数。

- **构图测试**　记录视线先落在哪里，围巾与月亮、脚底与岩石是否出现意外相切或穿插。人物高度占比和人物像素面积占比要分开。
- **辨识测试**　锁定选中的占比，再改变发型轮廓、服饰和标志物。让不了解提示词的人描述角色。若只能认出红围巾，就记录为“配饰可辨，人物待改”。
- **输出**　保留 SVG 源码和三张同尺寸预览。纯代码剪影不能直接证明复杂人脸或半厚涂插画的还原能力。

### 02　程序化动画 ｜ 三秒潮汐

先让月光倒影横向摆动，再给近岸水纹增加相位差。只让水面运动，方便发现镜头漂移。目标为 30 fps、3 秒、90 帧，用帧号计算时间，导出第 0 至 89 帧。

- 第 90 帧应回到第 0 帧的状态。不要把第 90 帧再放进循环，否则接缝会多停一帧。
- 连播十次，检查第 89 → 0 帧的位移与邻近帧是否相近。状态相等只能验证周期，仍需观察接缝速度。
- 下一步把帧序列改为单页实时绘制，比较体积、慢设备上的掉帧和导出难度。

### 03　小游戏 ｜ 雾港引航

玩家控制一艘小船，在三条航道间切换，每轮提前显示一个危险航道。先移动，再判碰撞。坚持四轮抵达港口。第一版只保留左右移动、失败、通关、重开。

- 固定障碍顺序为 1、0、2、1，起点为 1，航道从 0 编号。全程不动应首轮失败，左、右、停、右应通关。
- 接入键盘和触屏后，检查边界连按、长按、切到后台再回来、连续重开十次。重开后不能叠加计时器。
- 记录第一次失败后是否主动再来一局。若不想重玩，先改预警时间和移动反馈，再考虑关卡数量。

### 04　音频可视化 ｜ 让海面回应声音

先用静音、弱信号、强信号、静音四段已知输入验证响应，再接入用户选择的本地音频。保留暂停和静音测试，不要求麦克风权限。

- 用 RMS（均方根振幅）控制倒影宽度。公式为 `sqrt(sum(x²) / N)`。音量变化只说明能量起伏，不能直接当作节拍。
- 频段实验用 Web Audio 的 AnalyserNode。频点间距为采样率除以 FFT 长度。例如 48 kHz、2048 点时约为 23.44 Hz。先单独测试低频与高频，再分别驱动水纹和灯光。
- 对照测试时关闭平滑，再加入快起慢落。检查暂停后回落、拖动进度是否同步、换文件后旧音源是否停止。
- 若应用于 BeatSoul，先独立输出时间戳、能量和频段值。用同段音频对比固定动作与声音驱动动作，再决定是否接入播放器。

### 05　三维建模 ｜ 参数化灯塔

用多个方形截面生成塔身，依次连接相邻截面并封顶封底。先导出 OBJ 白模，再在 Blender 中检查。第二轮只改塔高、底宽和顶宽，观察轮廓。

- 基线应有 12 个顶点、10 个四边形面、20 条无向边。检查索引有效、每条边由两个面反向共享。
- 导入时选 Y 向上。打开面朝向显示，从底部和顶部检查法线，再从正面、侧面和俯视图检查比例。边检查无法排除自相交。
- 保持机位不变，对比纯几何白模和加灯光材质后的缩略图。若轮廓已经难以识别，先改几何。

## 3. 已跑过的基线

| 方向 | 本次观察 | 尚未验证 |
|---|---|---|
| 绘图 | 3 张 SVG 均已渲染查看。18% 时环境突出，42% 时围巾与月亮发生视觉重叠 | 手机偏好、角色辨识率 |
| 动画 | 写出 90 帧，0 与 90 状态相同，22 与 0 不同 | 实时帧率与循环观感 |
| 游戏 | 两条输入序列分别触发首轮失败和四轮通关 | 交互、难度与重玩意愿 |
| 声音 | 四段信号的 RMS 依次为 0、0.1768、0.7071、0 | 实时频谱、延迟与节拍 |
| 三维 | 输出 OBJ，边配对断言通过 | Blender 导入后的朝向和视觉质量 |

## 4. 如何复现

将下方代码保存为 `demo.py`，在空目录运行 `python demo.py`，macOS 可用 `python3 demo.py`。不要使用关闭断言的 `-O`。重复运行会覆盖 `lab-output` 下同名文件。浏览器可打开静态 SVG，动画帧需按序播放，游戏只运行逻辑测试，声音测试不会发声。

预期终端输出为 `PASS [0.0, 0.1768, 0.7071, 0.0] 12 10`。输出目录共 95 个文件。

```python
from pathlib import Path
from math import sin, cos, pi, sqrt

out = Path("lab-output")
out.mkdir(exist_ok=True)
def save(name, data):
    (out / name).write_text(data, encoding="utf-8")

# 1 + 2. 固定脚底和地平线，改变人物高度。月亮的倒影每 3 秒循环。
def scene(height, frame):
    wave = sin(2*pi*(frame % 90)/90)
    ripples = "".join(
        f'<ellipse cx="{156+wave*i:.2f}" cy="{425+i*13}" rx="{60-4*i}" ry="2" fill="#ffc88c"/>'
        for i in range(12))
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 640" width="360" height="640">
    <defs><linearGradient id="sky" x2="0" y2="1">
    <stop stop-color="#192443"/><stop offset="1" stop-color="#f08071"/></linearGradient></defs>
    <path fill="url(#sky)" d="M0 0H360V412H0Z"/>
    <circle cx="156" cy="363" r="65" fill="#ffe0a6"/>
    <path fill="#393858" d="M0 340L83 395L112 390L170 412L310 350L360 367V420H0Z"/>
    <path fill="#294265" d="M0 412H360V640H0Z"/>{ripples}
    <path fill="#10192d" d="M0 610L230 556L360 549V640H0Z"/>
    <g transform="translate(258 560) scale({height*640/100})" fill="#10192d">
    <circle cy="-90" r="10"/><path d="M-6 -82L6 -82L16 -28H8V0H3L0 -27L-4 0H-9V-28H-17Z"/>
    <path fill="#ed6148" d="M8 -82L-9 -82L-35 -75L-49 -78L-36 -70L8 -77Z"/></g></svg>"""

for percent in (18, 30, 42):
    save(f"still-{percent}.svg", scene(percent/100, 0))
for i in range(90):
    save(f"frame-{i:03}.svg", scene(.18, i))
assert scene(.18, 0) == scene(.18, 90) != scene(.18, 22)

# 3. 三条航道，先移动再判碰撞。返回存活回合、是否通关。
def play(moves):
    lane = 1
    for i, obstacle in enumerate([1, 0, 2, 1]):
        lane = max(0, min(2, lane + moves[i]))
        if lane == obstacle:
            return i, False
    return 4, True
assert play([0]*4) == (0, False)
assert play([-1, 1, 0, 1]) == (4, True)

# 4. 生成四段测试信号，计算均方根振幅并画图，不输出声音。
levels = []
for amplitude in (0, .25, 1, 0):
    samples = [amplitude*sin(2*pi*100*i/8000) for i in range(800)]
    levels.append(round(sqrt(sum(x*x for x in samples)/len(samples)), 4))
assert levels == [0, .1768, .7071, 0]
bars = "".join(f'<rect x="{i*50+5}" y="{80-v*100}" width="40" height="{v*100}"/>'
               for i, v in enumerate(levels))
save("levels.svg", '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="84">'
     '<rect width="200" height="84" fill="#142338"/><g fill="#79dfcf">'+bars+'</g></svg>')

# 5. 沿 Y 轴堆叠三个方形截面，构成封闭的灯塔白模。
vertices, faces = [], []
for y, r in [(0, 1), (3, .6), (4, .6)]:
    vertices.extend([(x*r,y,z*r) for x,z in [(-1,-1),(1,-1),(1,1),(-1,1)]])
for base in (1, 5):
    for i in range(4):
        a, b = base+i, base+(i+1)%4
        faces.append((a, a+4, b+4, b))
faces.extend([(1,2,3,4), (12,11,10,9)])
edges = [(a,b) for f in faces for a,b in zip(f, f[1:]+f[:1])]
assert len(set(edges)) == 40 and all((b,a) in edges for a,b in edges)
save("tower.obj", "".join(f"v {x} {y} {z}\n" for x,y,z in vertices)
     + "".join("f "+" ".join(map(str,f))+"\n" for f in faces))
print("PASS", levels, len(vertices), len(faces))
```

## 5. 如何测 Instant 本身

复现脚本与测模型要分开做。先用基线确认本机能运行，再开新对话，**只给任务和验收条件，不贴基线代码**。否则测到的主要是改写能力。

1. 记录客户端、模型显示、日期、是否已触限及触限类型。如果账户有自动升级推理选项，做 A 组时可关闭。无须刻意耗尽额度。
2. 每个方向开独立对话，粘贴下面的通用提示词和第 2 节中对应的一项任务。保存原始回答。检查源码，确认没有联网、读取无关文件或覆盖个人数据的操作，再在空目录运行。
3. 首次失败保留完整报错。第一轮只修运行错误，第二轮只改一个可观察的问题。手动改过代码就单列，不能计为模型独立通过。
4. 每项先做一次筛选。对最想保留的两项，各用相同任务在三个全新对话里重复，记录成功次数和耗时中位数。样本很小，只报告观察，不推断普遍成功率。

### 可直接复制的提示词

```text
我在研究只用文本源码能完成多少创作。请只在回复中给出完整源码和最短运行说明。
不调用工具，不在云端执行，不调用图像生成或远程 API，不使用 CDN 或外部素材。
静态图用 SVG，动画、小游戏和音频可视化用单文件 HTML，三维建模用 Python 标准库导出 OBJ。
只做本次指定的一项。把可调参数放在开头，固定随机种子或使用确定性输入。
先保证最小版本能运行，提供一个可手动验证的成功案例和一个边界案例。
对未实际运行的部分明确标注。以下是本轮任务和验收条件。

[粘贴第 2 节中的一项]
```

### 每次实验只留一份记录

```text
编号 / 日期 / 方向 / 组别
模型与实际工具 / 额度提示 / 设备与运行环境
原始提示词 / 源码版本 / 复现命令
首次可运行？首次满足验收？修复轮数 / 手改内容
从发出提示到首次可体验的分钟数 / 最终总耗时
实际测量值 / 未通过项 / 最明显的视觉或交互问题
决定：保留、修改或放弃。原因：
下次只改一个变量：
```

## 6. 建议开工顺序

先做静态海岸，选定构图后让倒影动起来。第三次把动画里的正弦输入换成音频能量，保留开关做同画面对照。小游戏和灯塔各自独立开发，避免先搭统一框架。每次实验只需要一个目录，放原始提示词、源码和记录。对值得保留的结果再加预览。

**第一次值得验证的假设**　同一幅画面，声音真正驱动倒影，会比固定循环更吸引人吗？把同一段自有录音配给两个版本，保持平均运动幅度接近，随机切换播放顺序。先记更喜欢哪版，再揭晓驱动方式。如果看不出差异，保留简单循环，下一轮只改声音到画面的映射。

## 7. 技术资料

- [OpenAI · Instant 与共享用量](https://help.openai.com/en/articles/20001733-bringing-chat-and-work-together-in-chatgpt) 和 [ChatGPT Images](https://help.openai.com/en/articles/11084440-images-in-chatgpt) 用于复核实验分组。
- [W3C · SVG 2](https://www.w3.org/TR/SVG2/) 用于核对坐标、变换和路径。
- [WHATWG · Animation frames](https://html.spec.whatwg.org/multipage/imagebitmap-and-animations.html#animation-frames) 用于实时动画与游戏循环。
- [W3C · Web Audio API](https://www.w3.org/TR/webaudio-1.0/#AnalyserNode) 用于核对频谱和时域数据。
- [Blender Manual · Wavefront OBJ](https://docs.blender.org/manual/en/latest/files/import_export/obj.html) 用于核对导入坐标轴和几何选项。
