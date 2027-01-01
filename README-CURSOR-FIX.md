# murmurgrove — Home cursor optimization

基于 tow-archive(1).zip，只替换下面七个文件，不包含私有档案、Git 历史、node_modules、dist 或研究数据。

## 安装（Windows）
1. 关闭本地编辑器与开发服务器，保留原项目及原压缩包备份。
2. 解压本补丁到临时文件夹。把补丁内 src、public、tests 目录合并到原 tow-archive 项目根目录（不要覆盖整棵目录）。如果对应旧文件后来有新修改，先比对 manifest.json 中 SHA-256 或 GitHub Desktop diff，不要强制覆盖。
3. 在项目根目录打开终端，运行 node scripts/check-project.mjs，然后 npm run build。
4. npm run dev 打开首页检查鼠标、拖动、缩放、History、导航和手机端；检查没有异常后才通过 GitHub Desktop 手动提交与推送。

## 修改
- 首页浏览器原生 32×32 绿色发光光标，中心热点 16,16；长时间停留也可见。
- 保留更短更淡的拖尾：1× 像素密度、最多13个点，约30Hz采样/绘制，360ms寿命，局部清除，不使用阴影模糊。
- iframe 仅发送限频装饰坐标，父级不再构造 synthetic PointerEvent。
- 非首页保留既有 cursor 脚本；粗指针及 reduced-motion 使用正常指针，不添加视觉效果。Organism viewer.mjs、源数据均不改。

## 验证
- 128 项回归测试通过（含2项新增光标测试）；npm run build 生成728个页面。
- 本环境 Chromium 可执行文件缺失，未完成真实浏览器和实际鼠标帧率验证；本地预览确认后再部署。没有自动提交或推送。

## 回滚
用原压缩包或 Git 恢复这四个原文件，删除新增的 home-light-trail.mjs、home-luminous-v1.png、home-cursor.test.mjs，重新构建。不要删除原项目的 .git 或私人数据。
