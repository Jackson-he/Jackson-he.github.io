# 暮星堡 · Vesper Keep

一款原创的浏览器 3D 扫帚飞行游戏。你从暮星湖起飞，可以贴湖飞行、穿过石桥和绕行天文钟塔，也可以参加十二道光环的计时试炼。城堡以外部飞行为主，没有可进入的室内关卡。

## 启动

双击 `index.html`，用支持 WebGL 2 且开启了硬件加速的浏览器打开。游戏、引擎和天空素材都已打包在这个文件中。游玩时无须安装依赖或联网。

## 飞行

| 操作 | 按键 |
| --- | --- |
| 前进、后退 | W、S 或上下方向键 |
| 向左、向右转弯 | A、D 或左右方向键 |
| 上升、下降 | 空格、Q |
| 加速 | 按住 Shift。加速会消耗羽毛旁的能量，松开后自动恢复 |
| 转向、俯瞰 | 按住鼠标左键左右或上下拖动 |
| 第一人称、第三人称 | V |
| 显示、隐藏界面 | H |
| 开启、关闭环境音 | M，默认关闭 |
| 切换全屏 | F |
| 返回起点或重新挑战 | R |
| 暂停、继续 | Esc 或 P |

松开前进键会逐渐减速至悬停。触屏设备使用左侧摇杆转向和前后移动，右侧上下箭头控制升降，羽毛键加速。点眼睛切换视角。

选择「光环试炼」后，从湖面按顺序飞过十二道发光的圆环。操控后开始计时，暂停时停止计时。每过一环就会补满能量。第 3 环位于桥洞里，建议提前降至 20 米。后半段要越过主塔，注意高度。浏览器允许本地存储时会保留最佳时间，换浏览器或移动文件后可能无法读取此前的成绩。

## 源码与构建

本目录保存游戏源码，站点实际部署的自包含页面位于上级目录 `projects/vesper-broomflight/game.html`。

使用 Node.js 18 或更新版本。在本目录运行 `npm ci` 安装锁定的依赖，然后用 `npm run build` 从 src 和 assets 重新生成页面；构建脚本会直接覆盖 `../game.html`。可用 `npm start` 在本机 4179 端口预览，需 Python 3。

主体由 Three.js 渲染。城堡、山体、树木、角色与扫帚均为程序化几何体。场景有湖面反射、雾、泛光和动态布料，环境声音由 Web Audio 合成。画面偏风格化奇幻，设备负载较高时会适当调低渲染分辨率。建筑、地形与飞行边界采用近似碰撞体，部分细小装饰可以穿过。Three.js 许可声明附在 HTML 文件末尾。

## 天空素材

用内置 ImageGen 生成的全景图保存在项目内的 `assets/alpenglow.png`。游戏通过着色器绘制月亮和星辰。以下为天空图的完整提示词。

> Use case: photorealistic-natural. Asset type: extra wide sky and distant mountains environment map for a high fidelity original fantasy aerial 3D game. Generate an ultra-wide horizontal 3:1 panoramic cinematic photograph 3456 x 1152. Uninterrupted atmospheric alpine cloudscape across the entire frame, aerial view, straight level horizon. Upper 75% is sky, lower 25% a vast, faint distant background of snow-laced rugged jagged Alps and receding layers of hazy blue-violet valleys and luminous mist. Only distant mountains, no foreground whatsoever. Evening blue hour with a fading warm pastel apricot and coral pink strip at the horizon illuminating broken, billowing, wispy altocumulus cloud banks from below. The majestic sky above transitions to rich velvety ink, midnight blue at the top, luminous periwinkle, dusty lilac and peach. More light to the left of center. Dark blue gaps between finely detailed purple clouds. Evocative, romantic, stunningly beautiful film still, realistic natural cloud detail, subtle shafts of golden light on the distant craggy peaks among thin ribbons of white fog, deep atmospheric perspective. Left and right edges same tone. No visible sun, absolutely no moon, no buildings, no people, no text, no objects, no birds, no trees, no water, no borders.
